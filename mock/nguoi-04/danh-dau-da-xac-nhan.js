#!/usr/bin/env node
/**
 * Người 4 — Script thử: đánh dấu một đơn "Nhận tại trường" là "Đã xác nhận lịch"
 * mà không cần code của Người 5.
 *
 * Cách dùng (TẮT server trước khi chạy):
 *   node mock/nguoi-04/danh-dau-da-xac-nhan.js <orderId>
 *
 * Script đọc payload của đơn trong bảng `orders`, đặt lichHen = "DaXacNhan"
 * và xacNhanLichLuc = thời điểm hiện tại (ISO, +07:00), rồi ghi lại.
 */
const path = require("node:path");
const fs = require("node:fs");
const { DatabaseSync } = require("node:sqlite");

const DB_PATH = path.resolve(__dirname, "../../server/data/edumarket.sqlite");

function nowVietnamIso() {
  const vn = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return `${vn.toISOString().slice(0, 19)}+07:00`;
}

function main() {
  const orderId = process.argv[2];
  if (!orderId) {
    console.error("Thiếu orderId. Cách dùng: node mock/nguoi-04/danh-dau-da-xac-nhan.js <orderId>");
    process.exit(1);
  }
  if (!fs.existsSync(DB_PATH)) {
    console.error(`Không tìm thấy cơ sở dữ liệu: ${DB_PATH}. Hãy chạy "npm start" một lần để tạo.`);
    process.exit(1);
  }

  const db = new DatabaseSync(DB_PATH);
  try {
    const row = db.prepare("SELECT payload FROM orders WHERE id = ?").get(orderId);
    if (!row) {
      console.error(`Không tìm thấy đơn ${orderId} trong bảng orders.`);
      process.exit(1);
    }
    const order = JSON.parse(row.payload);
    if (order.hinhThucNhan !== "NhanTaiTruong") {
      console.error(`Đơn ${orderId} không phải đơn nhận tại trường (hinhThucNhan = ${order.hinhThucNhan || "GiaoHang"}).`);
      process.exit(1);
    }
    if (order.lichHen === "DaXacNhan") {
      console.log(`Đơn ${orderId} đã ở trạng thái DaXacNhan (lúc ${order.xacNhanLichLuc}). Không đổi gì.`);
      return;
    }

    const next = { ...order, lichHen: "DaXacNhan", xacNhanLichLuc: nowVietnamIso() };
    db.prepare("UPDATE orders SET payload = ? WHERE id = ?").run(JSON.stringify(next), orderId);
    console.log(`Đã đánh dấu đơn ${orderId}: lichHen = DaXacNhan, xacNhanLichLuc = ${next.xacNhanLichLuc}`);
    console.log("Khởi động lại server (npm start), đăng nhập lại A rồi tải lại trang Đơn mua để xem nhãn \"Đã xác nhận lịch\".");
  } finally {
    db.close();
  }
}

main();
