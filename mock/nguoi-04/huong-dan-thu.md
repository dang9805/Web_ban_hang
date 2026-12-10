# Người 4 — Hướng dẫn thử "Đặt hàng nhận tại trường"

## Tài khoản mẫu (mật khẩu `123`)

| Vai trò | Tài khoản | id |
|---|---|---|
| A — người mua | `hocsinhchamchi` | `user_buyer1` |
| B — người bán | `bachkhoastore` | `user_shop2` |
| Người bán thứ hai (thử giỏ nhiều người bán) | `sinhvienpro` | `user_shop1` |

Sản phẩm của B: `SP04`, `SP05`, `SP08`, `SP09`, `SP10`... Sản phẩm của `sinhvienpro`: `SP01`, `SP02`, `SP03`...

## Chạy web

```bash
npm start            # cần Node.js >= 22.13
# mở http://localhost:3000
```

Mỗi lần khởi động lại server phải đăng nhập lại (secret JWT mới).

## Các bước thử

1. **Đặt đơn nhận tại trường**: đăng nhập A → thêm một sản phẩm của B (ví dụ `chitietsanpham.html?id=SP04`) vào giỏ → `giohang.html` → chọn **Nhận tại trường** → **Sảnh thư viện**, ngày mai, 14:00 → **Xác nhận đặt hàng**.
   - Ô địa chỉ bị ẩn, chỉ còn thẻ **Thanh toán khi gặp** (COD), không chọn được QR/SPayLater.
2. **Xem Đơn mua**: `donmua.html` hiện khối **Nhận tại trường** với điểm hẹn, giờ dạng `14:00 thứ Sáu, 11/12/2026` và nhãn **Chờ xác nhận lịch**.
   - Trong Console: `OrderService.getAll()[0]` có `hinhThucNhan`, `diemHen`, `gioHen` (+07:00), `lichHen: "ChoXacNhan"`, `xacNhanLichLuc: null`, `phuongThucThanhToan: "COD"`, `diaChi: "Nhận tại trường: Sảnh thư viện"`.
3. **Người bán xác nhận đơn**: đăng nhập B → `kenhnguoiban.html` → bấm **Xác nhận đơn** ở đơn vừa đặt → không bị `403`.
4. **Xem nhãn Đã xác nhận lịch** (không cần code Người 5):
   ```bash
   # Ctrl+C tắt server trước
   node mock/nguoi-04/danh-dau-da-xac-nhan.js <orderId>
   npm start
   ```
   Đăng nhập lại A → tải lại **Đơn mua** → thấy **Đã xác nhận lịch**.
5. **Giỏ nhiều người bán**: A thêm `SP01` (của `sinhvienpro`) cùng một sản phẩm của B vào giỏ, tick cả hai, chọn **Nhận tại trường** → hiện hướng dẫn đặt riêng từng người bán, nút đặt hàng bị khóa. Bỏ tick một món là đặt được.
6. **Server từ chối dữ liệu sai**: trên `giohang.html` (đăng nhập A, đã có `SP04` trong giỏ), chạy trong Console:
   ```js
   const bad = {
     orderId: "ORD-TEST-" + Date.now(), buyerId: "user_buyer1", trangThai: "ChoXacNhan",
     tenNguoiNhan: "A", sdt: "0987654321", items: [{ productId: "SP04", ten: "x", soLuong: 1,
       donGia: ProductService.getById("SP04").gia, shopId: "user_shop2" }],
     tongTien: ProductService.getById("SP04").gia, giamGia: 0, maGiamGia: null,
     phuongThucThanhToan: "COD", hinhThucNhan: "NhanTaiTruong", diemHen: "abc",
     gioHen: "2030-01-01T14:00:00+07:00", lichHen: "ChoXacNhan", xacNhanLichLuc: null,
     diaChi: "Nhận tại trường: abc"
   };
   await ApiClient.put("/state/orders", { value: [bad, ...OrderService.getAll()] }).catch(e => e.message);
   // -> "Điểm hẹn không hợp lệ." (HTTP 400, code DU_LIEU_KHONG_HOP_LE)
   ```
   Thử thêm: `gioHen: "2030-01-01T14:00:00"` (thiếu `+07:00`) → 400; thêm một món của `user_shop1` → 400 `NHIEU_NGUOI_BAN`.
7. **Đơn giao hàng COD thường**: chọn **Giao hàng**, nhập địa chỉ, COD → đặt được như trước; đơn có `hinhThucNhan: "GiaoHang"`.

Chạy toàn bộ hai lần: với SQLite đang có, và với SQLite mới (tắt server, xóa `server/data/edumarket.sqlite*`, chạy lại).
