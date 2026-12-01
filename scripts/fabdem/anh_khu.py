"""Ảnh trước/sau cho từng khu, đúng như app hiển thị: ô có FABDEM thì dùng FABDEM, còn lại Mapterhorn.

  python3 scripts/fabdem/anh_khu.py --fabdem <thư mục có 12/x/y.webp> --bo-dem <thư mục đệm ô Mapterhorn> --ra docs/anh

Mỗi khu: 3 hình (đổ bóng Copernicus/Mapterhorn · đổ bóng như app thấy sau khi có FABDEM · chênh lệch), viền xám =
ranh giới ô FABDEM (để thấy vết nối ở biên giới/ven biển). In bảng số đo, ghi JSON nếu có --json.
"""
import argparse
import json
import os
import sys
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import matplotlib  # noqa: E402
matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import mercantile  # noqa: E402
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402

from so_sanh import do_bong  # noqa: E402

KT = 512
Z = 12
KHU = {
    "ha-noi": ("Nội đô Hà Nội", (105.76, 20.99, 105.88, 21.08)),
    "tam-dao": ("Tam Đảo (rừng núi)", (105.48, 21.38, 105.72, 21.66)),
    "ven-bien-son-tra": ("Ven biển miền Trung – bán đảo Sơn Trà, Đà Nẵng", (108.17, 16.05, 108.35, 16.16)),
    "bien-gioi-lao-cai": ("Biên giới Việt–Trung – Lào Cai / Hà Khẩu", (103.85, 22.45, 104.25, 22.85)),
}


def giai_ma(p):
    rgb = np.asarray(Image.open(p).convert("RGB")).astype(np.float64)
    return rgb[..., 0] * 256 + rgb[..., 1] + rgb[..., 2] / 256 - 32768


def o_mapterhorn(bo_dem, x, y):
    p = os.path.join(bo_dem, str(Z), str(x), f"{y}.webp")
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True)
        req = urllib.request.Request(f"https://tiles.mapterhorn.com/{Z}/{x}/{y}.webp", headers={"User-Agent": "tianliyan-kiem"})
        with urllib.request.urlopen(req, timeout=60) as r, open(p, "wb") as f:
            f.write(r.read())
    return giai_ma(p)


def khoi(bb, thu_muc_fabdem, bo_dem):
    ts = list(mercantile.tiles(*bb, [Z]))
    xs = sorted({t.x for t in ts}); ys = sorted({t.y for t in ts})
    M = np.zeros((len(ys) * KT, len(xs) * KT)); A = np.zeros_like(M); co = np.zeros(M.shape, bool)
    for t in ts:
        r, c = (t.y - ys[0]) * KT, (t.x - xs[0]) * KT
        m = o_mapterhorn(bo_dem, t.x, t.y)
        M[r:r + KT, c:c + KT] = m
        pf = os.path.join(thu_muc_fabdem, str(Z), str(t.x), f"{t.y}.webp")
        if os.path.exists(pf):
            A[r:r + KT, c:c + KT] = giai_ma(pf); co[r:r + KT, c:c + KT] = True
        else:
            A[r:r + KT, c:c + KT] = m
    # cắt đúng khung bb
    b0 = mercantile.xy_bounds(mercantile.Tile(xs[0], ys[0], Z)); b1 = mercantile.xy_bounds(mercantile.Tile(xs[-1], ys[-1], Z))
    W, S, E, N = bb
    import math
    def merc(lng, lat):
        return lng * 20037508.342789244 / 180, math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)) * 6378137
    (x0, y0), (x1, y1) = merc(W, N), merc(E, S)
    sx = (b1.right - b0.left) / M.shape[1]
    c0, c1 = int((x0 - b0.left) / sx), int((x1 - b0.left) / sx)
    r0, r1 = int((b0.top - y0) / sx), int((b0.top - y1) / sx)
    sl = (slice(r0, r1), slice(c0, c1))
    return M[sl], A[sl], co[sl]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fabdem", required=True); ap.add_argument("--bo-dem", required=True)
    ap.add_argument("--ra", required=True); ap.add_argument("--json")
    a = ap.parse_args()
    os.makedirs(a.ra, exist_ok=True)
    kq = {}
    for k, (ten, bb) in KHU.items():
        M, A, co = khoi(bb, a.fabdem, a.bo_dem)
        D = M - A
        dat = co & (A != 0)
        s = dict(ten=ten, khung=bb, ti_le_o_fabdem=float(co.mean()),
                 chenh_tb_tren_dat_fabdem=float(D[dat].mean()) if dat.any() else None,
                 chenh_p90=float(np.percentile(D[dat], 90)) if dat.any() else None)
        kq[k] = s
        print(f"{ten:50s} ô FABDEM {s['ti_le_o_fabdem']*100:5.1f}%  chênh TB {s['chenh_tb_tren_dat_fabdem']}  P90 {s['chenh_p90']}")
        fig, ax = plt.subplots(1, 3, figsize=(15, 5.6), dpi=110)
        bien = co ^ np.roll(co, 1, 0) | co ^ np.roll(co, 1, 1)  # viền vùng phủ FABDEM
        for i, (X, nhan) in enumerate([(M, "Trước: Copernicus bề mặt (Mapterhorn)"), (A, "Sau: như app hiển thị (FABDEM + Mapterhorn)")]):
            ax[i].imshow(do_bong(X), cmap="gray", vmin=0, vmax=1); ax[i].set_title(nhan, fontsize=11)
        ax[1].imshow(np.ma.masked_where(~bien, bien), cmap="autumn", interpolation="nearest")
        im = ax[2].imshow(D, cmap="RdBu_r", vmin=-20, vmax=20)
        ax[2].set_title("Chênh lệch trước − sau (m)\nđỏ = nhà/cây đã gỡ; vàng ở hình giữa = mép vùng FABDEM", fontsize=10)
        fig.colorbar(im, ax=ax[2], fraction=0.046)
        for x in ax: x.set_xticks([]); x.set_yticks([])
        fig.suptitle(f"{ten} – ô z{Z}", fontsize=13); fig.tight_layout()
        fig.savefig(os.path.join(a.ra, f"fabdem-truoc-sau-{k}.png")); plt.close(fig)
    if a.json:
        json.dump(kq, open(a.json, "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
