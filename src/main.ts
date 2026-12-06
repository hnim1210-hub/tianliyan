// CSS MapLibre nạp TRƯỚC để CSS giao diện (token) ghi đè được màu, bo góc, focus của nút sẵn.
import 'maplibre-gl/dist/maplibre-gl.css';
import './giao-dien/token.css';
import './giao-dien/giao-dien.css';
import { taoBanDo } from './ban-do/tao-ban-do.ts';
import { khoiTaoDiaThe } from './do-doc/lop-do-doc.ts';
import { docCaoDo } from './cao-do/nguon-dem.ts';
import { ChiBac } from './giao-dien/chi-bac.ts';
import { apDungGiaoDien } from './giao-dien/chu-de.ts';
import { giuHanhViGhiNguon } from './giao-dien/ghi-nguon.ts';
import { batDauNho, khoiPhucTrangThai } from './giao-dien/nho-trang-thai.ts';
import { taoThanhCongCu } from './giao-dien/thanh-cong-cu.ts';
import { layBoGiu } from './giao-dien/vung-trong.ts';
import { khoiTaoLaBan } from './la-ban/la-ban.ts';
import { khoiTaoLoDat } from './lo-dat/lo-dat.ts';
import { khoiTaoHoSo } from './diem-khao-sat/diem-khao-sat.ts';
import { giuKhuTrenTrenKhuDuoi } from './mat-cat/giu-khu-tren.ts';
import { khoiTaoMatCat } from './mat-cat/mat-cat.ts';
import { khoiTaoTimKiem } from './tim-kiem/tim-kiem.ts';
import { datTrangThai, layTrangThai } from './trang-thai/trang-thai.ts';

const $ = (id: string) => document.getElementById(id)!;

// Nạp trạng thái đã nhớ TRƯỚC khi tạo bản đồ (bản đồ đọc chế độ 2D/3D và vị trí lúc tạo).
const nghiengLucMo = khoiPhucTrangThai();
apDungGiaoDien();
const map = taoBanDo($('ban-do'));
batDauNho(map, nghiengLucMo);
map.addControl(new ChiBac(), 'top-right');
giuHanhViGhiNguon($('ban-do'));
taoThanhCongCu($('thanh-cong-cu'), $('thong-bao'), map);
khoiTaoTimKiem(map);
const laBan = khoiTaoLaBan(map); // Q1: la bàn 24 sơn (nút trên thanh công cụ + thẻ #khe-la-ban)
khoiTaoMatCat(map, $('khe-mat-cat'), $('nhom-phan-tich')); // Q2: mặt cắt (C2)
khoiTaoLoDat(map, $('khe-lo-dat'), $('nhom-phan-tich'), laBan); // C7: lô đất (vẽ góc, tâm lô, đặt la bàn vào tâm)
khoiTaoHoSo(map, $('khe-ho-so'), $('nhom-phan-tich'), laBan); // Q3: Hồ sơ = điểm khảo sát (C4) + xuất PNG/PDF (C5)
khoiTaoDiaThe(map, $('bang-lop'), $('khe-chu-giai')); // Q2: độ dốc / hướng sườn (C3)
giuKhuTrenTrenKhuDuoi($('khu-tren')); // Q2: khu trên cao thêm → không lấn khối góc dưới, dài quá thì cuộn
$('phien-ban').textContent = `Bản ${__MA_COMMIT__}`;

// PWA (N3): chỉ đăng ký ở bản build (bản dev không cần, tránh lưu nhầm tệp đang sửa).
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      // Hỏi máy chủ có bản mới ngay mỗi lần mở trang (không chờ lịch kiểm tự động của trình duyệt).
      .then((dk) => dk.update())
      .catch((loi: unknown) => {
      // Không đăng ký được (trình duyệt chặn, chế độ riêng tư…): app vẫn chạy bình thường, chỉ không cài như app.
      console.warn('Không đăng ký được service worker (PWA):', loi);
    });
  });

// Theo dõi mất ngữ cảnh WebGL (G0.3).
let soLanMatNguCanh = 0;
map.getCanvas().addEventListener('webglcontextlost', () => soLanMatNguCanh++);

// Cửa cho script đo hiệu năng / chụp ảnh (không dùng trong giao diện).
Object.assign(window, {
  __tianliyan: { map, docCaoDo, layTrangThai, datTrangThai, soLanMatNguCanh: () => soLanMatNguCanh, laBan,
    vungTrong: () => layBoGiu(map).lanCuoi(),
    // Q3: bản build kiểm thử (VITE_CUA_KIEM_THU=1) mới có cửa window.__tianliyanThuXuat của bản xuất.
    coCuaThuXuat: import.meta.env.VITE_CUA_KIEM_THU === '1' },
});
