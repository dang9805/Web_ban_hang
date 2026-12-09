/** View module: render giao diện và cập nhật phần tử DOM. */
const OrdersView = {
  renderOrders(controller) {
    const container = document.getElementById("orders-list-container");
    const emptyContainer = document.getElementById("orders-empty-state");
    if (!container) return;

    let filtered = [...controller.orders];
    if (controller.currentTab !== "all") {
      filtered = filtered.filter(o => o.trangThai === controller.currentTab);
    }

    if (filtered.length === 0) {
      container.innerHTML = "";
      if (emptyContainer) emptyContainer.classList.remove("d-none");
      return;
    }

    if (emptyContainer) emptyContainer.classList.add("d-none");

    container.innerHTML = filtered.map(order => controller.renderOrderCard(order)).join("");
  
  },
  renderOrderCard(controller, order) {
    const statusBadges = {
      ChoXacNhan: '<span class="badge badge-status status-choxacnhan">Chờ xác nhận</span>',
      DangChuanBi: '<span class="badge badge-status status-dangchuanbi">Shop đang chuẩn bị hàng</span>',
      DangGiao: '<span class="badge badge-status status-danggiao">Đang giao hàng</span>',
      DaGiao: '<span class="badge badge-status status-dagiao">Giao hàng thành công</span>',
      DaHuy: '<span class="badge badge-status status-dahuy">Đã hủy đơn</span>'
    };

    const paymentLabels = {
      COD: '<i class="fa-solid fa-money-bill-wave text-success"></i> Thanh toán khi nhận hàng (COD)',
      QR: '<i class="fa-solid fa-qrcode text-primary"></i> Chuyển khoản VietQR',
      SPayLater: '<i class="fa-solid fa-wallet text-warning"></i> Ví trả sau SPayLater sinh viên'
    };

    const isCancelled = order.trangThai === "DaHuy";
    const isPickup = order.hinhThucNhan === "NhanTaiTruong"; // Đơn cũ không có trường này => GiaoHang
    const paymentText = isPickup && order.phuongThucThanhToan === "COD"
      ? '<i class="fa-solid fa-hand-holding-dollar text-success"></i> Thanh toán khi gặp'
      : (paymentLabels[order.phuongThucThanhToan] || order.phuongThucThanhToan);

    return `
      <div class="order-card" data-id="${order.orderId}">
        <div class="order-card-header">
          <div>
            <span class="order-id-code">Mã đơn: ${order.orderId}</span>
            <span class="text-muted" style="margin-left: 12px; font-size: 0.85rem;">Ngày đặt: ${order.ngayDat}</span>
          </div>
          <div>
            ${statusBadges[order.trangThai] || statusBadges.ChoXacNhan}
          </div>
        </div>

        ${isCancelled ? `
          <div class="order-cancelled-notice">
            <i class="fa-solid fa-circle-exclamation"></i>
            <span>Đơn hàng này đã bị hủy. Toàn bộ sản phẩm đã được hoàn trả lại tồn kho của Shop.</span>
          </div>
        ` : `
          <!-- THANH LỘ TRÌNH TIẾN TRÌNH VẬN CHUYỂN TIMELINE -->
          <div class="order-timeline">
            ${controller.renderTimelineSteps(order.trangThai)}
          </div>
        `}

        ${isPickup ? this.renderPickupInfo(order) : ""}

        <!-- DANH SÁCH SẢN PHẨM TRONG ĐƠN -->
        <div class="order-items-list">
          ${order.items.map(item => `
            <div class="order-item-single">
              <img src="${item.anhChinh}" alt="${item.ten}" class="order-item-img">
              <div class="order-item-info">
                <div class="order-item-name">${item.ten}</div>
                <div class="d-flex align-center justify-between mt-1">
                  <span class="text-muted" style="font-size: 0.85rem;">Số lượng: x${item.soLuong}</span>
                  <span class="fw-semibold text-primary">${FormatHelper.formatVND(item.donGia)}</span>
                </div>
              </div>
            </div>
          `).join("")}
        </div>

        <!-- FOOTER ĐƠN HÀNG -->
        <div class="order-card-footer">
          <div>
            <div class="text-muted" style="font-size: 0.85rem; margin-bottom: 4px;">
              Hình thức thanh toán: ${paymentText}
            </div>
            <div class="text-muted" style="font-size: 0.85rem;">
              ${isPickup ? "Người nhận" : "Địa chỉ nhận"}: <span class="text-main">${order.tenNguoiNhan} (${order.sdt}) - ${order.diaChi}</span>
            </div>
          </div>

          <div class="d-flex align-center gap-3">
            <div class="text-right">
              <span class="text-secondary" style="font-size: 0.9rem;">Thành tiền: </span>
              <span class="order-total-price">${FormatHelper.formatVND(order.tongTien)}</span>
            </div>

            ${order.trangThai === "ChoXacNhan" ? `
              <button type="button" class="btn btn-outline btn-cancel-order text-danger" style="border-color: #ff424f;" data-id="${order.orderId}">
                <i class="fa-solid fa-xmark"></i> Hủy Đơn Hàng
              </button>
            ` : ""}
          </div>
        </div>
      </div>
    `;
  
  },
  PICKUP_POINT_LABELS: {
    SanhThuVien: "Sảnh thư viện",
    CongKTX: "Cổng ký túc xá"
  },

  SCHEDULE_BADGES: {
    ChoXacNhan: '<span class="badge" style="background: #fff4e5; color: #b26a00; border: 1px solid #ffb74d;"><i class="fa-regular fa-clock"></i> Chờ xác nhận lịch</span>',
    DaXacNhan: '<span class="badge" style="background: #e8f5e9; color: #1b7f3b; border: 1px solid #81c784;"><i class="fa-solid fa-calendar-check"></i> Đã xác nhận lịch</span>'
  },

  /**
   * "2026-12-10T14:00:00+07:00" -> "14:00 thứ Năm, 10/12/2026" (luôn theo giờ Việt Nam)
   */
  formatGioHen(iso) {
    const time = Date.parse(iso);
    if (!iso || Number.isNaN(time)) return iso || "";
    const vn = new Date(time + 7 * 60 * 60 * 1000);
    const pad = n => String(n).padStart(2, "0");
    const weekdays = ["Chủ nhật", "thứ Hai", "thứ Ba", "thứ Tư", "thứ Năm", "thứ Sáu", "thứ Bảy"];
    return `${pad(vn.getUTCHours())}:${pad(vn.getUTCMinutes())} ${weekdays[vn.getUTCDay()]}, ${pad(vn.getUTCDate())}/${pad(vn.getUTCMonth() + 1)}/${vn.getUTCFullYear()}`;
  },

  /**
   * Khối thông tin đơn nhận tại trường: điểm hẹn, giờ hẹn, nhãn lịch
   */
  renderPickupInfo(order) {
    const pointLabel = this.PICKUP_POINT_LABELS[order.diemHen] || order.diemHen || "";
    const scheduleBadge = this.SCHEDULE_BADGES[order.lichHen] || this.SCHEDULE_BADGES.ChoXacNhan;
    const confirmedAt = order.lichHen === "DaXacNhan" && order.xacNhanLichLuc
      ? `<div class="text-muted" style="font-size: 0.8rem; margin-top: 4px;">Người bán xác nhận lúc ${this.formatGioHen(order.xacNhanLichLuc)}</div>`
      : "";
    return `
      <div class="order-pickup-info" style="margin: 12px 0; padding: 12px 14px; border: 1px dashed #26aa99; border-radius: 8px; background: #f3fbfa; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
        <div style="font-size: 0.9rem;">
          <div class="fw-semibold" style="margin-bottom: 4px;"><i class="fa-solid fa-school text-success"></i> Nhận tại trường</div>
          <div><i class="fa-solid fa-location-dot text-primary"></i> Điểm hẹn: <b>${pointLabel}</b></div>
          <div><i class="fa-regular fa-calendar"></i> Giờ hẹn: <b>${this.formatGioHen(order.gioHen)}</b></div>
          ${confirmedAt}
        </div>
        <div>${scheduleBadge}</div>
      </div>
    `;
  },

  renderTimelineSteps(controller, currentStatus) {
    const steps = [
      { id: "ChoXacNhan", label: "Đã Đặt Hàng", icon: "fa-solid fa-receipt" },
      { id: "DangChuanBi", label: "Shop Đã Xác Nhận", icon: "fa-solid fa-box" },
      { id: "DangGiao", label: "Đang Giao Hàng", icon: "fa-solid fa-truck-fast" },
      { id: "DaGiao", label: "Đã Giao Thành Công", icon: "fa-solid fa-circle-check" }
    ];

    const statusWeights = {
      ChoXacNhan: 1,
      DangChuanBi: 2,
      DangGiao: 3,
      DaGiao: 4,
      DaHuy: 0
    };

    const currentWeight = statusWeights[currentStatus] || 1;

    return steps.map((step, index) => {
      const stepWeight = index + 1;
      let stateClass = "";

      if (stepWeight < currentWeight) {
        stateClass = "completed";
      } else if (stepWeight === currentWeight) {
        stateClass = "active";
      }

      return `
        <div class="timeline-step ${stateClass}">
          <div class="timeline-icon-box">
            <i class="${step.icon}"></i>
          </div>
          <div class="timeline-step-text">${step.label}</div>
        </div>
      `;
    }).join("");
  
  }
};
