/**
 * Model/Service cho Checklist học kỳ.
 * Hỗ trợ gọi API thật qua ApiClient và chế độ dữ liệu mẫu qua ?mock=co-tin | chua-co-tin | loi.
 */
const ChecklistService = {
  _mockState: null,
  _mockSavedItems: {},
  _mockListingsByMon: {},
  _mockLoadedMode: null,

  getMockMode() {
    const mode = new URLSearchParams(window.location.search).get("mock");
    if (mode === "co-tin" || mode === "chua-co-tin" || mode === "loi") {
      return mode;
    }
    return null;
  },

  _clone(value) {
    return JSON.parse(JSON.stringify(value));
  },

  _getCourseCatalog() {
    return typeof DANH_MUC_HOC_PHAN !== "undefined" ? DANH_MUC_HOC_PHAN : [];
  },

  _findMonInCatalog(maMon) {
    for (const hocPhan of this._getCourseCatalog()) {
      const mon = (hocPhan.cacMon || []).find(item => item.maMon === maMon);
      if (mon) return { hocPhan, mon };
    }
    return null;
  },

  async _fetchMockError() {
    const response = await fetch("mock/nguoi-02/loi.json", { cache: "no-store" });
    const body = await response.json().catch(() => ({}));
    const error = new Error(body.error || "Không lưu được, vui lòng thử lại");
    if (body.code) error.code = body.code;
    throw error;
  },

  _indexMockData(data) {
    this._mockSavedItems = {};
    this._mockListingsByMon = {};
    (data.hocPhan || []).forEach(hp => {
      (hp.cacMon || []).forEach(mon => {
        this._mockSavedItems[mon.maMon] = {
          trangThai: mon.trangThai || "ChuaCo",
          anBanCanTim: mon.anBanCanTim || null
        };
        if (Array.isArray(mon.tinKhop) && mon.tinKhop.length > 0) {
          this._mockListingsByMon[mon.maMon] = this._clone(mon.tinKhop);
        }
      });
    });
  },

  _matchListings(maMon, anBanCanTim) {
    const listings = this._mockListingsByMon[maMon] || [];
    const matched = listings.filter(tin => {
      if (anBanCanTim === null || anBanCanTim === undefined || anBanCanTim === "") {
        return true;
      }
      return tin.anBan === anBanCanTim;
    });
    return this._clone(matched).sort((a, b) => Number(a.gia || 0) - Number(b.gia || 0));
  },

  _buildMockResponse(daChonHocPhan) {
    const selectedSet = new Set(daChonHocPhan);
    const hocPhan = [];
    for (const course of this._getCourseCatalog()) {
      if (!selectedSet.has(course.maHocPhan)) continue;
      hocPhan.push({
        maHocPhan: course.maHocPhan,
        ten: course.ten,
        cacMon: (course.cacMon || []).map(mon => {
          const saved = this._mockSavedItems[mon.maMon] || { trangThai: "ChuaCo", anBanCanTim: null };
          const anBanCanTim = saved.trangThai === "DangTim" || saved.trangThai === "CoNguoiBan"
            ? (saved.anBanCanTim || null)
            : null;
          let trangThai = saved.trangThai || "ChuaCo";
          let tinKhop = [];
          if (trangThai === "DangTim" || trangThai === "CoNguoiBan") {
            tinKhop = this._matchListings(mon.maMon, anBanCanTim);
            trangThai = tinKhop.length > 0 ? "CoNguoiBan" : "DangTim";
          }
          return {
            maMon: mon.maMon,
            ten: mon.ten,
            danhSachAnBan: [...(mon.danhSachAnBan || [])],
            trangThai,
            anBanCanTim,
            tinKhop
          };
        })
      });
    }
    return {
      daChonHocPhan: hocPhan.map(item => item.maHocPhan),
      hocPhan,
      thongBao: this._clone(this._mockState?.thongBao || [])
    };
  },

  async layChecklist() {
    const mockMode = this.getMockMode();
    if (!mockMode) {
      return ApiClient.get("/semester-checklist");
    }
    if (mockMode === "loi") {
      return this._fetchMockError();
    }
    if (!this._mockState || this._mockLoadedMode !== mockMode) {
      const fileMap = {
        "co-tin": "mock/nguoi-02/checklist-co-tin.json",
        "chua-co-tin": "mock/nguoi-02/checklist-chua-co-tin.json"
      };
      const response = await fetch(fileMap[mockMode], { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`Không tải được dữ liệu mẫu (${response.status})`);
      }
      const data = await response.json();
      this._mockLoadedMode = mockMode;
      this._mockState = {
        daChonHocPhan: Array.isArray(data.daChonHocPhan) ? [...data.daChonHocPhan] : [],
        hocPhan: Array.isArray(data.hocPhan) ? this._clone(data.hocPhan) : [],
        thongBao: Array.isArray(data.thongBao) ? this._clone(data.thongBao) : []
      };
      this._indexMockData(this._mockState);
    }
    return this._clone(this._mockState);
  },

  async luuHocPhan(daChonHocPhan) {
    const mockMode = this.getMockMode();
    if (!mockMode) {
      return ApiClient.put("/semester-checklist/hoc-phan", { daChonHocPhan });
    }
    if (mockMode === "loi") {
      return this._fetchMockError();
    }
    if (!Array.isArray(daChonHocPhan)) {
      const error = new Error("Danh sách học phần không hợp lệ");
      error.code = "DU_LIEU_KHONG_HOP_LE";
      throw error;
    }
    const validCodes = new Set(this._getCourseCatalog().map(hp => hp.maHocPhan));
    for (const code of daChonHocPhan) {
      if (!validCodes.has(code)) {
        const error = new Error("Mã học phần không có trong danh mục");
        error.code = "DU_LIEU_KHONG_HOP_LE";
        throw error;
      }
    }
    if (!this._mockState) {
      await this.layChecklist();
    }
    this._mockState = this._buildMockResponse(daChonHocPhan);
    return this._clone(this._mockState);
  },

  async capNhatMon(maMon, trangThai, anBanCanTim = null) {
    const mockMode = this.getMockMode();
    if (!mockMode) {
      return ApiClient.put(`/semester-checklist/mon/${encodeURIComponent(maMon)}`, {
        trangThai,
        anBanCanTim: trangThai === "DangTim" ? (anBanCanTim || null) : null
      });
    }
    if (mockMode === "loi") {
      return this._fetchMockError();
    }
    const found = this._findMonInCatalog(maMon);
    if (!found) {
      const error = new Error("Mã món không có trong danh mục");
      error.code = "DU_LIEU_KHONG_HOP_LE";
      throw error;
    }
    if (!["ChuaCo", "DaCo", "DangTim"].includes(trangThai)) {
      const error = new Error("Trạng thái món không hợp lệ");
      error.code = "DU_LIEU_KHONG_HOP_LE";
      throw error;
    }
    const normalizedEdition = trangThai === "DangTim" && anBanCanTim ? String(anBanCanTim) : null;
    if (normalizedEdition !== null && !(found.mon.danhSachAnBan || []).includes(normalizedEdition)) {
      const error = new Error("Ấn bản không hợp lệ cho món đã chọn");
      error.code = "DU_LIEU_KHONG_HOP_LE";
      throw error;
    }
    if (!this._mockState) {
      await this.layChecklist();
    }
    this._mockSavedItems[maMon] = {
      trangThai,
      anBanCanTim: normalizedEdition
    };
    this._mockState = this._buildMockResponse(this._mockState.daChonHocPhan || []);
    return this._clone(this._mockState);
  },

  async danhDauThongBaoDaDoc(id) {
    const mockMode = this.getMockMode();
    if (!mockMode) {
      return ApiClient.post(`/semester-checklist/thong-bao/${encodeURIComponent(id)}/da-doc`, {});
    }
    if (mockMode === "loi") {
      return this._fetchMockError();
    }
    if (this._mockState && Array.isArray(this._mockState.thongBao)) {
      this._mockState.thongBao = this._mockState.thongBao.map(tb =>
        tb.id === id ? { ...tb, daDoc: true } : tb
      );
    }
    return { ok: true };
  }
};
