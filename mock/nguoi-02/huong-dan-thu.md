# Người 2 — Hướng dẫn thử "Giao diện Checklist học kỳ"

## Chạy web

```bash
npm start            # cần Node.js >= 22.13
# mở http://localhost:3000
```

## Các chế độ dữ liệu mẫu (`mock/nguoi-02/`)

1. **Lần đầu chưa chọn học phần**:
   `http://localhost:3000/checklisthocky.html?mock=chua-co-tin`
   - Hiện khung chọn học phần. Tick chọn **Giải tích 1** hoặc **Hệ thống & Công nghệ Web** để xem danh sách món hiện ra ngay và lưu trong bộ nhớ.

2. **Đủ 4 trạng thái & danh sách tin khớp**:
   `http://localhost:3000/checklisthocky.html?mock=co-tin`
   - Hiện đủ 4 nhãn: **Có người bán** (`GT1-GT` với 2 tin trỏ tới `SP10`, `SP09`), **Đang tìm** (`GT1-BT`), **Đã có** (`GT1-MT`), **Chưa có** (`CNWEB-GT`, `CNWEB-TK`).
   - Có thể bấm **Đánh dấu Đã có**, chọn ấn bản hoặc **Bản nào cũng được** rồi bấm **Theo dõi Đang tìm**, bấm **Hủy theo dõi**, hoặc bấm **Mở tin** để đi tới `chitietsanpham.html?id=...`.

3. **Mô phỏng lỗi API**:
   `http://localhost:3000/checklisthocky.html?mock=loi`
   - Hiện thông báo lỗi (`Toast.error` + banner lỗi trên trang) lấy từ `mock/nguoi-02/loi.json` kèm nút **Thử lại**, giao diện không bị trắng.

4. **Chế độ API thật (không có `?mock`)**:
   `http://localhost:3000/checklisthocky.html`
   - Nếu chưa đăng nhập: hiển thị lời mời sang `dangnhap.html`.
   - Sau khi đăng nhập tài khoản `hocsinhchamchi` / `123`: gọi `GET /api/semester-checklist`, `PUT /api/semester-checklist/hoc-phan`, `PUT /api/semester-checklist/mon/:maMon`. Khi API của Người 3 chưa merge vào `main`, server trả `API route not found` và giao diện hiển thị rõ thông báo + nút **Thử lại**.
