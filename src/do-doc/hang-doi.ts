// Hàng đợi việc huỷ được theo id (dùng trong worker tô màu ô địa thế). Thuần, có test.
// Ví dụ đời thường: bếp nhận phiếu gọi món theo thứ tự, nhưng trước khi nấu món nào cũng nhìn bảng "khách đã huỷ" –
// món đã huỷ thì bỏ qua, không nấu cho xong rồi mới đổ đi.
export class HangDoiHuyDuoc<T extends { id: number }> {
  private viec: T[] = [];
  private daHuy = new Set<number>();

  them(v: T): void {
    this.viec.push(v);
  }

  /** Đánh dấu huỷ (việc chưa làm sẽ bị bỏ qua khi tới lượt). */
  huy(id: number): void {
    if (this.viec.some((v) => v.id === id)) this.daHuy.add(id);
  }

  /** Việc kế tiếp chưa bị huỷ (theo thứ tự nhận) + id các việc bị huỷ đã bỏ qua trên đường (để báo lại bên gửi). */
  layKe(): { viec: T | null; boQua: number[] } {
    const boQua: number[] = [];
    while (this.viec.length) {
      const v = this.viec.shift()!;
      if (this.daHuy.delete(v.id)) boQua.push(v.id);
      else return { viec: v, boQua };
    }
    return { viec: null, boQua };
  }

  get soViec(): number {
    return this.viec.length;
  }
}
