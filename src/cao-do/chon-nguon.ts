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
}

/** Ô z/x/y có trong vùng phủ không. Tự chứa (chạy cả trong worker). */
export function coO(vp: VungPhu | null, z: number, x: number, y: number): boolean {
  if (!vp || z < vp.minzoom || z > vp.maxzoom) return false;
  const doan = vp.o[String(z)]?.[String(x)];
  if (!doan) return false;
  for (const [a, b] of doan) if (y >= a && y <= b) return true;
  return false;
}

type HamFetch = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

/**
 * Thay `g.fetch` bằng bộ chuyển nguồn. Tự chứa (chạy trong worker); `kiemO` là `coO` truyền vào.
 * - URL không khớp mẫu Mapterhorn → đi thẳng (không đụng tới).
 * - Ô có trong vùng phủ → tải FABDEM; lỗi HTTP/mạng → tải lại Mapterhorn. Đã huỷ (kéo bản đồ) → báo huỷ luôn.
 * - Chưa tải được vung-phu.json (mạng lỗi, chưa có dữ liệu) → mọi ô dùng Mapterhorn; lần sau thử tải lại.
 */
export function caiBoChuyen(
  g: { fetch: HamFetch },
  ch: CauHinhChuyen,
  kiemO: (vp: VungPhu | null, z: number, x: number, y: number) => boolean,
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
  const layVungPhu = () => {
    if (!vungPhu) {
      vungPhu = fetchGoc(ch.gocFabdem + '/vung-phu.json')
        .then((r) => (r.ok ? (r.json() as Promise<VungPhu>) : null))
        .catch(() => null);
      // Lỗi thì quên kết quả để lần sau thử lại (không khóa chết vào Mapterhorn).
      void vungPhu.then((vp) => {
        if (!vp) vungPhu = null;
      });
    }
    return vungPhu;
  };

  g.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const m = mau.exec(url);
    if (!m) return fetchGoc(input, init);
    const [z, x, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
    if (kiemO(await layVungPhu(), z, x, y)) {
      try {
        const r = await fetchGoc(`${ch.gocFabdem}/${z}/${x}/${y}.webp`, init);
        if (r.ok) return r;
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
    `(${caiBoChuyen.toString()})(self, ${JSON.stringify(ch)}, ${coO.toString()});\n` +
    `importScripts(${JSON.stringify(urlWorkerGoc)});\n`;
  return URL.createObjectURL(new Blob([ma], { type: 'text/javascript' }));
}
