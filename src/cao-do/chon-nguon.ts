// Chọn nguồn ô DEM: ô có trong vùng phủ FABDEM (mặt đất trần, Việt Nam) → tải từ R2; còn lại → Mapterhorn.
// Ví dụ đời thường: giữ nguyên số tổng đài (URL Mapterhorn trong DEM.url), chỉ thêm cô trực tổng đài chuyển
// cuộc gọi sang chi nhánh FABDEM khi khách ở Việt Nam; chi nhánh bận (lỗi) thì chuyển lại tổng đài cũ.
//
// Thư viện maplibre-contour tải ô bằng `fetch` trong web worker riêng và không cho truyền hàm tải ô.
// Nên ta bọc worker đó: worker mới thay `self.fetch` bằng bộ chuyển rồi nạp worker gốc (importScripts).
// Nhờ vậy `nguonDem` và `taoBoDocCaoDo` giữ nguyên API (hợp đồng tích hợp mục 5).
//
// LƯU Ý: `coO` và `caiBoChuyen` được chuyển thành chuỗi (toString) để chạy trong worker →
// KHÔNG được tham chiếu biến/hàm/import nào bên ngoài thân hàm (trừ tham số).

/** Vùng phủ FABDEM: `o[z][x]` = các đoạn [yĐầu, yCuối] đã có ô (file vung-phu.json trên R2). */
export interface VungPhu {
  minzoom: number;
  maxzoom: number;
  o: Record<string, Record<string, [number, number][]>>;
}

export interface CauHinhChuyen {
  /** Mẫu URL Mapterhorn, có {z} {x} {y} (DEM.url). */
  mauMapterhorn: string;
  /** Gốc ô FABDEM, không có `/` cuối: ô ở `${gocFabdem}/{z}/{x}/{y}.webp`. */
  gocFabdem: string;
  /** Hạn chờ tải vung-phu.json (ms); quá hạn thì tạm dùng Mapterhorn. */
  hanChoVungPhuMs: number;
  /** Nghỉ bao lâu (ms) sau khi tải vung-phu.json lỗi rồi mới thử lại. */
  nghiThuLaiMs: number;
}

/** Cấu hình mặc định (app dùng). */
export const THOI_GIAN_CHUYEN = { hanChoVungPhuMs: 5000, nghiThuLaiMs: 30_000 };

/** Ô z/x/y có trong vùng phủ không. Tự chứa (chạy cả trong worker). */
export function coO(vp: VungPhu | null, z: number, x: number, y: number): boolean {
  if (!vp || z < vp.minzoom || z > vp.maxzoom) return false;
  const doan = vp.o[String(z)]?.[String(x)];
  if (!doan) return false;
  for (const [a, b] of doan) if (y >= a && y <= b) return true;
  return false;
}

/** vung-phu.json đúng cấu trúc (minzoom, maxzoom là số; o là object). Tự chứa (chạy cả trong worker). */
export function vungPhuHopLe(v: unknown): v is VungPhu {
  if (typeof v !== 'object' || v === null) return false;
  const t = v as Record<string, unknown>;
  return (
    typeof t.minzoom === 'number' &&
    typeof t.maxzoom === 'number' &&
    typeof t.o === 'object' &&
    t.o !== null &&
    !Array.isArray(t.o)
  );
}

type HamFetch = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

/**
 * Thay `g.fetch` bằng bộ chuyển nguồn. Tự chứa (chạy trong worker); `kiemO` là `coO`, `hopLe` là `vungPhuHopLe` truyền vào.
 * - URL không khớp mẫu Mapterhorn → đi thẳng (không đụng tới).
 * - Ô có trong vùng phủ → tải FABDEM. Lỗi HTTP/mạng, hoặc phản hồi không phải ảnh WebP (content-type sai,
 *   không có chữ ký RIFF…WEBP, ví dụ trang lỗi HTML trả 200) → tải lại Mapterhorn. Đã huỷ (kéo bản đồ) → báo huỷ luôn.
 * - Chưa tải được vung-phu.json (lỗi, bị chặn CORS, quá hạn chờ, sai cấu trúc) → mọi ô dùng Mapterhorn; nghỉ `nghiThuLaiMs` rồi mới
 *   thử lại (không dồn yêu cầu). Ô giải mã lỗi về sau (ảnh WebP hỏng bên trong) do thư viện báo, không bắt ở đây.
 */
export function caiBoChuyen(
  g: { fetch: HamFetch },
  ch: CauHinhChuyen,
  kiemO: (vp: VungPhu | null, z: number, x: number, y: number) => boolean,
  hopLe: (v: unknown) => boolean,
): void {
  const fetchGoc: HamFetch = g.fetch.bind(g);
  const thoat = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const mau = new RegExp(
    '^' +
      thoat(ch.mauMapterhorn)
        .replace(thoat('{z}'), '(\\d+)')
        .replace(thoat('{x}'), '(\\d+)')
        .replace(thoat('{y}'), '(\\d+)') +
      '$',
  );
  let vungPhu: Promise<VungPhu | null> | null = null;
  let thuLaiSau = 0;
  const layVungPhu = (): Promise<VungPhu | null> => {
    if (!vungPhu) {
      if (Date.now() < thuLaiSau) return Promise.resolve(null);
      const huy = new AbortController();
      const hen = setTimeout(() => huy.abort(), ch.hanChoVungPhuMs);
      vungPhu = fetchGoc(ch.gocFabdem + '/vung-phu.json', { signal: huy.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((v: unknown) => (hopLe(v) ? (v as VungPhu) : null)) // sai cấu trúc (vd `{}`) = lỗi
        .catch(() => null)
        .finally(() => clearTimeout(hen));
      // Lỗi thì quên kết quả và nghỉ một lúc rồi mới thử lại (không khóa chết vào Mapterhorn, không dồn yêu cầu).
      void vungPhu.then((vp) => {
        if (!vp) {
          vungPhu = null;
          thuLaiSau = Date.now() + ch.nghiThuLaiMs;
        }
      });
    }
    return vungPhu;
  };
  /** Phản hồi là ảnh WebP thật: content-type đúng "image/webp" (bỏ tham số sau ;) và 12 byte đầu là RIFF????WEBP. */
  const laWebp = async (r: Response): Promise<Response | null> => {
    const kieu = (r.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    if (kieu !== 'image/webp') return null;
    const du = await r.arrayBuffer();
    const b = new Uint8Array(du, 0, Math.min(12, du.byteLength));
    const chu = (i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));
    if (b.length < 12 || chu(0, 4) !== 'RIFF' || chu(8, 4) !== 'WEBP') return null;
    return new Response(du, { status: r.status, statusText: r.statusText, headers: r.headers });
  };

  g.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const m = mau.exec(url);
    if (!m) return fetchGoc(input, init);
    const [z, x, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
    if (kiemO(await layVungPhu(), z, x, y)) {
      try {
        const r = await fetchGoc(`${ch.gocFabdem}/${z}/${x}/${y}.webp`, init);
        const hop = r.ok ? await laWebp(r) : null;
        if (hop) return hop;
      } catch (e) {
        if (init?.signal?.aborted) throw e;
      }
    }
    return fetchGoc(input, init);
  };
}

/** Tạo URL worker bọc: cài bộ chuyển vào `self.fetch` rồi nạp worker gốc của maplibre-contour. */
export function taoWorkerBoc(urlWorkerGoc: string, ch: CauHinhChuyen): string {
  const ma =
    `(${caiBoChuyen.toString()})(self, ${JSON.stringify(ch)}, ${coO.toString()}, ${vungPhuHopLe.toString()});\n` +
    `importScripts(${JSON.stringify(urlWorkerGoc)});\n`;
  return URL.createObjectURL(new Blob([ma], { type: 'text/javascript' }));
}
