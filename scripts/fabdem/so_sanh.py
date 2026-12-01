"""So sánh ô terrarium FABDEM (mặt đất trần) với Mapterhorn (Copernicus bề mặt) ở cùng z/x/y.

Dùng: python3 -I so_sanh.py --fabdem o-fabdem --mapterhorn mt12 --z 12 --ra docs/anh [--json kq.json]
Thư mục ô dạng <z>/<x>/<y>.webp. In bảng số đo và lưu ảnh đổ bóng trước/sau + bản đồ chênh lệch.
"""
import argparse
import glob
import json
import math
import os

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import mercantile
import numpy as np
from PIL import Image

KT = 512

# Vùng (W, S, E, N) và điểm (tên, lng, lat, cao độ chính thức nếu có) – Hà Nội + Tam Đảo + Ba Vì
VUNG = {
    "noi-do-ha-noi": ("Nội đô Hà Nội (Hoàn Kiếm–Đống Đa–Cầu Giấy)", (105.79, 21.00, 105.86, 21.05)),
    "rung-tam-dao": ("Rừng VQG Tam Đảo (sườn > 400 m)", (105.50, 21.40, 105.70, 21.65)),
    "rung-ba-vi": ("Rừng VQG Ba Vì (sườn > 400 m)", (105.33, 21.03, 105.42, 21.11)),
    "ho-tay": ("Mặt nước Hồ Tây (đối chứng)", (105.812, 21.049, 105.830, 21.062)),
}
DIEM = [
    ("Keangnam Landmark 72 (cao 336 m)", 105.7837, 21.0170),
    ("Lotte Center Hà Nội (cao 267 m)", 105.8126, 21.0318),
    ("Hồ Hoàn Kiếm", 105.8523, 21.0287),
]
DINH = [  # đỉnh: lấy điểm cao nhất trong ô vuông nhỏ quanh toạ độ gần đúng
    ("Đỉnh Tam Đảo Bắc (chính thức 1.592 m)", (105.50, 21.53, 105.60, 21.62), 1592),
    ("Đỉnh Vua – Ba Vì (chính thức 1.296 m)", (105.33, 21.04, 105.40, 21.10), 1296),
]


def doc_khoi(thu_muc, z):
    files = glob.glob(os.path.join(thu_muc, str(z), "*", "*.webp"))
    xs = sorted({int(f.split(os.sep)[-2]) for f in files}); ys = sorted({int(os.path.splitext(f.split(os.sep)[-1])[0]) for f in files})
    x0, y0 = xs[0], ys[0]
    A = np.full(((ys[-1] - y0 + 1) * KT, (xs[-1] - x0 + 1) * KT), np.nan)
    for f in files:
        x = int(f.split(os.sep)[-2]); y = int(os.path.splitext(f.split(os.sep)[-1])[0])
        rgb = np.asarray(Image.open(f).convert("RGB")).astype(np.float64)
        A[(y - y0) * KT:(y - y0 + 1) * KT, (x - x0) * KT:(x - x0 + 1) * KT] = rgb[..., 0] * 256 + rgb[..., 1] + rgb[..., 2] / 256 - 32768
    return A, x0, y0


def pixel(lng, lat, z, x0, y0):
    n = 2 ** z
    fx = (lng + 180) / 360 * n
    fy = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    return int((fy - y0) * KT), int((fx - x0) * KT)


def cat(A, bb, z, x0, y0):
    W, S, E, N = bb
    r0, c0 = pixel(W, N, z, x0, y0); r1, c1 = pixel(E, S, z, x0, y0)
    return slice(max(r0, 0), r1), slice(max(c0, 0), c1)


def do_bong(A, cell=18.0):
    gy, gx = np.gradient(A, cell)
    slope = np.arctan(np.hypot(gx, gy)); aspect = np.arctan2(-gx, gy)
    az, alt = math.radians(315), math.radians(45)
    hs = np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect)
    return np.clip(hs, 0, 1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fabdem", required=True); ap.add_argument("--mapterhorn", required=True)
    ap.add_argument("--z", type=int, default=12); ap.add_argument("--ra", required=True); ap.add_argument("--json")
    a = ap.parse_args()
    F, x0, y0 = doc_khoi(a.fabdem, a.z); M, mx0, my0 = doc_khoi(a.mapterhorn, a.z)
    assert (x0, y0, F.shape) == (mx0, my0, M.shape), "hai bộ ô phải trùng z/x/y"
    D = M - F  # dương = bề mặt cao hơn mặt đất trần (nhà, cây)
    kq = {"vung": {}, "diem": [], "dinh": []}
    print("\n== Vùng: chênh lệch Copernicus bề mặt − FABDEM (m)")
    for k, (ten, bb) in VUNG.items():
        rs, cs = cat(D, bb, a.z, x0, y0); d = D[rs, cs]; m = M[rs, cs]
        if k.startswith("rung"):
            d = d[m > 400]
        d = d[~np.isnan(d)]
        s = dict(ten=ten, tb=float(d.mean()), trung_vi=float(np.median(d)), p90=float(np.percentile(d, 90)), max=float(d.max()), n=int(d.size))
        if k == "ho-tay":  # mặt nước: hai nguồn phải cho cùng mực nước nếu cùng hệ cao độ
            s.update(mapterhorn_trung_vi=float(np.nanmedian(m)), fabdem_trung_vi=float(np.nanmedian((M - D)[rs, cs])))
        kq["vung"][k] = s
        print(f"{ten:48s} TB {s['tb']:6.1f}  trung vị {s['trung_vi']:6.1f}  P90 {s['p90']:6.1f}  max {s['max']:6.1f}  ({s['n']} điểm)")
    dd = D[~np.isnan(D)]
    h, e = np.histogram(dd, bins=np.arange(-10, 30, 0.5))
    kq["toan_vung"] = dict(mode=float(e[h.argmax()]), ti_le_lech_le_1m=float(np.mean(np.abs(dd) <= 1)), n=int(dd.size))
    print(f"Toàn vùng thử: chênh lệch hay gặp nhất {kq['toan_vung']['mode']:.1f} m; {kq['toan_vung']['ti_le_lech_le_1m']*100:.0f}% điểm lệch ≤ 1 m")
    print(f"Hồ Tây: mực nước trung vị Mapterhorn {kq['vung']['ho-tay']['mapterhorn_trung_vi']} m, FABDEM {kq['vung']['ho-tay']['fabdem_trung_vi']} m")
    print("\n== Điểm (m)")
    for ten, lng, lat in DIEM:
        r, c = pixel(lng, lat, a.z, x0, y0)
        w = (slice(r - 2, r + 3), slice(c - 2, c + 3))  # cửa sổ 5×5 (~90 m) để bắt đỉnh khối nhà
        s = dict(ten=ten, mapterhorn=float(M[r, c]), fabdem=float(F[r, c]), mapterhorn_max5=float(np.nanmax(M[w])), fabdem_max5=float(np.nanmax(F[w])))
        kq["diem"].append(s)
        print(f"{ten:42s} Mapterhorn {s['mapterhorn']:7.1f} (max 5×5 {s['mapterhorn_max5']:7.1f})   FABDEM {s['fabdem']:7.1f} (max 5×5 {s['fabdem_max5']:7.1f})")
    print("\n== Đỉnh núi (m)")
    for ten, bb, chinh_thuc in DINH:
        rs, cs = cat(D, bb, a.z, x0, y0)
        s = dict(ten=ten, chinh_thuc=chinh_thuc, mapterhorn=float(np.nanmax(M[rs, cs])), fabdem=float(np.nanmax(F[rs, cs])))
        kq["dinh"].append(s)
        print(f"{ten:42s} Mapterhorn {s['mapterhorn']:7.1f}   FABDEM {s['fabdem']:7.1f}   chính thức {chinh_thuc}")
    if a.json:
        json.dump(kq, open(a.json, "w"), ensure_ascii=False, indent=1)

    os.makedirs(a.ra, exist_ok=True)
    for k, ten, bb in [("ha-noi", "Nội đô Hà Nội", (105.76, 20.99, 105.88, 21.08)), ("tam-dao", "Tam Đảo", (105.48, 21.38, 105.72, 21.66))]:
        rs, cs = cat(D, bb, a.z, x0, y0)
        fig, ax = plt.subplots(1, 3, figsize=(15, 5.6), dpi=110)
        for i, (A, nhan) in enumerate([(M, "Trước: Copernicus bề mặt (Mapterhorn)"), (F, "Sau: FABDEM mặt đất trần")]):
            ax[i].imshow(do_bong(A[rs, cs]), cmap="gray", vmin=0, vmax=1); ax[i].set_title(nhan, fontsize=11)
        im = ax[2].imshow(D[rs, cs], cmap="RdBu_r", vmin=-20, vmax=20)
        ax[2].set_title("Chênh lệch trước − sau (m)\nđỏ = nhà/cây đã gỡ", fontsize=11)
        fig.colorbar(im, ax=ax[2], fraction=0.046)
        for x in ax: x.set_xticks([]); x.set_yticks([])
        fig.suptitle(f"{ten} – đổ bóng ô z{a.z} (512 px, ~18 m/điểm ảnh)", fontsize=13)
        fig.tight_layout(); fig.savefig(os.path.join(a.ra, f"fabdem-so-sanh-{k}.png")); plt.close(fig)
        print("ảnh:", os.path.join(a.ra, f"fabdem-so-sanh-{k}.png"))


if __name__ == "__main__":
    main()
