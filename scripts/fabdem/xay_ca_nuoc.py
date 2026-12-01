"""Dựng bộ ô FABDEM cho cả vùng (Việt Nam + lề 0,1° + Hoàng Sa, Trường Sa) – chạy trong GitHub Actions.

Ví dụ đời thường: dây chuyền đóng gói – nhận nguyên liệu (ô 1° từ data.bris), ghép thành một tấm lớn (VRT),
cắt thành các tờ bản đồ z/x/y, dán nhãn danh mục (vung-phu.json) và giấy phép, rồi mới chở lên kho (R2).

  python3 scripts/fabdem/xay_ca_nuoc.py --lam-viec /tmp/fabdem --ra /tmp/fabdem/ra [--song-song 4] [--chi-o N21E105]

Kết quả trong <ra>/<THU_MUC_PHIEN_BAN>/:  {z}/{x}/{y}.webp · vung-phu.json · LICENSE.txt
"""
import argparse
import json
import math
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from multiprocessing import Pool

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import mercantile  # noqa: E402
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from shapely.geometry import box, shape  # noqa: E402
from shapely.prepared import prep  # noqa: E402

from tao_o import doc_o, ma_hoa_terrarium  # noqa: E402

GOC_DATA_BRIS = "https://data.bris.ac.uk/datasets/s5hqmjcdj8yo2ibzi9b4ew3sn"
# Đổi tên thư mục mỗi lần dựng lại có thay đổi dữ liệu (ô cũ được trình duyệt giữ 30 ngày). Workflow và
# FABDEM.goc (src/cau-hinh/nguon.ts) đọc cùng giá trị này (có test kiểm khớp).
THU_MUC_PHIEN_BAN = "fabdem-v1-2-r2"
MAPTERHORN = "https://tiles.mapterhorn.com/{z}/{x}/{y}.webp"
ZMIN, ZMAX = 8, 12
VUNG_MAC_DINH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "vung-viet-nam.geojson")

GIAY_PHEP = """Ô cao độ terrarium (WebP lossless, 512 px) dựng từ FABDEM V1-2 cho Tianliyan.
Giấy phép: Creative Commons Attribution-NonCommercial-ShareAlike 4.0 (CC BY-NC-SA 4.0)
  https://creativecommons.org/licenses/by-nc-sa/4.0/
Dữ liệu gốc: FABDEM V1-2, University of Bristol / Fathom
  https://data.bris.ac.uk/datasets/s5hqmjcdj8yo2ibzi9b4ew3sn/
  Hawker, L., Uhe, P., Paulo, L., Sosa, J., Savage, J., Sampson, C., & Neal, J. (2022).
  A 30 m global map of elevation with forests and buildings removed. Environmental Research Letters, 17(2), 024016.
Thay đổi: chiếu sang Web Mercator, cắt ô z8–z12, làm tròn 0,5 m (z12) / 1 m (z<=11), mã hoá terrarium.
Điểm ảnh FABDEM không có dữ liệu (ngoài vùng đã tải, ô 1° toàn biển) và điểm FABDEM = 0 m (biển) mà Mapterhorn có đất
được lấy từ Mapterhorn (https://mapterhorn.com/attribution, nền Copernicus GLO-30 © DLR e.V. / Airbus, ESA).

FABDEM is produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH
2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30
"""


# ---------- 1. Chọn ô 1° ----------

def ten_o(lat: int, lon: int) -> str:
    return f"{'N' if lat >= 0 else 'S'}{abs(lat):02d}{'E' if lon >= 0 else 'W'}{abs(lon):03d}"


def ten_zip(lat: int, lon: int) -> str:
    la, lo = math.floor(lat / 10) * 10, math.floor(lon / 10) * 10
    return f"{ten_o(la, lo)}-{ten_o(la + 10, lo + 10)}_FABDEM_V1-2.zip"


def o_1do_giao_vung(vung) -> list[tuple[int, int]]:
    W, S, E, N = vung.bounds
    p = prep(vung)
    return [(la, lo) for la in range(math.floor(S), math.ceil(N)) for lo in range(math.floor(W), math.ceil(E))
            if p.intersects(box(lo, la, lo + 1, la + 1))]


# ---------- 2. Tải ô 1° bằng HTTP Range ----------

def mo_zip(ten: str):
    import io
    import zipfile
    from zip_tu_xa import FileHttp
    return zipfile.ZipFile(io.BufferedReader(FileHttp(f"{GOC_DATA_BRIS}/{ten}"), buffer_size=8 * 1024 * 1024))


def tai_mot(args):
    ten_zip_, ten_tif, dich = args
    if os.path.exists(dich):
        return dich, 0.0
    import shutil
    t0 = time.time()
    z = mo_zip(ten_zip_)
    tam = dich + ".tam"
    with z.open(ten_tif) as nguon, open(tam, "wb") as ra:
        shutil.copyfileobj(nguon, ra, 8 * 1024 * 1024)
    os.replace(tam, dich)
    return dich, time.time() - t0


# ---------- 3. Ghép VRT ----------

def tao_vrt(tifs: list[str], dich: str):
    import rasterio
    ds = [rasterio.open(t) for t in tifs]
    res = ds[0].res[0]
    W = min(d.bounds.left for d in ds); N = max(d.bounds.top for d in ds)
    E = max(d.bounds.right for d in ds); S = min(d.bounds.bottom for d in ds)
    rong, cao = round((E - W) / res), round((N - S) / res)
    nguon = []
    for d in ds:
        assert abs(d.res[0] - res) < 1e-12 and d.count == 1, d.name
        x0, y0 = round((d.bounds.left - W) / res), round((N - d.bounds.top) / res)
        nguon.append(f"""    <SimpleSource><SourceFilename relativeToVRT="0">{os.path.abspath(d.name)}</SourceFilename>
      <SourceBand>1</SourceBand><SrcRect xOff="0" yOff="0" xSize="{d.width}" ySize="{d.height}"/>
      <DstRect xOff="{x0}" yOff="{y0}" xSize="{d.width}" ySize="{d.height}"/></SimpleSource>""")
    open(dich, "w").write(f"""<VRTDataset rasterXSize="{rong}" rasterYSize="{cao}">
  <SRS>EPSG:4326</SRS>
  <GeoTransform>{W!r}, {res!r}, 0, {N!r}, 0, {-res!r}</GeoTransform>
  <VRTRasterBand dataType="Float32" band="1">
    <NoDataValue>-9999</NoDataValue>
{chr(10).join(nguon)}
  </VRTRasterBand>
</VRTDataset>
""")


# ---------- 4. Cắt ô (chạy song song) ----------

_G = {}


def _khoi_tao(vrt, ra, bo_dem_mt):
    import rasterio
    _G.update(ds=rasterio.open(vrt), ra=ra, bo_dem_mt=bo_dem_mt)


def o_mapterhorn(z, x, y) -> np.ndarray:
    """Ô Mapterhorn cùng z/x/y (lưu đệm trên đĩa). Lỗi mạng thử lại; vẫn lỗi thì ném lỗi."""
    import urllib.request
    p = os.path.join(_G["bo_dem_mt"], str(z), str(x), f"{y}.webp")
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True)
        req = urllib.request.Request(MAPTERHORN.format(z=z, x=x, y=y), headers={"User-Agent": "tianliyan-fabdem-build"})
        for lan in range(4):
            try:
                with urllib.request.urlopen(req, timeout=60) as r:
                    du_lieu = r.read()
                break
            except OSError:
                if lan == 3:
                    raise
                time.sleep(2 ** lan)
        with open(p + ".tam", "wb") as f:
            f.write(du_lieu)
        os.replace(p + ".tam", p)
    try:
        rgb = np.asarray(Image.open(p).convert("RGB")).astype(np.float64)
    except Exception as e:  # ảnh hỏng/cắt cụt (lỗi giải mã PIL) → xoá bản đệm, báo như lỗi tải để bỏ ô
        os.remove(p)
        raise OSError(f"ô Mapterhorn {z}/{x}/{y} giải mã lỗi: {e}") from e
    return rgb[..., 0] * 256 + rgb[..., 1] + rgb[..., 2] / 256 - 32768


def cat_mot(t):
    """Trả (z, x, y, byte, có_lấy_mapterhorn) nếu tạo ô, (z, x, y, lý do, False) nếu bỏ."""
    from rasterio.warp import Resampling
    z, x, y = t
    tile = mercantile.Tile(x, y, z)
    cao = doc_o([_G["ds"]], tile, Resampling.bilinear if z >= 12 else Resampling.average, bo_qua_thieu=False)
    thieu = np.isnan(cao)
    if thieu.all():
        return (z, x, y, "không có FABDEM", False)
    co_fabdem = ~thieu
    if not np.any(cao[co_fabdem] != 0):
        return (z, x, y, "toàn biển", False)  # FABDEM không có đất → app dùng Mapterhorn cho cả ô
    bien = co_fabdem & (cao == 0)
    lay_mt = False
    if thieu.any() or bien.any():
        # Không bao giờ đặt 0 m cho chỗ thiếu (tạo hố giả): lấy Mapterhorn. FABDEM ghi 0 (biển) mà Mapterhorn có
        # đất (đảo nhỏ, bãi đá FABDEM xoá mất) cũng lấy Mapterhorn.
        try:
            mt = o_mapterhorn(z, x, y)
        except OSError:
            return (z, x, y, "lỗi tải Mapterhorn", False)
        cao = np.where(thieu | (bien & (mt > 0)), mt, cao)
        lay_mt = True
    dich = os.path.join(_G["ra"], str(z), str(x), f"{y}.webp")
    os.makedirs(os.path.dirname(dich), exist_ok=True)
    Image.fromarray(ma_hoa_terrarium(cao, 0.5 if z >= 12 else 1.0), "RGB").save(
        dich, "WEBP", lossless=True, quality=100, method=4)
    return (z, x, y, os.path.getsize(dich), lay_mt)


def nen_vung_phu(o_da_tao: list[tuple[int, int, int]]) -> dict:
    """{"z": {"x": [[y_dau, y_cuoi], ...]}} – gom y liên tiếp thành đoạn cho file nhỏ."""
    kq: dict = {}
    for z, x, y in sorted(o_da_tao):
        doan = kq.setdefault(str(z), {}).setdefault(str(x), [])
        if doan and doan[-1][1] == y - 1:
            doan[-1][1] = y
        else:
            doan.append([y, y])
    return kq


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--vung", default=VUNG_MAC_DINH)
    ap.add_argument("--lam-viec", required=True, help="thư mục tải ô 1° và VRT")
    ap.add_argument("--ra", required=True)
    ap.add_argument("--song-song", type=int, default=os.cpu_count() or 2)
    ap.add_argument("--luong-tai", type=int, default=4)
    ap.add_argument("--chi-o", nargs="*", help="chỉ làm các ô 1° này (chạy thử), ví dụ N21E105")
    a = ap.parse_args()
    t_bat_dau = time.time()

    vung = shape(json.load(open(a.vung))["geometry"])
    ung_vien = o_1do_giao_vung(vung)
    if a.chi_o:
        ung_vien = [c for c in ung_vien if ten_o(*c) in a.chi_o]
        vung = vung.intersection(box(min(lo for _, lo in ung_vien), min(la for la, _ in ung_vien),
                                     max(lo for _, lo in ung_vien) + 1, max(la for la, _ in ung_vien) + 1))
    print(f"[1] {len(ung_vien)} ô 1° giao vùng", flush=True)

    # Mục lục từng zip → biết ô nào có file (đất), ô nào không (biển)
    zips = sorted({ten_zip(*c) for c in ung_vien})
    co_file: dict[str, str] = {}
    for zp in zips:
        for i in mo_zip(zp).infolist():
            co_file[i.filename[:7]] = zp
    o_co = [c for c in ung_vien if ten_o(*c) in co_file]
    o_bien = [c for c in ung_vien if ten_o(*c) not in co_file]
    print(f"[1] {len(o_co)} ô có dữ liệu, {len(o_bien)} ô toàn biển; zip: {', '.join(zips)}", flush=True)

    # Tải
    thu_muc_tif = os.path.join(a.lam_viec, "tif"); os.makedirs(thu_muc_tif, exist_ok=True)
    viec = [(co_file[ten_o(*c)], f"{ten_o(*c)}_FABDEM_V1-2.tif", os.path.join(thu_muc_tif, f"{ten_o(*c)}_FABDEM_V1-2.tif"))
            for c in o_co]
    with ThreadPoolExecutor(a.luong_tai) as ex:
        for i, (dich, giay) in enumerate(ex.map(tai_mot, viec), 1):
            print(f"[2] {i}/{len(viec)} {os.path.basename(dich)} {giay:.0f}s", flush=True)
    tong_tai = sum(os.path.getsize(v[2]) for v in viec)
    print(f"[2] đã có {tong_tai / 1e9:.2f} GB", flush=True)

    # VRT
    vrt = os.path.join(a.lam_viec, "fabdem.vrt")
    tao_vrt([v[2] for v in viec], vrt)

    # Danh sách ô z/x/y giao vùng
    p = prep(vung)
    W, S, E, N = vung.bounds
    o_can = [(z, t.x, t.y) for z in range(ZMAX, ZMIN - 1, -1) for t in mercantile.tiles(W, S, E, N, [z])
             if p.intersects(box(*mercantile.bounds(t)))]
    print(f"[3] {len(o_can)} ô z{ZMIN}–z{ZMAX} cần xét, {a.song_song} tiến trình", flush=True)

    ra = os.path.join(a.ra, THU_MUC_PHIEN_BAN)
    da_tao, bo, tong_byte = [], {}, 0
    so_lay_mt = 0
    bo_dem_mt = os.path.join(a.lam_viec, "mapterhorn")
    with Pool(a.song_song, _khoi_tao, (vrt, ra, bo_dem_mt)) as pool:
        for i, (z, x, y, kq, lay_mt) in enumerate(pool.imap_unordered(cat_mot, o_can, chunksize=8), 1):
            if isinstance(kq, int):
                da_tao.append((z, x, y)); tong_byte += kq; so_lay_mt += lay_mt
            else:
                bo[kq] = bo.get(kq, 0) + 1
            if i % 500 == 0:
                print(f"[3] {i}/{len(o_can)} ({time.time() - t_bat_dau:.0f}s)", flush=True)

    theo_z = {z: sum(1 for o in da_tao if o[0] == z) for z in range(ZMIN, ZMAX + 1)}
    vp = {"nguon": "FABDEM V1-2", "giay_phep": "CC BY-NC-SA 4.0", "minzoom": ZMIN, "maxzoom": ZMAX,
          "khung": [round(v, 4) for v in vung.bounds], "so_o": len(da_tao), "o": nen_vung_phu(da_tao)}
    json.dump(vp, open(os.path.join(ra, "vung-phu.json"), "w"), separators=(",", ":"), ensure_ascii=False)
    open(os.path.join(ra, "LICENSE.txt"), "w").write(GIAY_PHEP)
    # Kiểm đảo: mỗi khung đảo phải có ô z12 (in để người chấm đối chiếu)
    tap12 = {(x, y) for z, x, y in da_tao if z == ZMAX}
    for ten, (w, s_, e, n) in json.load(open(a.vung))["properties"].get("khung_dao", {}).items():
        o12 = [t for t in mercantile.tiles(w, s_, e, n, [ZMAX]) if (t.x, t.y) in tap12]
        print(f"[5] đảo {ten}: {len(o12)} ô z12", flush=True)
    if bo.get("lỗi tải Mapterhorn"):
        print(f"::warning::{bo['lỗi tải Mapterhorn']} ô bỏ vì không tải được Mapterhorn", flush=True)
    print(f"[4] {so_lay_mt} ô có lấp chỗ thiếu/biển bằng Mapterhorn", flush=True)
    print(f"[4] tạo {len(da_tao)} ô {theo_z}, bỏ {bo}, {tong_byte / 1e6:.0f} MB, "
          f"vung-phu.json {os.path.getsize(os.path.join(ra, 'vung-phu.json')) / 1e3:.0f} KB, "
          f"tổng {time.time() - t_bat_dau:.0f}s", flush=True)


if __name__ == "__main__":
    main()
