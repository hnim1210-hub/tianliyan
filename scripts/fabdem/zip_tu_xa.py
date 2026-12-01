"""Đọc file trong zip FABDEM ở xa qua HTTP Range (không tải cả zip vài GB).

Ví dụ đời thường: mượn một quyển trong thùng sách bằng cách xem mục lục ở đáy thùng
rồi chỉ rút đúng quyển cần, không khiêng cả thùng về.

Dùng:  python3 -I zip_tu_xa.py <url-zip> [ten-file-trong-zip ...] --ra <thu-muc>
Không truyền tên file thì chỉ liệt kê nội dung zip.
"""
import argparse
import io
import os
import shutil
import sys
import time
import urllib.request
import zipfile


class FileHttp(io.RawIOBase):
    """File chỉ đọc, mỗi lần read là một yêu cầu HTTP Range."""

    def __init__(self, url: str):
        self.url = url
        self.pos = 0
        for lan in range(5):
            try:
                req = urllib.request.Request(url, method="HEAD")
                with urllib.request.urlopen(req, timeout=60) as r:
                    self.size = int(r.headers["Content-Length"])
                    if r.headers.get("Accept-Ranges") != "bytes":
                        raise RuntimeError("Máy chủ không hỗ trợ Range")
                break
            except (OSError, ConnectionError) as e:
                if lan == 4:
                    raise
                print(f"  thử lại HEAD ({e})", file=sys.stderr)
                time.sleep(2 ** lan)

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self.pos

    def seek(self, off, whence=0):
        self.pos = {0: off, 1: self.pos + off, 2: self.size + off}[whence]
        return self.pos

    def readinto(self, b):
        n = min(len(b), self.size - self.pos)
        if n <= 0:
            return 0
        rng = f"bytes={self.pos}-{self.pos + n - 1}"
        for lan in range(5):
            try:
                req = urllib.request.Request(self.url, headers={"Range": rng})
                with urllib.request.urlopen(req, timeout=120) as r:
                    data = r.read()
                break
            except Exception as e:  # mạng chập chờn: thử lại có giãn cách
                if lan == 4:
                    raise
                print(f"  thử lại ({e})", file=sys.stderr)
                time.sleep(2 ** lan)
        b[: len(data)] = data
        self.pos += len(data)
        return len(data)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("url")
    ap.add_argument("ten", nargs="*")
    ap.add_argument("--ra", default=".")
    a = ap.parse_args()
    f = io.BufferedReader(FileHttp(a.url), buffer_size=8 * 1024 * 1024)
    z = zipfile.ZipFile(f)
    if not a.ten:
        for i in z.infolist():
            print(i.filename, i.file_size, i.compress_size)
        return
    os.makedirs(a.ra, exist_ok=True)
    for ten in a.ten:
        dich = os.path.join(a.ra, os.path.basename(ten))
        t0 = time.time()
        with z.open(ten) as nguon, open(dich, "wb") as ra:
            shutil.copyfileobj(nguon, ra, 8 * 1024 * 1024)
        print(f"{ten} -> {dich} ({os.path.getsize(dich)/1e6:.1f} MB, {time.time()-t0:.0f}s)")


if __name__ == "__main__":
    main()
