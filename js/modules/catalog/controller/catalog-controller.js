/**
 * ==============================================================================
 * SHOPEE EDU-MARKETPLACE - CATALOG & SEARCH LOGIC (js/catalog.js)
 * Chức năng: Tìm kiếm từ khóa, Lọc đa tiêu chí theo Danh mục, Giá, Sắp xếp
 * ==============================================================================
 */

document.addEventListener("DOMContentLoaded", () => {
  Storage.ready.then(() => CatalogController.init());
});

const CatalogController = {
  products: [],
  filteredProducts: [],
  currentPage: 1,
  pageSize: 8,
  currentSort: "popular", // "popular" | "newest" | "bestseller" | "price-asc" | "price-desc"

  init() {
    this.products = ProductService.getAll();
    this.renderCategoryFilters();
    this.renderCourseFilters(); // Người 1 — đổ lựa chọn học phần/món trước khi đọc URL
    this.bindEvents();
    this.parseUrlParams();
  },

  /**
   * Đọc các tham số tìm kiếm hoặc danh mục từ URL (query parameters)
   */
  parseUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const searchParam = params.get("search");
    const catParam = params.get("cat");

    if (searchParam) {
      const searchInput = document.getElementById("header-search-input");
      if (searchInput) searchInput.value = searchParam;
    }

    if (catParam) {
      const checkbox = document.querySelector(`.cat-filter-checkbox[value="${catParam}"]`);
      if (checkbox) checkbox.checked = true;
    }

    // Người 1 — đọc bộ lọc học phần/món từ URL và phản chiếu lên select
    const hocPhanParam = params.get("hocPhan");
    const monParam = params.get("mon");
    const courseSelect = document.getElementById("filter-hocphan");
    const hocPhanHopLe = hocPhanParam && typeof DANH_MUC_HOC_PHAN !== "undefined" &&
      DANH_MUC_HOC_PHAN.some(hp => hp.maHocPhan === hocPhanParam);

    if (courseSelect && hocPhanHopLe) {
      courseSelect.value = hocPhanParam;
      this.renderMonFilter();
      const monSelect = document.getElementById("filter-mon");
      if (monSelect && monParam) monSelect.value = monParam;
    }

    this.applyFilters();
  },

  /**
   * Sinh danh sách checkbox bộ lọc danh mục
   */
  renderCategoryFilters() {
    return CatalogView.renderCategoryFilters(this);
  },

  // Người 1 — render select học phần + select món
  renderCourseFilters() {
    CatalogView.renderCourseFilter(this);
    CatalogView.renderMonFilter(this);
  },

  renderMonFilter() {
    return CatalogView.renderMonFilter(this);
  },

  // Người 1 — cập nhật query param trên URL không tải lại trang (giữ các param khác)
  // Giá trị rỗng → xóa param khỏi URL
  updateUrlParams(updates) {
    const params = new URLSearchParams(window.location.search);
    Object.keys(updates).forEach(key => {
      const value = updates[key];
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });

    const query = params.toString();
    window.history.pushState({}, "", window.location.pathname + (query ? `?${query}` : ""));
  },

  /**
   * Lắng nghe các sự kiện lọc, sắp xếp, phân trang
   */
  bindEvents() {
    // Sự kiện tick chọn danh mục
    document.addEventListener("change", (e) => {
      if (e.target.classList.contains("cat-filter-checkbox")) {
        this.currentPage = 1;
        this.applyFilters();
      }
    });

    // Sự kiện bấm nút áp dụng khoảng giá
    const btnApplyPrice = document.getElementById("btn-apply-price");
    if (btnApplyPrice) {
      btnApplyPrice.addEventListener("click", () => {
        this.currentPage = 1;
        this.applyFilters();
      });
    }

    // Người 1 — Sự kiện chọn học phần / món
    const courseSelect = document.getElementById("filter-hocphan");
    if (courseSelect) {
      courseSelect.addEventListener("change", () => {
        this.renderMonFilter();
        this.updateUrlParams({ hocPhan: courseSelect.value, mon: null });
        this.currentPage = 1;
        this.applyFilters();
      });
    }

    const monSelect = document.getElementById("filter-mon");
    if (monSelect) {
      monSelect.addEventListener("change", () => {
        this.updateUrlParams({ mon: monSelect.value });
        this.currentPage = 1;
        this.applyFilters();
      });
    }

    // Sự kiện xóa tất cả bộ lọc
    const btnResetFilter = document.getElementById("btn-reset-filter");
    if (btnResetFilter) {
      btnResetFilter.addEventListener("click", () => {
        document.querySelectorAll(".cat-filter-checkbox").forEach(cb => cb.checked = false);
        const minPriceInput = document.getElementById("filter-min-price");
        const maxPriceInput = document.getElementById("filter-max-price");
        if (minPriceInput) minPriceInput.value = "";
        if (maxPriceInput) maxPriceInput.value = "";
        
        const searchInput = document.getElementById("header-search-input");
        if (searchInput) searchInput.value = "";

        // Người 1 — xóa bộ lọc học phần/món (URL wipe bên dưới đã bỏ param hocPhan/mon)
        const hocPhanSelect = document.getElementById("filter-hocphan");
        if (hocPhanSelect) hocPhanSelect.value = "";
        this.renderMonFilter();

        // Xóa query param trên url
        window.history.pushState({}, "", window.location.pathname);

        this.currentPage = 1;
        this.applyFilters();
        Toast.info("Đã đặt lại", "Đã xóa toàn bộ bộ lọc tìm kiếm");
      });
    }

    // Sự kiện nút sắp xếp
    document.querySelectorAll(".sort-btn").forEach(btn => {
      btn.addEventListener("click", (e) => {
        document.querySelectorAll(".sort-btn").forEach(b => b.classList.remove("active"));
        const targetBtn = e.currentTarget;
        targetBtn.classList.add("active");
        this.currentSort = targetBtn.dataset.sort;
        
        // Reset dropdown giá về mặc định nếu bấm các nút khác
        const sortSelect = document.getElementById("sort-price-select");
        if (sortSelect) sortSelect.value = "";

        this.applyFilters();
      });
    });

    // Dropdown sắp xếp theo giá
    const sortSelect = document.getElementById("sort-price-select");
    if (sortSelect) {
      sortSelect.addEventListener("change", (e) => {
        if (e.target.value) {
          document.querySelectorAll(".sort-btn").forEach(b => b.classList.remove("active"));
          this.currentSort = e.target.value;
          this.applyFilters();
        }
      });
    }
  },

  /**
   * Áp dụng tất cả các bộ lọc và cập nhật danh sách hiển thị
   */
  applyFilters() {
    let result = [...this.products];

    // 1. Lọc theo từ khóa tìm kiếm (tên, mô tả, thương hiệu)
    const params = new URLSearchParams(window.location.search);
    const searchKeyword = (params.get("search") || "").trim().toLowerCase();
    if (searchKeyword) {
      result = result.filter(p => 
        p.ten.toLowerCase().includes(searchKeyword) ||
        p.moTa.toLowerCase().includes(searchKeyword) ||
        (p.thuongHieu && p.thuongHieu.toLowerCase().includes(searchKeyword))
      );
    }

    // 2. Lọc theo danh mục (nếu có checkbox được tích)
    const checkedCats = Array.from(document.querySelectorAll(".cat-filter-checkbox:checked")).map(cb => cb.value);
    if (checkedCats.length > 0) {
      result = result.filter(p => checkedCats.includes(p.danhMuc));
    }

    // 3. Lọc theo học phần / món (Người 1 — tin không có maHocPhan tự rơi ra khi đang lọc)
    const hocPhanFilter = params.get("hocPhan");
    const monFilter = params.get("mon");
    const hocPhanHopLe = hocPhanFilter && typeof DANH_MUC_HOC_PHAN !== "undefined" &&
      DANH_MUC_HOC_PHAN.some(hp => hp.maHocPhan === hocPhanFilter);

    if (hocPhanHopLe) {
      result = result.filter(p => p.maHocPhan === hocPhanFilter);
      if (monFilter) {
        result = result.filter(p => p.maMon === monFilter);
      }
    }

    // 4. Lọc theo khoảng giá
    const minPriceInput = document.getElementById("filter-min-price");
    const maxPriceInput = document.getElementById("filter-max-price");
    const minVal = minPriceInput && minPriceInput.value ? Number(minPriceInput.value) : 0;
    const maxVal = maxPriceInput && maxPriceInput.value ? Number(maxPriceInput.value) : Infinity;

    if (minVal > 0) {
      result = result.filter(p => p.gia >= minVal);
    }
    if (maxVal < Infinity) {
      result = result.filter(p => p.gia <= maxVal);
    }

    // 5. Sắp xếp kết quả
    if (this.currentSort === "popular") {
      result.sort((a, b) => (b.daBan || 0) - (a.daBan || 0));
    } else if (this.currentSort === "newest") {
      result.sort((a, b) => new Date(b.ngayDang) - new Date(a.ngayDang));
    } else if (this.currentSort === "bestseller") {
      result.sort((a, b) => (b.daBan || 0) - (a.daBan || 0));
    } else if (this.currentSort === "price-asc") {
      result.sort((a, b) => a.gia - b.gia);
    } else if (this.currentSort === "price-desc") {
      result.sort((a, b) => b.gia - a.gia);
    }

    this.filteredProducts = result;
    this.renderProducts();
    this.renderPagination();
  },

  /**
   * Render lưới sản phẩm ra giao diện
   */
  renderProducts() {
    return CatalogView.renderProducts(this);
  },

  /**
   * Render các nút phân trang
   */
  renderPagination() {
    return CatalogView.renderPagination(this);
  }
};

