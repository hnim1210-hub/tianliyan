"""Tạo vùng phủ FABDEM: Việt Nam (đất liền + đảo ven bờ) nới 0,1° + khung Hoàng Sa, Trường Sa.

Dùng một lần, kết quả commit ở scripts/fabdem/vung-viet-nam.geojson (để workflow không phụ thuộc mạng ngoài).
  python3 -I tao_vung.py <ne_10m_admin_0_countries.geojson> scripts/fabdem/vung-viet-nam.geojson
Nguồn ranh giới: Natural Earth 1:10m v5.1.2 (phạm vi công cộng)
  https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_admin_0_countries.geojson
Natural Earth không gộp Hoàng Sa, Trường Sa vào Việt Nam và thiếu nhiều đảo nhỏ ven bờ (Bạch Long Vĩ, Thổ Chu,
Nam Du…) → thêm bằng khung chữ nhật có đệm; trong khung chỉ làm ô có đất (ô toàn biển bị bỏ ở bước tạo ô).
Khung không được chạm đất nước láng giềng (script tự kiểm với Natural Earth, chạm thì dừng).
"""
import json
import sys

from shapely.geometry import box, mapping, shape
from shapely.ops import unary_union

LE_DO = 0.1
# Khung (W, S, E, N). Trường Sa cắt ở 116,0°E và 6,5°N để không lấn sang Palawan (Philippines) và Sabah (Malaysia).
KHUNG_DAO = {
    "Hoàng Sa": (111.0, 15.6, 113.0, 17.2),
    "Trường Sa": (111.0, 6.5, 116.0, 12.0),
    # Nhóm đảo ven bờ (khung rộng, chỉ ô có đất mới được tạo)
    "Quảng Ninh – Hải Phòng (Cát Bà, Vân Đồn, Cô Tô, Long Châu)": (106.85, 20.55, 108.05, 21.35),
    "Kiên Giang (Thổ Chu, Nam Du, Hòn Sơn, Bà Lụa)": (103.30, 9.10, 104.90, 10.15),
    "Côn Đảo": (106.40, 8.50, 106.80, 8.85),
}
# Đảo lẻ: (kinh độ, vĩ độ) tâm gần đúng → khung ±DEM_DAO độ (Hải Tặc ±0,1° để không chạm bờ Campuchia ở Kép)
DEM_DAO = 0.15
DAO_LE = {
    "Bạch Long Vĩ": (107.72, 20.13),
    "Hòn Mê": (105.93, 19.37),
    "Cồn Cỏ": (107.34, 17.16),
    "Cù Lao Chàm": (108.51, 15.95),
    "Lý Sơn": (109.12, 15.38),
    "Cù Lao Xanh": (109.35, 13.62),
    "Phú Quý": (108.93, 10.52),
    "Hòn Khoai": (104.83, 8.43),
    "Hải Tặc": (104.33, 10.27),
}
for _ten, (_x, _y) in DAO_LE.items():
    _d = 0.1 if _ten == "Hải Tặc" else DEM_DAO
    KHUNG_DAO[_ten] = (_x - _d, _y - _d, _x + _d, _y + _d)
# Natural Earth xếp Hoàng Sa (và một phần Trường Sa) vào nước khác; hai khung này do người dùng chốt nên không kiểm chạm.
KHONG_KIEM_CHAM = ("Hoàng Sa", "Trường Sa")
LANG_GIENG = ("CHN", "LAO", "KHM", "THA", "PHL", "MYS", "BRN", "IDN")


def main():
    vao, ra = sys.argv[1], sys.argv[2]
    g = json.load(open(vao))
    vn = next(f for f in g["features"] if f["properties"].get("ADM0_A3") == "VNM")
    dat = shape(vn["geometry"]).buffer(LE_DO).simplify(0.01)
    lang_gieng = unary_union([shape(f["geometry"]) for f in g["features"] if f["properties"].get("ADM0_A3") in LANG_GIENG])
    cham = [ten for ten, b in KHUNG_DAO.items() if ten not in KHONG_KIEM_CHAM and box(*b).intersects(lang_gieng)]
    if cham:
        sys.exit(f"Khung đảo chạm đất nước láng giềng: {cham}")
    vung = unary_union([dat] + [box(*b) for b in KHUNG_DAO.values()])
    json.dump({"type": "Feature", "properties": {
        "mo_ta": f"Việt Nam (Natural Earth 10m v5.1.2) nới {LE_DO}° + khung Hoàng Sa, Trường Sa và các đảo ven bờ",
        "khung_dao": KHUNG_DAO}, "geometry": mapping(vung)}, open(ra, "w"), ensure_ascii=False)
    print("bounds", vung.bounds, "diện tích (độ²)", round(vung.area, 2))


if __name__ == "__main__":
    main()
