// Lưu / chia sẻ tệp trên trình duyệt (máy tính và tablet): tải về bằng thẻ <a download>; chia sẻ bằng Web Share (có tệp) khi máy hỗ trợ.
// Ví dụ đời thường: in xong thì hoặc cất vào ngăn kéo (tải về), hoặc đưa ngay cho người khác qua Zalo/Gmail (chia sẻ).

/** Tải tệp về máy (cần gọi trong cú bấm của người dùng để trình duyệt không chặn). */
export function taiVe(blob: Blob, ten: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = ten;
  a.rel = 'noopener';
  document.body.append(a);
  a.click();
  a.remove();
  // Thu hồi sau một lúc: một số trình duyệt (Android) đọc URL sau khi click trả về.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Máy có chia sẻ được tệp loại này không (Web Share Level 2). */
export function coTheChiaSe(blob: Blob, ten: string): boolean {
  try {
    return typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([blob], ten, { type: blob.type })] });
  } catch {
    return false;
  }
}

/** Mở bảng chia sẻ của máy. Người dùng huỷ → false (không phải lỗi). */
export async function chiaSe(blob: Blob, ten: string): Promise<boolean> {
  try {
    await navigator.share({ files: [new File([blob], ten, { type: blob.type })], title: ten });
    return true;
  } catch (e) {
    if ((e as Error).name === 'AbortError') return false;
    throw e;
  }
}
