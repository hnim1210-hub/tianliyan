// Hàm dùng chung cho script đo hiệu năng và chụp ảnh (Playwright + vite preview).
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

export const GOC = 'http://localhost:4173/tianliyan/';

/** Bật `vite preview` (cần `npm run build` trước), trả về hàm tắt. */
export async function batMayChu() {
  try {
    if ((await fetch(GOC)).ok) return () => {}; // đã có máy chủ chạy sẵn
  } catch {}
  const p = spawn('npx', ['vite', 'preview'], { stdio: 'ignore', detached: true });
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(GOC)).ok) return () => {
          try {
            process.kill(-p.pid);
          } catch {}
        };
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('vite preview không chạy');
}

/**
 * Chromium có WebGL. Mặc định vẽ bằng SwiftShader (phần mềm, chạy được trên máy chủ không GPU).
 * GPU_THAT=1: mở cửa sổ Chromium thật dùng GPU của máy (dùng khi đo trên máy tính cá nhân).
 */
export function moTrinhDuyet() {
  if (process.env.GPU_THAT === '1')
    return chromium.launch({ headless: false, args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
  return chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
}

/** Chờ bản đồ tải xong mọi ô đang cần (sự kiện idle). */
export function choBanDoXong(page, timeout = 120_000) {
  return page.waitForFunction(
    () => {
      const t = window.__tianliyan;
      return t && t.map.loaded() && t.map.areTilesLoaded() && !t.map.isMoving();
    },
    null,
    { timeout, polling: 250 },
  );
}
