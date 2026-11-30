"""Tạo ô cao độ terrarium (WebP lossless, 512 px) từ GeoTIFF FABDEM – cùng định dạng Mapterhorn.

Ví dụ đời thường: cắt một tấm bản đồ giấy khổ lớn thành các tờ vuông đánh số theo lưới
chung của MapLibre, mỗi tờ ghi độ cao bằng màu.

Dùng:
  python3 -I tao_o.py --vao a.tif b.tif --ra o/ --z 12 [--zmin 8] [--bbox W S E N] [--buoc-z12 0.5]

- Lưới ô: Web Mercator chuẩn z/x/y; ô 512 px phủ đúng diện tích ô z chuẩn (như Mapterhorn).
- Mã hoá terrarium: cao = R*256 + G + B/256 - 32768.
- Làm tròn cao độ như Mapterhorn (đã đo): z12 bước 0,5 m; z ≤ 11 bước 1 m. Bước nhỏ thì ô to hơn.
- Ô có điểm không có dữ liệu (biển, ngoài vùng tải) thì bỏ qua cả ô → app dùng Mapterhorn cho ô đó.
"""
import argparse
import os
import time

import mercantile
import numpy as np
import rasterio
from PIL import Image
from rasterio.crs import CRS
from rasterio.transform import from_bounds
from rasterio.warp import Resampling, reproject

MERC = CRS.from_epsg(3857)
KICH_THUOC = 512


def ma_hoa_terrarium(cao: np.ndarray, buoc: float) -> np.ndarray:
    v = np.round(cao / buoc) * buoc + 32768.0
    r = np.floor(v / 256.0)
    g = np.floor(v) - r * 256.0
    b = np.floor((v - np.floor(v)) * 256.0)
    return np.dstack([r, g, b]).clip(0, 255).astype(np.uint8)


def giai_ma_terrarium(rgb: np.ndarray) -> np.ndarray:
    rgb = rgb.astype(np.float64)
    return rgb[..., 0] * 256 + rgb[..., 1] + rgb[..., 2] / 256 - 32768


def doc_o(nguon: list, t: mercantile.Tile, resampling, bo_qua_thieu: bool = True) -> np.ndarray | None:
    """Chiếu các GeoTIFF nguồn vào ô t; trả mảng 512×512 (m).

    Thiếu dữ liệu: bo_qua_thieu=True → None; False → trả mảng có NaN ở chỗ thiếu."""
    b = mercantile.xy_bounds(t)
    dst_tf = from_bounds(b.left, b.bottom, b.right, b.top, KICH_THUOC, KICH_THUOC)
    out = np.full((KICH_THUOC, KICH_THUOC), np.nan, dtype=np.float32)
    for ds in nguon:
        tam = np.full_like(out, np.nan)
        reproject(
            source=rasterio.band(ds, 1), destination=tam,
            dst_transform=dst_tf, dst_crs=MERC, dst_nodata=np.nan,
            src_nodata=ds.nodata, resampling=resampling,
        )
        out = np.where(np.isnan(out), tam, out)
    if bo_qua_thieu and np.isnan(out).any():
        return None
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--vao", nargs="+", required=True)
    ap.add_argument("--ra", required=True)
    ap.add_argument("--z", type=int, default=12)
    ap.add_argument("--zmin", type=int, default=None)
    ap.add_argument("--bbox", type=float, nargs=4, default=None, help="W S E N (độ)")
    ap.add_argument("--buoc-z12", type=float, default=0.5)
    ap.add_argument("--method", type=int, default=4, help="WebP method 0–6 (cao: nhỏ hơn, chậm hơn)")
    a = ap.parse_args()

    nguon = [rasterio.open(p) for p in a.vao]
    if a.bbox:
        W, S, E, N = a.bbox
    else:  # phần giao các ô vào (an toàn cho một ô 1°)
        W = min(d.bounds.left for d in nguon); S = min(d.bounds.bottom for d in nguon)
        E = max(d.bounds.right for d in nguon); N = max(d.bounds.top for d in nguon)
    zmin = a.zmin if a.zmin is not None else a.z
    tong_byte = 0; dem = 0; bo = 0; t0 = time.time()
    for z in range(a.z, zmin - 1, -1):
        buoc = a.buoc_z12 if z >= 12 else 1.0
        rs = Resampling.bilinear if z >= 12 else Resampling.average
        for t in mercantile.tiles(W, S, E, N, [z]):
            cao = doc_o(nguon, t, rs)
            if cao is None:
                bo += 1
                continue
            rgb = ma_hoa_terrarium(cao, buoc)
            dich = os.path.join(a.ra, str(z), str(t.x), f"{t.y}.webp")
            os.makedirs(os.path.dirname(dich), exist_ok=True)
            Image.fromarray(rgb, "RGB").save(dich, "WEBP", lossless=True, quality=100, method=a.method)
            tong_byte += os.path.getsize(dich); dem += 1
    print(f"{dem} ô, bỏ {bo} ô thiếu dữ liệu, {tong_byte/1e6:.1f} MB, TB {tong_byte/max(dem,1)/1e3:.0f} KB/ô, {time.time()-t0:.0f}s")


if __name__ == "__main__":
    main()
