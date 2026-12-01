import './giao-dien/token.css';
import './giao-dien/giao-dien.css';
import { taoBanDo } from './ban-do/tao-ban-do.ts';
import { docCaoDo } from './cao-do/nguon-dem.ts';
import { taoThanhCongCu } from './giao-dien/thanh-cong-cu.ts';
import { taoNutTamP3 } from './lop/nut-tam.ts';
import { khoiTaoTimKiem } from './tim-kiem/tim-kiem.ts';
import { datTrangThai, layTrangThai } from './trang-thai/trang-thai.ts';

const $ = (id: string) => document.getElementById(id)!;

const map = taoBanDo($('ban-do'));
taoThanhCongCu($('thanh-cong-cu'), $('thong-bao'));
taoNutTamP3($('thanh-cong-cu'), map); // nút tạm P3, P2 thay
khoiTaoTimKiem(map);
$('phien-ban').textContent = `Bản ${__MA_COMMIT__}`;

// Theo dõi mất ngữ cảnh WebGL (G0.3).
let soLanMatNguCanh = 0;
map.getCanvas().addEventListener('webglcontextlost', () => soLanMatNguCanh++);

// Cửa cho script đo hiệu năng / chụp ảnh (không dùng trong giao diện).
Object.assign(window, {
  __tianliyan: { map, docCaoDo, layTrangThai, datTrangThai, soLanMatNguCanh: () => soLanMatNguCanh },
});
