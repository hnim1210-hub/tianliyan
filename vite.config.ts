import { execSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

// Mã commit hiện trên trang (G0.1): lấy từ GitHub Actions, chạy máy thì hỏi git.
function maCommit(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); // ẩn "fatal: …" khi không có git
  } catch {
    return 'chạy thử'; // máy không có git: nhãn hiện "Bản chạy thử"
  }
}

/**
 * PWA (N3): tạo dist/sw.js từ src/pwa/sw-mau.js, điền danh sách tệp giao diện của đúng bản build này
 * (tệp JS/CSS mang mã băm + tệp trong public/) và tên phiên bản bộ đệm.
 */
function taoServiceWorker(): Plugin {
  return {
    name: 'tianliyan-service-worker',
    apply: 'build',
    generateBundle(_, goi) {
      const tep = [
        '', // trang chính (index.html)
        ...readdirSync('public'),
        ...Object.keys(goi).filter((t) => t !== 'index.html' && !t.endsWith('.map')),
      ].sort();
      // Tên bộ đệm chỉ dùng ký tự an toàn (bỏ dấu, dấu cách của nhãn dự phòng "chạy thử"); mỗi bản build một bộ đệm mới.
      const ma = maCommit();
      const phienBan = `${/^[0-9a-f]+$/.test(ma) ? ma : 'khonggit'}-${Date.now().toString(36)}`;
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: readFileSync('src/pwa/sw-mau.js', 'utf8')
          .replace('__PHIEN_BAN__', phienBan)
          .replace('__TEP_GIAO_DIEN__', JSON.stringify(tep)),
      });
    },
  };
}

export default defineConfig({
  plugins: [taoServiceWorker()],
  base: '/tianliyan/',
  define: {
    __MA_COMMIT__: JSON.stringify(maCommit()),
  },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
