# Người 1 — Dữ liệu mẫu: tin đăng theo học phần

Sáu tin dưới đây là dữ liệu mẫu cho phần **đăng bán và tìm đồ theo học phần**. Tất cả đăng **bằng tay qua form** (không có script, không sửa DB) bằng tài khoản B — người bán.

Mục tiêu: sau khi PR này vào `main`, có sẵn một bộ tin thật để chụp ảnh minh chứng và để Người 3 đăng lại, dùng test API tìm tin khớp.

## Tài khoản dùng để đăng

| Vai trò | Tài khoản | Mật khẩu | id |
|---|---|---|---|
| B — người bán | `bachkhoastore` | `123` | `user_shop2` |

Mỗi lần khởi động lại server phải đăng nhập lại (secret JWT mới).

## Sáu tin cần đăng

| Tin | `maHocPhan` | `maMon` | `anBan` | `tinhTrang` | Tồn kho |
|---|---|---|---|---|---|
| Giáo trình Giải tích 1 bản 2021 | `GT1` | `GT1-GT` | `2021` | Tốt | 1 |
| Giáo trình Giải tích 1 bản 2018 | `GT1` | `GT1-GT` | `2018` | Đã cũ | 1 |
| Giáo trình Giải tích 1 không rõ bản | `GT1` | `GT1-GT` | `null` | Như mới | 1 |
| Máy tính cầm tay | `GT1` | `GT1-MT` | `null` | Tốt | 1 |
| Giáo trình Web bản 2024 | `CNWEB` | `CNWEB-GT` | `2024` | Mới 100% | 1 |
| Áo khoác (tin bán thường) | — | — | — | Mới 100% | 1 |

Ghi chú bảng:

- `null` = **để trống ấn bản** (trên form chọn **Không rõ**); payload lưu `anBan: null` chứ không phải `""`.
- `—` = tin bán thường, **không có** 3 trường học phần trong payload (không có `maHocPhan`, `maMon`, `anBan`).
- Ba tin `GT1-GT` cố ý trùng học phần + món, chỉ khác ấn bản — đây là bộ dữ liệu chính để thử lọc và khớp.
- `GT1-MT` (máy tính cầm tay) là món **không có danh sách ấn bản**, nên ô Ấn bản không bao giờ hiện ra.

## Cách đăng

1. Chạy web:

   ```bash
   npm start            # cần Node.js >= 22.13
   # mở http://localhost:3000
   ```

2. Đăng nhập `bachkhoastore` / `123` → vào **Kênh Người Bán** (`kenhnguoiban.html`) → kéo xuống form **Đăng sản phẩm mới**.
3. Với **5 tin có học phần** (4 tin `GT1` + 1 tin `CNWEB`), làm theo đúng thứ tự sau — thứ tự quan trọng vì ô sau phụ thuộc ô trước:
   1. **Học phần (nếu có)** → chọn `Giải tích 1` hoặc `Hệ thống & Công nghệ Web`.
      - Vừa chọn xong, ô **Món thuộc học phần** mới bật lên.
      - Nếu để `-- Không thuộc học phần --` thì ô Món bị khóa và không có ô Ấn bản (đây là tin thường).
   2. **Món thuộc học phần** → chọn `Giáo trình Giải tích 1` (`GT1-GT`), `Máy tính cầm tay` (`GT1-MT`) hoặc `Giáo trình Hệ thống & Công nghệ Web` (`CNWEB-GT`).
   3. **Ấn bản** → ô này chỉ hiện khi món có danh sách ấn bản:
      - `GT1-GT`: chọn `2021`, `2018`, và với tin "không rõ bản" thì chọn **Không rõ** (mục cuối danh sách).
      - `CNWEB-GT`: chọn `2024`.
      - `GT1-MT` (máy tính cầm tay): **ô Ấn bản không xuất hiện** — môn này không có danh sách ấn bản, cứ để nguyên và đăng, payload sẽ có `anBan: null`.
   4. **Tình trạng món đồ** → chọn đúng giá trị trong bảng (`Tốt` / `Đã cũ` / `Như mới` / `Mới 100%`).
   5. **Số lượng có sẵn** → `1` cho cả 6 tin.
   6. **Giá bán**, **tên**, **mô tả**, **danh mục** tự chọn hợp lý, miễn đúng loại hàng:
      - Giáo trình → danh mục **Sách & Giáo Trình**, giá gợi ý 30.000–60.000đ.
      - Máy tính cầm tay → **Thiết Bị Điện Tử**, giá gợi ý 150.000đ.
      - Áo khoác → danh mục gần nhất (**Balo & Túi Xách**), giá gợi ý 80.000đ.
      - Ảnh sản phẩm không bắt buộc, có thể dán link Unsplash bất kỳ.
4. Với **áo khoác** (tin bán thường): để nguyên **Học phần = `-- Không thuộc học phần --`**, không chọn món, không chọn ấn bản. Chỉ nhập tên, danh mục, giá, tồn kho `1`, tình trạng `Mới 100%`, mô tả.
5. Bấm **Đăng Lên Sàn Ngay** sau mỗi tin (form tự xóa trắng để đăng tin tiếp theo).

### Kiểm tra sau khi đăng

Đăng nhập B, mở Console ở `kenhnguoiban.html`:

```js
// Lấy các tin vừa đăng (mới nhất ở đầu)
ProductService.getAll()
  .filter(p => p.nguoiBanId === "user_shop2")
  .slice(0, 6)
  .map(p => ({ ten: p.ten, maHocPhan: p.maHocPhan, maMon: p.maMon, anBan: p.anBan, tinhTrang: p.tinhTrang }));
```

Kỳ vọng:

- 5 tin học phần có đủ `maHocPhan` + `maMon`; tin "không rõ bản" và máy tính cầm tay có `anBan: null` (không phải `""`).
- Áo khoác **không có** cả 3 trường trên (`maHocPhan` là `undefined`).
- Bấm vào một tin để mở trang chi tiết: khối thông số hiện đúng học phần / món / ấn bản, và hiện **Không rõ** khi `anBan` là `null`.
- Thử lọc trên danh sách: `danhsachsanpham.html?hocPhan=GT1` → chỉ còn tin `GT1`; thêm `&mon=GT1-GT` → chỉ còn 3 tin giáo trình Giải tích 1 (máy tính cầm tay biến mất); áo khoác không bao giờ lọt vào kết quả lọc học phần.

## Mục đích

- **Minh chứng cho PR**: ảnh form (đã chọn học phần/món/ấn bản), ảnh trang chi tiết, và một object sản phẩm có học phần lấy từ Console.
- **Bàn giao cho Người 3**: sau khi PR vào `main`, Người 3 đăng lại đúng 6 tin này qua form để có dữ liệu thật, thay cho tin mẫu, rồi test API tìm tin khớp.
- **Bộ dữ liệu cố ý chọn để thử quy tắc khớp ấn bản**:
  - `GT1` + `GT1-GT` bản **2021** và bản **2018**: cặp khớp – không khớp rõ ràng khi so ấn bản.
  - `GT1` + `GT1-GT` **không rõ bản** (`anBan: null`): ca biên — quy tắc khớp phải xử lý nhất quán (khớp rộng hay bị loại), và đây chính là cặp **2021 vs "không rõ"** cần kiểm tra.
  - `GT1` + `GT1-MT` (máy tính cầm tay): cùng học phần nhưng **khác món**, ấn bản luôn `null` — dùng để chắc rằng khớp phải trùng cả món, không chỉ trùng học phần.
  - `CNWEB` + `CNWEB-GT` **2024**: khác học phần — không được xuất hiện khi tìm theo `GT1`.
  - Áo khoác (tin thường): không có trường học phần — không được lọt vào kết quả tìm/lọc theo học phần.
