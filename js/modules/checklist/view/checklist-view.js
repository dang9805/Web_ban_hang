/** View module: render giao diện Checklist học kỳ. */
const ChecklistView = {
  STATUS_META: {
    ChuaCo: { label: "Chưa có", badgeClass: "checklist-badge-chuaco", icon: "fa-regular fa-circle" },
    DaCo: { label: "Đã có", badgeClass: "checklist-badge-daco", icon: "fa-solid fa-circle-check" },
    DangTim: { label: "Đang tìm", badgeClass: "checklist-badge-dangtim", icon: "fa-solid fa-magnifying-glass" },
    CoNguoiBan: { label: "Có người bán", badgeClass: "checklist-badge-conguoiban", icon: "fa-solid fa-bell" }
  },

  escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  safeUrl(url) {
    const str = String(url || "").trim();
    if (/^[a-zA-Z0-9._/-]+\.html(\?[a-zA-Z0-9=&_%.-]*)?$/.test(str)) {
      return str;
    }
    return "#";
  },

  renderSaveStatus(state) {
    const statusEl = document.getElementById("checklist-save-status");
    if (!statusEl) return;

    if (state === "saving") {
      statusEl.className = "checklist-save-pill is-saving";
      statusEl.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>Đang lưu...</span>`;
    } else if (state === "saved") {
      statusEl.className = "checklist-save-pill is-saved";
      statusEl.innerHTML = `<i class="fa-solid fa-check"></i> <span>Đã lưu</span>`;
    } else if (state === "error") {
      statusEl.className = "checklist-save-pill is-error";
      statusEl.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> <span>Lưu chưa thành công</span>`;
    } else {
      statusEl.className = "checklist-save-pill d-none";
      statusEl.innerHTML = "";
    }
  },

  renderMockBanner(mockMode) {
    const bannerEl = document.getElementById("checklist-mock-banner");
    if (!bannerEl) return;

    if (!mockMode) {
      bannerEl.classList.add("d-none");
      bannerEl.innerHTML = "";
      return;
    }

    const modeLabels = {
      "co-tin": "Dữ liệu mẫu: Có tin khớp (?mock=co-tin)",
      "chua-co-tin": "Dữ liệu mẫu: Chưa chọn học phần (?mock=chua-co-tin)",
      "loi": "Dữ liệu mẫu: Mô phỏng lỗi (?mock=loi)"
    };

    bannerEl.classList.remove("d-none");
    bannerEl.innerHTML = `
      <div class="checklist-mock-info">
        <i class="fa-solid fa-flask"></i>
        <span>Đang chạy chế độ thử nghiệm: <strong>${this.escapeHtml(modeLabels[mockMode] || mockMode)}</strong></span>
      </div>
      <div class="checklist-mock-links">
        <a href="checklisthocky.html?mock=co-tin" class="btn btn-sm ${mockMode === "co-tin" ? "btn-primary" : "btn-light"}">Có tin</a>
        <a href="checklisthocky.html?mock=chua-co-tin" class="btn btn-sm ${mockMode === "chua-co-tin" ? "btn-primary" : "btn-light"}">Chưa có tin</a>
        <a href="checklisthocky.html?mock=loi" class="btn btn-sm ${mockMode === "loi" ? "btn-primary" : "btn-light"}">Lỗi</a>
        <a href="checklisthocky.html" class="btn btn-sm btn-outline">API thật</a>
      </div>
    `;
  },

  renderErrorBanner(errorMessage) {
    const errorEl = document.getElementById("checklist-error-banner");
    if (!errorEl) return;

    if (!errorMessage) {
      errorEl.classList.add("d-none");
      errorEl.innerHTML = "";
      return;
    }

    errorEl.classList.remove("d-none");
    errorEl.innerHTML = `
      <div class="checklist-error-content">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <div>
          <div class="fw-semibold">Không thể tải hoặc lưu dữ liệu Checklist</div>
          <div class="checklist-error-msg">${this.escapeHtml(errorMessage)}</div>
        </div>
      </div>
      <button type="button" id="btn-retry-checklist" class="btn btn-sm btn-danger">
        <i class="fa-solid fa-rotate-right"></i> Thử lại
      </button>
    `;
  },

  showErrorToastWithRetry(title, errorMessage, onRetry) {
    Toast.error(title, errorMessage, 6000);
    const container = document.getElementById("toast-container");
    const toastList = container ? container.querySelectorAll(".toast-error") : [];
    const latestToast = toastList.length > 0 ? toastList[toastList.length - 1] : null;
    const contentEl = latestToast ? latestToast.querySelector(".toast-content") : null;
    if (!contentEl) return;

    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.className = "btn btn-sm btn-danger mt-2";
    retryBtn.innerHTML = `<i class="fa-solid fa-rotate-right"></i> Thử lại`;
    retryBtn.addEventListener("click", () => {
      const closeBtn = latestToast.querySelector(".toast-close");
      if (closeBtn) closeBtn.click();
      if (typeof onRetry === "function") onRetry();
    });
    contentEl.appendChild(retryBtn);
  },

  renderAuthRequired() {
    const container = document.getElementById("checklist-app-container");
    if (!container) return;

    container.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-user-lock empty-state-icon text-primary"></i>
        <div class="empty-state-title">Vui lòng đăng nhập để dùng Checklist học kỳ</div>
        <p class="empty-state-desc">
          Checklist học phần và danh sách tài liệu đang tìm được lưu riêng theo tài khoản sinh viên của bạn.
        </p>
        <div class="d-flex align-center justify-center gap-3 flex-wrap">
          <a href="dangnhap.html" class="btn btn-primary">
            <i class="fa-solid fa-right-to-bracket"></i> Đăng Nhập Ngay
          </a>
          <a href="trangchu.html" class="btn btn-light">Về Trang Chủ</a>
        </div>
      </div>
    `;
  },

  renderLoading() {
    const container = document.getElementById("checklist-app-container");
    if (!container) return;

    container.innerHTML = `
      <div class="checklist-card text-center py-5">
        <i class="fa-solid fa-spinner fa-spin text-primary" style="font-size: 2rem;"></i>
        <p class="text-muted mt-3">Đang tải Checklist học kỳ của bạn...</p>
      </div>
    `;
  },

  renderApp(controller) {
    const container = document.getElementById("checklist-app-container");
    if (!container) return;

    const data = controller.data;
    if (!data) {
      container.innerHTML = `
        <div class="empty-state">
          <i class="fa-solid fa-circle-exclamation empty-state-icon text-danger"></i>
          <div class="empty-state-title">Chưa thể hiển thị Checklist học kỳ</div>
          <p class="empty-state-desc">Vui lòng bấm <strong>Thử lại</strong> ở thông báo phía trên để tải lại dữ liệu.</p>
        </div>
      `;
      return;
    }

    const catalog = typeof DANH_MUC_HOC_PHAN !== "undefined" ? DANH_MUC_HOC_PHAN : [];
    const selectedCourses = new Set(data.daChonHocPhan || []);
    const stats = this._computeStats(data.hocPhan || []);
    const notifications = Array.isArray(data.thongBao) ? data.thongBao : [];

    container.innerHTML = `
      ${notifications.length > 0 ? this._renderNotificationsSection(notifications) : ""}
      ${this._renderCourseSelector(catalog, selectedCourses, controller.isSaving)}
      ${this._renderSummaryBar(stats)}
      ${this._renderCoursesList(data.hocPhan || [], controller.isSaving)}
    `;
  },

  _computeStats(hocPhanList) {
    const stats = { total: 0, ChuaCo: 0, DaCo: 0, DangTim: 0, CoNguoiBan: 0 };
    hocPhanList.forEach(hp => {
      (hp.cacMon || []).forEach(mon => {
        stats.total += 1;
        const key = stats[mon.trangThai] !== undefined ? mon.trangThai : "ChuaCo";
        stats[key] += 1;
      });
    });
    return stats;
  },

  _renderCourseSelector(catalog, selectedCourses, disabled) {
    const isEmptySelection = selectedCourses.size === 0;
    return `
      <section class="checklist-card ${isEmptySelection ? "is-highlighted" : ""}">
        <div class="checklist-card-header">
          <div>
            <h2 class="checklist-section-title">
              <i class="fa-solid fa-graduation-cap text-primary"></i>
              Chọn học phần trong học kỳ
            </h2>
            <p class="text-muted checklist-subtitle">
              Tick chọn học phần bạn đang học để xem danh sách giáo trình, bài tập và dụng cụ cần chuẩn bị.
            </p>
          </div>
          <span class="badge" style="background: var(--color-primary-light); color: var(--color-primary);">
            Đã chọn ${selectedCourses.size}/${catalog.length} học phần
          </span>
        </div>

        <div class="checklist-course-grid">
          ${catalog.map(hp => {
            const checked = selectedCourses.has(hp.maHocPhan);
            const monCount = (hp.cacMon || []).length;
            return `
              <label class="checklist-course-option ${checked ? "is-selected" : ""}">
                <input
                  type="checkbox"
                  class="js-course-checkbox"
                  value="${this.escapeHtml(hp.maHocPhan)}"
                  ${checked ? "checked" : ""}
                  ${disabled ? "disabled" : ""}
                >
                <div class="checklist-course-option-body">
                  <div class="checklist-course-option-title">${this.escapeHtml(hp.ten)}</div>
                  <div class="checklist-course-option-meta">
                    <span class="checklist-code-chip">${this.escapeHtml(hp.maHocPhan)}</span>
                    <span>${monCount} món cần chuẩn bị</span>
                  </div>
                </div>
              </label>
            `;
          }).join("")}
        </div>
      </section>
    `;
  },

  _renderSummaryBar(stats) {
    if (stats.total === 0) return "";
    return `
      <div class="checklist-stats-grid">
        <div class="checklist-stat-item">
          <span class="checklist-stat-label">Tổng số món</span>
          <strong class="checklist-stat-value">${stats.total}</strong>
        </div>
        <div class="checklist-stat-item">
          <span class="checklist-stat-label">Có người bán</span>
          <strong class="checklist-stat-value text-primary">${stats.CoNguoiBan}</strong>
        </div>
        <div class="checklist-stat-item">
          <span class="checklist-stat-label">Đang tìm</span>
          <strong class="checklist-stat-value text-warning">${stats.DangTim}</strong>
        </div>
        <div class="checklist-stat-item">
          <span class="checklist-stat-label">Đã có</span>
          <strong class="checklist-stat-value text-success">${stats.DaCo}</strong>
        </div>
        <div class="checklist-stat-item">
          <span class="checklist-stat-label">Chưa có</span>
          <strong class="checklist-stat-value text-muted">${stats.ChuaCo}</strong>
        </div>
      </div>
    `;
  },

  _renderCoursesList(hocPhanList, disabled) {
    if (hocPhanList.length === 0) {
      return `
        <div class="empty-state">
          <i class="fa-solid fa-list-check empty-state-icon text-primary"></i>
          <div class="empty-state-title">Bạn chưa chọn học phần nào</div>
          <p class="empty-state-desc">
            Hãy chọn ít nhất một học phần ở khung phía trên (ví dụ <strong>Giải tích 1</strong> hoặc <strong>Hệ thống &amp; Công nghệ Web</strong>) để hiện danh sách món cần chuẩn bị.
          </p>
        </div>
      `;
    }

    return hocPhanList.map(hp => `
      <section class="checklist-card">
        <div class="checklist-card-header">
          <div class="d-flex align-center gap-2 flex-wrap">
            <span class="checklist-code-chip is-primary">${this.escapeHtml(hp.maHocPhan)}</span>
            <h3 class="checklist-course-heading">${this.escapeHtml(hp.ten)}</h3>
          </div>
          <a href="danhsachsanpham.html?hocPhan=${encodeURIComponent(hp.maHocPhan)}" class="btn btn-sm btn-outline">
            <i class="fa-solid fa-magnifying-glass"></i> Xem tin theo học phần
          </a>
        </div>

        <div class="checklist-items-list">
          ${(hp.cacMon || []).map(mon => this._renderMonItem(hp, mon, disabled)).join("")}
        </div>
      </section>
    `).join("");
  },

  _renderMonItem(hp, mon, disabled) {
    const statusInfo = this.STATUS_META[mon.trangThai] || this.STATUS_META.ChuaCo;
    const editions = Array.isArray(mon.danhSachAnBan) ? mon.danhSachAnBan : [];
    const hasEditions = editions.length > 0;
    const isTracking = mon.trangThai === "DangTim" || mon.trangThai === "CoNguoiBan";
    const isOwned = mon.trangThai === "DaCo";
    const selectedEdition = mon.anBanCanTim || "";
    const listings = Array.isArray(mon.tinKhop) ? mon.tinKhop : [];

    const editionLabel = isTracking && hasEditions
      ? (mon.anBanCanTim ? `Ấn bản cần tìm: ${this.escapeHtml(mon.anBanCanTim)}` : "Ấn bản cần tìm: Bản nào cũng được")
      : "";

    return `
      <article class="checklist-mon-row" data-ma-mon="${this.escapeHtml(mon.maMon)}">
        <div class="checklist-mon-main">
          <div class="checklist-mon-info">
            <div class="checklist-mon-title-row">
              <h4 class="checklist-mon-title">${this.escapeHtml(mon.ten)}</h4>
              <span class="badge badge-status ${statusInfo.badgeClass}">
                <i class="${statusInfo.icon}"></i> ${statusInfo.label}
              </span>
            </div>
            <div class="checklist-mon-meta">
              <span>Mã món: <code>${this.escapeHtml(mon.maMon)}</code></span>
              ${editionLabel ? `<span>• ${editionLabel}</span>` : ""}
              <a href="danhsachsanpham.html?hocPhan=${encodeURIComponent(hp.maHocPhan)}&mon=${encodeURIComponent(mon.maMon)}" class="text-primary">
                Lọc trên sàn <i class="fa-solid fa-arrow-up-right-from-square" style="font-size: 0.72rem;"></i>
              </a>
            </div>
          </div>

          <div class="checklist-mon-actions">
            ${hasEditions ? `
              <select
                class="form-input checklist-edition-select js-edition-select"
                data-ma-mon="${this.escapeHtml(mon.maMon)}"
                data-tracking="${isTracking ? "1" : "0"}"
                aria-label="Chọn ấn bản cần tìm cho ${this.escapeHtml(mon.ten)}"
                ${disabled ? "disabled" : ""}
              >
                <option value="" ${selectedEdition === "" ? "selected" : ""}>Bản nào cũng được</option>
                ${editions.map(ed => `
                  <option value="${this.escapeHtml(ed)}" ${selectedEdition === ed ? "selected" : ""}>Bản ${this.escapeHtml(ed)}</option>
                `).join("")}
              </select>
            ` : ""}

            <button
              type="button"
              class="btn btn-sm ${isOwned ? "btn-success-active" : "btn-light"} js-btn-daco"
              data-ma-mon="${this.escapeHtml(mon.maMon)}"
              ${disabled || isOwned ? "disabled" : ""}
            >
              <i class="fa-solid fa-check"></i> ${isOwned ? "Đã có" : "Đánh dấu Đã có"}
            </button>

            <button
              type="button"
              class="btn btn-sm ${isTracking ? "btn-primary" : "btn-outline"} js-btn-dangtim"
              data-ma-mon="${this.escapeHtml(mon.maMon)}"
              ${disabled ? "disabled" : ""}
            >
              <i class="fa-solid fa-binoculars"></i> ${isTracking ? "Cập nhật Đang tìm" : "Theo dõi Đang tìm"}
            </button>

            ${(isTracking || isOwned) ? `
              <button
                type="button"
                class="btn btn-sm btn-light text-danger js-btn-huy"
                data-ma-mon="${this.escapeHtml(mon.maMon)}"
                ${disabled ? "disabled" : ""}
              >
                <i class="fa-solid fa-xmark"></i> ${isTracking ? "Hủy theo dõi" : "Bỏ Đã có"}
              </button>
            ` : ""}
          </div>
        </div>

        ${mon.trangThai === "CoNguoiBan" && listings.length > 0 ? `
          <div class="checklist-listings-box">
            <div class="checklist-listings-header">
              <i class="fa-solid fa-store text-primary"></i>
              <span>Tìm thấy <strong>${listings.length}</strong> tin đang bán còn hàng khớp nhu cầu:</span>
            </div>
            <div class="checklist-listings-list">
              ${listings.map(tin => this._renderListingItem(tin)).join("")}
            </div>
          </div>
        ` : ""}
      </article>
    `;
  },

  _renderListingItem(tin) {
    const anBanText = tin.anBan ? `Bản ${this.escapeHtml(tin.anBan)}` : "Không rõ ấn bản";
    const priceText = typeof FormatHelper !== "undefined"
      ? FormatHelper.formatVND(Number(tin.gia || 0))
      : `${Number(tin.gia || 0).toLocaleString("vi-VN")} đ`;

    return `
      <div class="checklist-listing-card">
        <div class="checklist-listing-info">
          <div class="checklist-listing-title">${this.escapeHtml(tin.ten)}</div>
          <div class="checklist-listing-meta">
            <span class="checklist-listing-price">${this.escapeHtml(priceText)}</span>
            <span class="checklist-listing-tag">${this.escapeHtml(tin.tinhTrang || "Không rõ")}</span>
            <span class="checklist-listing-tag">${anBanText}</span>
            <span class="text-muted"><i class="fa-solid fa-shop"></i> ${this.escapeHtml(tin.tenShop || "Shop sinh viên")}</span>
          </div>
        </div>
        <a href="${this.safeUrl(tin.url)}" class="btn btn-sm btn-primary checklist-open-listing-btn">
          Mở tin <i class="fa-solid fa-arrow-right"></i>
        </a>
      </div>
    `;
  },

  _renderNotificationsSection(notifications) {
    const unreadCount = notifications.filter(tb => !tb.daDoc).length;
    return `
      <section class="checklist-card">
        <div class="checklist-card-header">
          <h2 class="checklist-section-title">
            <i class="fa-solid fa-bell text-warning"></i>
            Thông báo tin phù hợp
          </h2>
          <span class="badge" style="background: var(--color-warning-light); color: #b45309;">
            ${unreadCount} chưa đọc
          </span>
        </div>
        <div class="checklist-notif-list">
          ${notifications.map(tb => `
            <div class="checklist-notif-item ${tb.daDoc ? "is-read" : "is-unread"}">
              <div class="checklist-notif-body">
                <div class="fw-medium">${this.escapeHtml(tb.noiDung)}</div>
                <div class="text-muted" style="font-size: 0.8rem;">
                  Môn ${this.escapeHtml(tb.maMon || "")} • ${this.escapeHtml(tb.taoLuc || "")}
                </div>
              </div>
              <div class="d-flex align-center gap-2 flex-wrap">
                ${tb.sanPhamId ? `
                  <a href="chitietsanpham.html?id=${encodeURIComponent(tb.sanPhamId)}" class="btn btn-sm btn-outline">Xem tin</a>
                ` : ""}
                ${!tb.daDoc ? `
                  <button type="button" class="btn btn-sm btn-light js-btn-read-notif" data-notif-id="${this.escapeHtml(tb.id)}">
                    Đánh dấu đã đọc
                  </button>
                ` : `<span class="text-muted" style="font-size: 0.8rem;">Đã đọc</span>`}
              </div>
            </div>
          `).join("")}
        </div>
      </section>
    `;
  }
};
