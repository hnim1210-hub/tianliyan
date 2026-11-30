"""Tạo vùng phủ FABDEM: Việt Nam (đất liền + đảo ven bờ) nới 0,1° + khung Hoàng Sa, Trường Sa.

Dùng một lần, kết quả commit ở scripts/fabdem/vung-viet-nam.geojson (để workflow không phụ thuộc mạng ngoài).
  python3 -I tao_vung.py <ne_10m_admin_0_countries.geojson> scripts/fabdem/vung-viet-nam.geojson
Nguồn ranh giới: Natural Earth 1:10m v5.1.2 (phạm vi công cộng)
  https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_admin_0_countries.geojson
Natural Earth không gộp Hoàng Sa, Trường Sa vào Việt Nam → thêm bằng khung chữ nhật; trong khung chỉ làm ô có đất
(ô toàn biển bị bỏ ở bước tạo ô).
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
}


def main():
    vao, ra = sys.argv[1], sys.argv[2]
    g = json.load(open(vao))
    vn = next(f for f in g["features"] if f["properties"].get("ADM0_A3") == "VNM")
    dat = shape(vn["geometry"]).buffer(LE_DO).simplify(0.01)
    vung = unary_union([dat] + [box(*b) for b in KHUNG_DAO.values()])
    json.dump({"type": "Feature", "properties": {
        "mo_ta": f"Việt Nam (Natural Earth 10m v5.1.2) nới {LE_DO}° + khung Hoàng Sa, Trường Sa",
        "khung_dao": KHUNG_DAO}, "geometry": mapping(vung)}, open(ra, "w"), ensure_ascii=False)
    print("bounds", vung.bounds, "diện tích (độ²)", round(vung.area, 2))


if __name__ == "__main__":
    main()
