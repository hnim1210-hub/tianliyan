/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Khóa ArcGIS (Public application, chỉ Basemaps, giới hạn referrer). Truyền từ vars.ESRI_API_KEY lúc build. */
  readonly VITE_ESRI_API_KEY?: string;
}

/** Mã commit đang chạy (7 ký tự), gắn lúc build. */
declare const __MA_COMMIT__: string;
