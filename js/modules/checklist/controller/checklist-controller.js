/** Controller module: điều phối luồng dữ liệu và sự kiện Checklist học kỳ. */
const ChecklistController = {
  data: null,
  isSaving: false,
  retryAction: null,
  _savedBadgeTimer: null,

  init() {
    ChecklistView.renderMockBanner(ChecklistService.getMockMode());
    this.bindEvents();
    this.loadChecklist();
  },

  isAuthenticated() {
    const user = typeof UserService !== "undefined" ? UserService.getCurrentUser() : null;
    const token = sessionStorage.getItem("edumarket-access-token");
    return Boolean(user && (!Storage.remoteConnected || token));
  },

  async loadChecklist() {
    const mockMode = ChecklistService.getMockMode();
    if (!mockMode && !this.isAuthenticated()) {
      ChecklistView.renderErrorBanner(null);
      ChecklistView.renderSaveStatus(null);
      ChecklistView.renderAuthRequired();
      return;
    }

    ChecklistView.renderErrorBanner(null);
    if (!this.data) ChecklistView.renderLoading();

    try {
      this.data = await ChecklistService.layChecklist();
      this.retryAction = null;
      ChecklistView.renderApp(this);
    } catch (error) {
      this._handleError(error, () => this.loadChecklist(), "Không tải được checklist");
      if (!this.data) ChecklistView.renderApp(this);
    }
  },

  async _runMutation(actionFn, successTitle, successMessage) {
    if (this.isSaving) return;
    this.isSaving = true;
    clearTimeout(this._savedBadgeTimer);
    ChecklistView.renderErrorBanner(null);
    ChecklistView.renderSaveStatus("saving");
    ChecklistView.renderApp(this);

    try {
      this.data = await actionFn();
      this.isSaving = false;
      this.retryAction = null;
      ChecklistView.renderSaveStatus("saved");
      ChecklistView.renderApp(this);
      Toast.success(successTitle, successMessage);
      this._savedBadgeTimer = setTimeout(() => {
        if (!this.isSaving) ChecklistView.renderSaveStatus(null);
      }, 2500);
    } catch (error) {
      this.isSaving = false;
      ChecklistView.renderSaveStatus("error");
      this._handleError(error, () => this._runMutation(actionFn, successTitle, successMessage), "Lưu thất bại");
      ChecklistView.renderApp(this);
    }
  },

  _handleError(error, retryFn, toastTitle) {
    const mockMode = ChecklistService.getMockMode();
    if (!mockMode && !this.isAuthenticated()) {
      ChecklistView.renderErrorBanner(null);
      ChecklistView.renderSaveStatus(null);
      ChecklistView.renderAuthRequired();
      Toast.warning("Phiên đăng nhập", "Vui lòng đăng nhập để tiếp tục sử dụng Checklist học kỳ.");
      return;
    }

    const message = error?.message || "Đã có lỗi xảy ra, vui lòng thử lại.";
    this.retryAction = retryFn;
    ChecklistView.renderErrorBanner(message);
    ChecklistView.showErrorToastWithRetry(toastTitle, message, retryFn);
  },

  _getSelectedEdition(maMon) {
    const selectEl = document.querySelector(`.js-edition-select[data-ma-mon="${CSS.escape(maMon)}"]`);
    if (!selectEl) return null;
    return selectEl.value ? selectEl.value : null;
  },

  bindEvents() {
    document.addEventListener("change", (e) => {
      const courseCheckbox = e.target.closest(".js-course-checkbox");
      if (courseCheckbox) {
        const selected = Array.from(document.querySelectorAll(".js-course-checkbox:checked"))
          .map(el => el.value);
        this._runMutation(
          () => ChecklistService.luuHocPhan(selected),
          "Đã lưu học phần",
          "Danh sách học phần của bạn đã được cập nhật."
        );
        return;
      }

      const editionSelect = e.target.closest(".js-edition-select");
      if (editionSelect && editionSelect.dataset.tracking === "1") {
        const maMon = editionSelect.dataset.maMon;
        const anBanCanTim = editionSelect.value ? editionSelect.value : null;
        this._runMutation(
          () => ChecklistService.capNhatMon(maMon, "DangTim", anBanCanTim),
          "Đã cập nhật ấn bản",
          anBanCanTim ? `Đang tìm bản ${anBanCanTim}.` : "Đang tìm bất kỳ ấn bản nào."
        );
      }
    });

    document.addEventListener("click", (e) => {
      const btnRetry = e.target.closest("#btn-retry-checklist");
      if (btnRetry) {
        if (typeof this.retryAction === "function") {
          this.retryAction();
        } else {
          this.loadChecklist();
        }
        return;
      }

      const btnDaCo = e.target.closest(".js-btn-daco");
      if (btnDaCo) {
        const maMon = btnDaCo.dataset.maMon;
        this._runMutation(
          () => ChecklistService.capNhatMon(maMon, "DaCo", null),
          "Đã cập nhật",
          "Đã đánh dấu món này là Đã có."
        );
        return;
      }

      const btnDangTim = e.target.closest(".js-btn-dangtim");
      if (btnDangTim) {
        const maMon = btnDangTim.dataset.maMon;
        const anBanCanTim = this._getSelectedEdition(maMon);
        this._runMutation(
          () => ChecklistService.capNhatMon(maMon, "DangTim", anBanCanTim),
          "Đã lưu nhu cầu tìm",
          anBanCanTim ? `Đang theo dõi ấn bản ${anBanCanTim}.` : "Đang theo dõi tất cả ấn bản."
        );
        return;
      }

      const btnHuy = e.target.closest(".js-btn-huy");
      if (btnHuy) {
        const maMon = btnHuy.dataset.maMon;
        this._runMutation(
          () => ChecklistService.capNhatMon(maMon, "ChuaCo", null),
          "Đã cập nhật",
          "Đã chuyển trạng thái về Chưa có."
        );
        return;
      }

      const btnReadNotif = e.target.closest(".js-btn-read-notif");
      if (btnReadNotif) {
        const id = btnReadNotif.dataset.notifId;
        this._markNotificationRead(id);
      }
    });
  },

  async _markNotificationRead(id) {
    if (this.isSaving) return;
    this.isSaving = true;
    ChecklistView.renderSaveStatus("saving");
    try {
      await ChecklistService.danhDauThongBaoDaDoc(id);
      if (this.data && Array.isArray(this.data.thongBao)) {
        this.data.thongBao = this.data.thongBao.map(tb =>
          tb.id === id ? { ...tb, daDoc: true } : tb
        );
      }
      this.isSaving = false;
      ChecklistView.renderSaveStatus("saved");
      ChecklistView.renderApp(this);
      Toast.success("Đã đọc", "Đã đánh dấu thông báo là đã đọc.");
    } catch (error) {
      this.isSaving = false;
      ChecklistView.renderSaveStatus("error");
      this._handleError(error, () => this._markNotificationRead(id), "Không cập nhật được thông báo");
    }
  }
};

document.addEventListener("DOMContentLoaded", () => {
  Storage.ready.then(() => ChecklistController.init());
});
