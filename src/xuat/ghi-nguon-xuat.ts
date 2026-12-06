// Ghi nguồn + giấy phép cho BẢN XUẤT (PNG, PDF) – hàm thuần, có test (GOAL C5, phương án a).
// Bản xuất chỉ dùng nguồn được phép thương mại: Copernicus GLO-30 (qua Mapterhorn), OpenStreetMap (qua OpenFreeMap), Esri (ảnh tĩnh).
// Không bao giờ có FABDEM (CC BY-NC-SA) hay EOX (CC BY-NC-SA).
// Ví dụ đời thường: tấm nhãn "thành phần" in trên bao bì – ghi đủ, đúng nguyên văn, không thiếu chất nào đang có trong hộp.

/** Câu ghi nguồn Copernicus đúng mẫu giấy phép (GOAL C5 – nguyên văn). */
export const GHI_NGUON_COPERNICUS =
  'produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved';
export const GHI_NGUON_MAPTERHORN = 'Cao độ, đồng mức, đổ bóng, 3D, mặt cắt: Copernicus GLO-30 qua Mapterhorn (mapterhorn.com/attribution)';
export const GHI_NGUON_OSM = '© OpenStreetMap contributors (ODbL) · ô bản đồ: OpenFreeMap';
export const POWERED_BY_ESRI = 'Powered by Esri';
/** Câu miễn trừ trách nhiệm của giấy phép Copernicus DEM (điều 6c) – in nguyên văn trong PDF. */
export const MIEN_TRU_COPERNICUS =
  'The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.';

export interface NguonDangDung {
  /** Bản xuất có lớp/số liệu từ OpenStreetMap (nước, đường, khối nhà). */
  osm: boolean;
  /** Bản xuất có ảnh vệ tinh Esri: chuỗi nguồn ảnh đọc từ dữ liệu Esri (copyrightText); null = không có ảnh vệ tinh. */
  nguonAnhEsri: string | null;
}

/** "Source: Esri, Vantor, …" → "Esri, Vantor, …" (bỏ tiền tố "Source:", khoảng trắng thừa). Rỗng → null. */
export function chuanHoaNguonAnhEsri(tho: unknown): string | null {
  if (typeof tho !== 'string') return null;
  const s = tho.replace(/<[^>]*>/g, ' ').replace(/^\s*source\s*:\s*/i, '').replace(/\s+/g, ' ').replace(/\s+([,.;])/g, '$1').trim();
  return s ? s : null;
}

/**
 * Các dòng ghi nguồn của bản xuất (đúng theo lớp đang có trong bản xuất). Cao độ Copernicus luôn có (bản xuất luôn in cao độ).
 * Dòng Esri: "Powered by Esri" + nguồn ảnh đọc từ dữ liệu Esri (GOAL C5).
 */
export function dongGhiNguon(n: NguonDangDung): string[] {
  const dong = [GHI_NGUON_MAPTERHORN, `Copernicus DEM: ${GHI_NGUON_COPERNICUS}`];
  if (n.osm) dong.push(GHI_NGUON_OSM);
  if (n.nguonAnhEsri) dong.push(`Ảnh vệ tinh: ${POWERED_BY_ESRI} · ${n.nguonAnhEsri}`);
  return dong;
}

/** Dòng giấy phép (in trong PDF, mục "Nguồn và giấy phép"). */
export function dongGiayPhep(n: NguonDangDung): string[] {
  const dong = [
    'Copernicus DEM GLO-30: giấy phép COPERNICUS full, free and open (cho phép dùng thương mại, phải ghi nguồn như trên).',
    MIEN_TRU_COPERNICUS,
  ];
  if (n.osm) dong.push('Dữ liệu OpenStreetMap: Open Database License (ODbL) 1.0 – openstreetmap.org/copyright.');
  if (n.nguonAnhEsri)
    dong.push('Ảnh vệ tinh Esri World Imagery: ảnh tĩnh trong báo cáo theo điều khoản Esri (không kèm ô ảnh gốc); giữ nguyên dòng ghi nguồn.');
  dong.push('Bản xuất không dùng dữ liệu phi thương mại (FABDEM, ảnh EOX Sentinel-2 cloudless).');
  return dong;
}

/**
 * URL thông tin dịch vụ ảnh Esri (`…/MapServer?f=json&token=…`) suy từ mẫu URL ô ảnh đang dùng
 * (`[tly-esri://]https://…/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=…`). Không đúng dạng → null.
 */
export function urlThongTinEsri(mauO: string): string | null {
  const url = mauO.replace(/^tly-esri:\/\//, '');
  const m = /^(https:\/\/[^?]+\/MapServer)\/tile\/[^?]*(\?.*)?$/.exec(url);
  if (!m) return null;
  const token = new URLSearchParams((m[2] ?? '').slice(1)).get('token');
  return `${m[1]}?f=json${token ? `&token=${encodeURIComponent(token)}` : ''}`;
}
