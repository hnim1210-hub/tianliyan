import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';

// Mã commit hiện trên trang (G0.1): lấy từ GitHub Actions, chạy máy thì hỏi git.
function maCommit(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD').toString().trim();
  } catch {
    return 'khong-ro';
  }
}

export default defineConfig({
  base: '/tianliyan/',
  define: {
    __MA_COMMIT__: JSON.stringify(maCommit()),
  },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
