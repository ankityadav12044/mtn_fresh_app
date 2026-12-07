/**
 * MTech Nova — Promotional Titles & Featured Collections Manager
 * Manages Bestsellers, Top Products, and New Finds collections dynamically.
 */

// Safely inherit global apiurl and imgurl from script.js, with fallback
var promoApiUrl = typeof apiurl !== "undefined" && apiurl ? apiurl : "../api/";
var promoImgUrl = typeof imgurl !== "undefined" && imgurl ? imgurl : "../";

let currentCategory = "best_selling"; // 'best_selling' | 'top_product' | 'new_finds'
let currentPrefix = "btitle"; // 'btitle' | 'title' | 'dtitle'
let currentSlot = 1; // 1 to 6

let allTitlesData = [];
let allProductsData = [];
let allCategoriesData = [];
let allSectionHeadersData = {};
let allSectionHeadersList = [];
let editingSlot = 1;

// Category Section Mapping for Main Section Headings & Subtitles
const CATEGORY_SECTION_MAP = {
  best_selling: {
    key: "best_selling",
    tag: "Bestseller Items Section",
    fallbackTitle: "Bestseller Items",
    fallbackSubtitle: "Most loved essentials & daily customer favorites",
  },
  top_product: {
    key: "top_product",
    tag: "Top Products Collection",
    fallbackTitle: "Top Product Collections",
    fallbackSubtitle:
      "Trending picks, seasonal highlights & everyday favourites",
  },
  new_finds: {
    key: "discover_new_finds",
    tag: "Discover New Finds Section",
    fallbackTitle: "Discover New Finds",
    fallbackSubtitle:
      "Pooja specials, daily essentials & fresh farm collections",
  },
};

// Default titles fallback if not set in database
const DEFAULT_TITLES = {
  top_product: {
    1: "Summer Specials",
    2: "Check This Out",
    3: "Everyday Essentials",
    4: "Ready to Eat",
    5: "Special Deals",
    6: "Trending Picks",
  },
  new_finds: {
    1: "Discover New Finds",
    2: "New Arrivals",
    3: "Fresh Picks",
    4: "Seasonal Finds",
    5: "Chef's Choice",
    6: "Weekly Highlights",
  },
  best_selling: {
    1: "Bestseller Items",
    2: "Top Favorites",
    3: "Most Popular",
    4: "Customer Choice",
    5: "Daily Hits",
    6: "Hot Sellers",
  },
};

$(document).ready(function () {
  initPromotionalTitle();
});

function getTargetApiUrl() {
  return typeof apiurl !== "undefined" && apiurl ? apiurl : promoApiUrl;
}

function getProductImageUrl(path) {
  if (!path) return "https://placehold.co/80x80?text=No+Image";
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("data:")
  ) {
    return path;
  }
  const base =
    typeof imgurl !== "undefined" && imgurl
      ? imgurl
      : typeof promoImgUrl !== "undefined"
        ? promoImgUrl
        : "../";
  const cleanBase = base.endsWith("/") ? base : base + "/";
  const cleanPath = path.startsWith("/") ? path.substring(1) : path;
  return cleanBase + cleanPath;
}

function initPromotionalTitle() {
  // 1. Immediately render initial slot cards and section card so UI is never blank
  updateMainSectionInfoCard();
  renderSlotCards();
  renderAssignedTable();

  Swal.fire({
    title: "Loading Collections...",
    text: "Fetching titles and product catalog",
    allowOutsideClick: false,
    didOpen: () => {
      Swal.showLoading();
    },
  });

  const targetApi = getTargetApiUrl();

  const reqTitles = $.ajax({
    url: targetApi,
    type: "POST",
    data: { type: "loadTitle" },
    dataType: "text",
  }).catch((err) => {
    console.warn("loadTitle failed:", err);
    return "[]";
  });

  const reqProducts = $.ajax({
    url: targetApi,
    type: "POST",
    data: { type: "loadProduct" },
    dataType: "text",
  }).catch((err) => {
    console.warn("loadProduct failed:", err);
    return "[]";
  });

  const reqCategories = $.ajax({
    url: targetApi,
    type: "POST",
    data: { type: "loadCategory" },
    dataType: "text",
  }).catch((err) => {
    console.warn("loadCategory failed:", err);
    return "[]";
  });

  const reqSections = $.ajax({
    url: targetApi,
    type: "POST",
    data: { type: "get_section_headers" },
    dataType: "text",
  }).catch((err) => {
    console.warn("get_section_headers failed:", err);
    return "{}";
  });

  Promise.all([reqTitles, reqProducts, reqCategories, reqSections])
    .then(([resTitles, resProducts, resCategories, resSections]) => {
      Swal.close();

      // 1. Parse Titles
      try {
        const parsedTitles =
          typeof resTitles === "string" ? JSON.parse(resTitles) : resTitles;
        allTitlesData = Array.isArray(parsedTitles) ? parsedTitles : [];
      } catch (e) {
        allTitlesData = [];
      }

      // 2. Parse Products
      try {
        const parsedProducts =
          typeof resProducts === "string"
            ? JSON.parse(resProducts)
            : resProducts;
        allProductsData = Array.isArray(parsedProducts) ? parsedProducts : [];
      } catch (e) {
        allProductsData = [];
      }

      // 3. Parse Categories
      try {
        const parsedCats =
          typeof resCategories === "string"
            ? JSON.parse(resCategories)
            : resCategories;
        allCategoriesData = Array.isArray(parsedCats) ? parsedCats : [];
        populateModalCategoryFilter();
      } catch (e) {
        allCategoriesData = [];
      }

      // 4. Parse Section Headers
      try {
        const parsedSec =
          typeof resSections === "string"
            ? JSON.parse(resSections)
            : resSections;
        if (parsedSec && parsedSec.status === "success" && parsedSec.data) {
          allSectionHeadersData = parsedSec.data;
          allSectionHeadersList = Array.isArray(parsedSec.list)
            ? parsedSec.list
            : [];
        }
      } catch (e) {
        allSectionHeadersData = {};
        allSectionHeadersList = [];
      }

      updateMainSectionInfoCard();
      renderSlotCards();
      renderAssignedTable();
    })
    .catch((err) => {
      Swal.close();
      console.error("Initialization error:", err);
      updateMainSectionInfoCard();
      renderSlotCards();
      renderAssignedTable();
    });
}

// Switch between the 3 main categories: Bestseller, Top Products, New Finds
function switchPromoCategory(cat, prefix, btn) {
  currentCategory = cat;
  currentPrefix = prefix;
  currentSlot = 1;

  $(".promo-tab-pill").removeClass("active");
  if (btn) {
    $(btn).addClass("active");
  }

  $("#assigned-search-input").val("");
  updateMainSectionInfoCard();
  renderSlotCards();
  renderAssignedTable();
}

// Select a Slot (Slot 1 to 6)
function selectSlot(slotNum) {
  currentSlot = parseInt(slotNum);
  $(".promo-slot-card").removeClass("active");
  $(`#promo-slot-card-${slotNum}`).addClass("active");

  $("#assigned-search-input").val("");
  renderAssignedTable();
}

// Get the display name of a title slot
function getSlotTitleName(cat, slotNum) {
  const row = allTitlesData.find((item) => item.title_type === cat);
  if (row && row["title" + slotNum] && row["title" + slotNum].trim() !== "") {
    return row["title" + slotNum].trim();
  }
  if (DEFAULT_TITLES[cat] && DEFAULT_TITLES[cat][slotNum]) {
    return DEFAULT_TITLES[cat][slotNum];
  }
  return `Title ${slotNum}`;
}

// Render the 6 slot cards for the active category
function renderSlotCards() {
  const container = $("#promo-slots-container");
  if (!container.length) return;
  container.empty();

  for (let i = 1; i <= 6; i++) {
    const titleName = getSlotTitleName(currentCategory, i);
    const fieldKey = currentPrefix + i;

    // Count products assigned to this slot
    const assignedCount = allProductsData.filter((p) => {
      const val = p[fieldKey];
      return val === "true" || val === true || val === 1 || val === "1";
    }).length;

    const isActive = i === currentSlot;
    const cardHtml = `
      <div
        class="promo-slot-card ${isActive ? "active" : ""}"
        id="promo-slot-card-${i}"
        onclick="selectSlot(${i})"
      >
        <div class="promo-slot-num">
          <span>Slot ${i}</span>
          <span class="promo-slot-active-tag">Active</span>
        </div>
        <div class="promo-slot-title" title="${escapeHtml(titleName)}">
          ${escapeHtml(titleName)}
        </div>
        <div class="promo-slot-footer">
          <span class="promo-slot-badge">
            <i class="bi bi-box-seam"></i> ${assignedCount} Item${assignedCount === 1 ? "" : "s"}
          </span>
          <button
            type="button"
            class="promo-btn-edit-title"
            onclick="openEditTitleModal(${i}, event)"
            title="Edit Title Name"
          >
            <i class="bi bi-pencil"></i> Edit
          </button>
        </div>
      </div>
    `;
    container.append(cardHtml);
  }
}

// Render the Assigned Products Table for currentSlot
function renderAssignedTable() {
  const fieldKey = currentPrefix + currentSlot;
  const currentTitleName = getSlotTitleName(currentCategory, currentSlot);

  $("#active-collection-title").text(currentTitleName);
  $("#modal-target-title-name").text(currentTitleName);

  // Filter products assigned to this slot
  const assignedList = allProductsData.filter((p) => {
    const val = p[fieldKey];
    return val === "true" || val === true || val === 1 || val === "1";
  });

  $("#active-collection-count-pill").text(
    `${assignedList.length} Product${assignedList.length === 1 ? "" : "s"}`,
  );

  const searchKeyword = ($("#assigned-search-input").val() || "")
    .trim()
    .toLowerCase();
  const visibleList = searchKeyword
    ? assignedList.filter(
        (p) =>
          (p.name || "").toLowerCase().includes(searchKeyword) ||
          (p.under_category || "").toLowerCase().includes(searchKeyword),
      )
    : assignedList;

  const tbody = $("#assigned-products-tbody");
  tbody.empty();

  if (assignedList.length === 0) {
    $("#promo-empty-box").show();
    $("#assigned-table-container").hide();
    return;
  }

  $("#promo-empty-box").hide();
  $("#assigned-table-container").show();

  if (visibleList.length === 0) {
    tbody.append(`
      <tr>
        <td colspan="8" style="text-align: center; padding: 24px; color: #94a3b8;">
          <i class="bi bi-search" style="font-size: 20px;"></i>
          <p style="margin: 6px 0 0 0;">No products match "<b>${escapeHtml(searchKeyword)}</b>"</p>
        </td>
      </tr>
    `);
    return;
  }

  visibleList.forEach((item, index) => {
    const isChecked =
      item[fieldKey] === "true" ||
      item[fieldKey] === true ||
      item[fieldKey] === 1 ||
      item[fieldKey] === "1";
    const imageSrc = getProductImageUrl(item.image_path);

    const trHtml = `
      <tr>
        <td style="font-weight: 600; color: #64748b;">${index + 1}</td>
        <td>
          <img
            src="${imageSrc}"
            alt="${escapeHtml(item.name)}"
            style="width: 44px; height: 44px; border-radius: 8px; object-fit: cover; border: 1px solid #e2e8f0;"
            onerror="this.onerror=null;this.src='https://placehold.co/80x80?text=No+Image';"
          />
        </td>
        <td style="font-weight: 600; color: #1e293b;">
          ${escapeHtml(item.name || "Untitled")}
        </td>
        <td style="color: #64748b;">
          ${getCategoryNameById(item.under_category)}
        </td>
        <td>
          <b>₹${item.selling_price || item.mrp || 0}</b>
          ${item.mrp && item.mrp > item.selling_price ? `<span style="font-size: 11px; color: #94a3b8; text-decoration: line-through; margin-left: 4px;">₹${item.mrp}</span>` : ""}
        </td>
        <td>
          <span style="font-size: 12px; font-weight: 600; color: ${item.stock > 0 ? "#047857" : "#ef4444"};">
            ${item.stock > 0 ? `${item.stock} in stock` : "Out of stock"}
          </span>
        </td>
        <td>
          <label class="switch">
            <input
              type="checkbox"
              ${isChecked ? "checked" : ""}
              onchange="toggleProductAssignment('${item.p_id}', this)"
            />
            <span class="slider"></span>
          </label>
        </td>
        <td>
          <button
            type="button"
            class="delete flex"
            onclick="removeProductFromSlot('${item.p_id}')"
            title="Remove from collection"
            style="width: 32px; height: 32px;"
          >
            <i class="bi bi-trash3"></i>
          </button>
        </td>
      </tr>
    `;
    tbody.append(trHtml);
  });
}

// Live search within assigned products table
function filterAssignedTable() {
  renderAssignedTable();
}

// Toggle product in collection directly via switch
function toggleProductAssignment(productId, checkbox) {
  const isChecked = checkbox.checked;
  const statusText = isChecked ? "true" : "false";
  const fieldKey = currentPrefix + currentSlot;
  const targetApi = getTargetApiUrl();

  $.ajax({
    url: targetApi,
    type: "POST",
    data: {
      type: "updateProductTitle",
      typeStatus: fieldKey,
      statusText: statusText,
      id: productId,
    },
    success: function (res) {
      if (res && res.trim() === "success") {
        // Update local state
        const targetProduct = allProductsData.find(
          (p) => String(p.p_id) === String(productId),
        );
        if (targetProduct) {
          targetProduct[fieldKey] = statusText;
        }

        renderSlotCards();
        renderAssignedTable();

        const Toast = Swal.mixin({
          toast: true,
          position: "top-end",
          showConfirmButton: false,
          timer: 1600,
          timerProgressBar: true,
        });
        Toast.fire({
          icon: isChecked ? "success" : "info",
          title: isChecked
            ? "Added to collection"
            : "Deactivated from collection",
        });
      } else {
        checkbox.checked = !isChecked; // Revert checkbox
        Swal.fire({
          icon: "error",
          title: "Update Failed",
          text: "Could not update product status.",
        });
      }
    },
    error: function () {
      checkbox.checked = !isChecked;
      Swal.fire({
        icon: "error",
        title: "Network Error",
        text: "Server error occurred.",
      });
    },
  });
}

// Remove product from collection with confirmation
function removeProductFromSlot(productId) {
  const currentTitleName = getSlotTitleName(currentCategory, currentSlot);

  Swal.fire({
    title: "Remove from Collection?",
    text: `Are you sure you want to remove this product from "${currentTitleName}"?`,
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#ef4444",
    cancelButtonColor: "#64748b",
    confirmButtonText: "Yes, Remove",
    cancelButtonText: "Cancel",
  }).then((result) => {
    if (result.isConfirmed) {
      const fieldKey = currentPrefix + currentSlot;
      const targetApi = getTargetApiUrl();

      $.ajax({
        url: targetApi,
        type: "POST",
        data: {
          type: "updateProductTitle",
          typeStatus: fieldKey,
          statusText: "false",
          id: productId,
        },
        success: function (res) {
          if (res && res.trim() === "success") {
            const targetProduct = allProductsData.find(
              (p) => String(p.p_id) === String(productId),
            );
            if (targetProduct) {
              targetProduct[fieldKey] = "false";
            }

            renderSlotCards();
            renderAssignedTable();

            Swal.fire({
              icon: "success",
              title: "Removed",
              text: "Product removed from collection.",
              timer: 1400,
              showConfirmButton: false,
            });
          } else {
            Swal.fire({
              icon: "error",
              title: "Error",
              text: "Could not remove product.",
            });
          }
        },
      });
    }
  });
}

// ========================================================
// Edit Slot Title Modal Logic
// ========================================================
function openEditTitleModal(slotNum, e) {
  const evt = e || window.event;
  if (evt && evt.stopPropagation) {
    evt.stopPropagation();
  }
  editingSlot = parseInt(slotNum);

  $("#edit-slot-indicator").text(`Slot ${editingSlot}`);
  const currentTitleName = getSlotTitleName(currentCategory, editingSlot);
  $("#edit-title-name-input").val(currentTitleName);
  $("#edit-title-subtitle-input").val("");

  $("#edit-title-modal").fadeIn(150);
  setTimeout(() => {
    $("#edit-title-name-input").focus().select();
  }, 100);
}

function closeEditTitleModal() {
  $("#edit-title-modal").fadeOut(150);
}

function saveSlotTitle() {
  const newName = $("#edit-title-name-input").val().trim();
  const newSubtitle = $("#edit-title-subtitle-input").val().trim();

  if (!newName) {
    Swal.fire({
      icon: "warning",
      title: "Title Required",
      text: "Please enter a valid title name for this collection.",
    });
    return;
  }

  Swal.showLoading();
  const targetApi = getTargetApiUrl();

  $.ajax({
    url: targetApi,
    type: "POST",
    data: {
      type: "saveTitle",
      headline: currentCategory,
      title: "title" + editingSlot,
      header_title: newName,
      header_subtitle: newSubtitle || null,
    },
    success: function (res) {
      Swal.close();
      let row = allTitlesData.find(
        (item) => item.title_type === currentCategory,
      );
      if (row) {
        row["title" + editingSlot] = newName;
      } else {
        const newObj = { title_type: currentCategory };
        newObj["title" + editingSlot] = newName;
        allTitlesData.push(newObj);
      }

      closeEditTitleModal();
      renderSlotCards();
      renderAssignedTable();

      Swal.fire({
        icon: "success",
        title: "Title Saved!",
        text: `Slot ${editingSlot} title updated to "${newName}".`,
        timer: 1600,
        showConfirmButton: false,
      });
    },
    error: function () {
      Swal.close();
      Swal.fire({
        icon: "error",
        title: "Save Failed",
        text: "Could not update slot title. Server error.",
      });
    },
  });
}

// ========================================================
// Quick Assign Products Modal Logic
// ========================================================
function populateModalCategoryFilter() {
  const select = $("#modal-category-filter");
  select.empty().append('<option value="">All Categories</option>');
  allCategoriesData.forEach((c) => {
    select.append(`<option value="${c.id}">${escapeHtml(c.name)}</option>`);
  });
}

function openAssignModal() {
  const currentTitleName = getSlotTitleName(currentCategory, currentSlot);
  $("#modal-target-title-name").text(currentTitleName);
  $("#modal-search-input").val("");
  $("#modal-category-filter").val("");
  $("#modal-only-unassigned").prop("checked", false);

  renderModalProductsList();
  $("#assign-products-modal").fadeIn(150);
}

function closeAssignModal() {
  $("#assign-products-modal").fadeOut(150);
}

function renderModalProductsList() {
  const tbody = $("#modal-products-tbody");
  tbody.empty();

  const fieldKey = currentPrefix + currentSlot;
  const searchVal = ($("#modal-search-input").val() || "").trim().toLowerCase();
  const selectedCat = $("#modal-category-filter").val();
  const onlyUnassigned = $("#modal-only-unassigned").is(":checked");

  const filtered = allProductsData.filter((item) => {
    if (
      searchVal &&
      !(item.name || "").toLowerCase().includes(searchVal) &&
      !(item.sku_number || "").toLowerCase().includes(searchVal)
    ) {
      return false;
    }
    if (selectedCat && String(item.under_category) !== String(selectedCat)) {
      return false;
    }
    const isAssigned =
      item[fieldKey] === "true" ||
      item[fieldKey] === true ||
      item[fieldKey] === 1 ||
      item[fieldKey] === "1";
    if (onlyUnassigned && isAssigned) {
      return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    tbody.append(`
      <tr>
        <td colspan="6" style="text-align: center; padding: 24px; color: #94a3b8;">
          No products found matching the criteria.
        </td>
      </tr>
    `);
    updateModalSelectedCounter();
    return;
  }

  filtered.forEach((p) => {
    const isAssigned =
      p[fieldKey] === "true" ||
      p[fieldKey] === true ||
      p[fieldKey] === 1 ||
      p[fieldKey] === "1";
    const imageSrc = getProductImageUrl(p.image_path);

    const tr = `
      <tr>
        <td style="text-align: center;">
          <input
            type="checkbox"
            class="modal-item-checkbox"
            data-pid="${p.p_id}"
            data-initial="${isAssigned ? "1" : "0"}"
            ${isAssigned ? "checked" : ""}
            onchange="updateModalSelectedCounter()"
            style="width: 17px; height: 17px; cursor: pointer; accent-color: var(--prod-brand);"
          />
        </td>
        <td>
          <div style="display: flex; align-items: center; gap: 10px;">
            <img
              src="${imageSrc}"
              alt=""
              style="width: 36px; height: 36px; border-radius: 6px; object-fit: cover; border: 1px solid #cbd5e1;"
              onerror="this.onerror=null;this.src='https://placehold.co/60x60?text=No+Image';"
            />
            <span style="font-weight: 600; color: #0f172a;">${escapeHtml(p.name || "Untitled")}</span>
          </div>
        </td>
        <td style="color: #64748b;">${getCategoryNameById(p.under_category)}</td>
        <td><b>₹${p.selling_price || p.mrp || 0}</b></td>
        <td>
          <span style="font-size: 12px; color: ${p.stock > 0 ? "#047857" : "#ef4444"}; font-weight: 600;">
            ${p.stock > 0 ? `${p.stock} pcs` : "0 stock"}
          </span>
        </td>
        <td>
          <span class="prod-pv-chip" style="font-size: 11px; ${isAssigned ? "background: #f0fdfa; color: #0f766e; border: 1px solid #99f6e4;" : ""}">
            ${isAssigned ? "Assigned" : "Available"}
          </span>
        </td>
      </tr>
    `;
    tbody.append(tr);
  });

  updateModalSelectedCounter();
}

function filterModalProducts() {
  renderModalProductsList();
}

function toggleSelectAllModal(masterCheckbox) {
  const isChecked = $(masterCheckbox).is(":checked");
  $(".modal-item-checkbox").prop("checked", isChecked);
  updateModalSelectedCounter();
}

function updateModalSelectedCounter() {
  const totalChecked = $(".modal-item-checkbox:checked").length;
  $("#modal-selected-count").text(
    `${totalChecked} product${totalChecked === 1 ? "" : "s"} selected for this collection`,
  );
}

// Bulk apply assignments from modal
function saveModalAssignments() {
  const fieldKey = currentPrefix + currentSlot;
  const changes = [];

  $(".modal-item-checkbox").each(function () {
    const pid = $(this).data("pid");
    const initial =
      $(this).data("initial") === 1 || $(this).data("initial") === "1";
    const current = $(this).is(":checked");

    if (initial !== current) {
      changes.push({
        id: pid,
        statusText: current ? "true" : "false",
      });
    }
  });

  if (changes.length === 0) {
    closeAssignModal();
    return;
  }

  Swal.fire({
    title: "Applying Assignments...",
    text: `Updating ${changes.length} product(s)...`,
    allowOutsideClick: false,
    didOpen: () => {
      Swal.showLoading();
    },
  });

  const targetApi = getTargetApiUrl();

  const promises = changes.map((ch) => {
    return $.ajax({
      url: targetApi,
      type: "POST",
      data: {
        type: "updateProductTitle",
        typeStatus: fieldKey,
        statusText: ch.statusText,
        id: ch.id,
      },
    });
  });

  $.when
    .apply($, promises)
    .then(() => {
      Swal.close();
      // Update local state
      changes.forEach((ch) => {
        const p = allProductsData.find(
          (item) => String(item.p_id) === String(ch.id),
        );
        if (p) {
          p[fieldKey] = ch.statusText;
        }
      });

      closeAssignModal();
      renderSlotCards();
      renderAssignedTable();

      Swal.fire({
        icon: "success",
        title: "Assignments Updated!",
        text: `Successfully updated ${changes.length} product(s) in this collection.`,
        timer: 1600,
        showConfirmButton: false,
      });
    })
    .fail(() => {
      Swal.close();
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "Some changes could not be applied.",
      });
    });
}

// Utility: Helper to get Category Name by ID
function getCategoryNameById(catId) {
  if (!catId) return "--";
  const cat = allCategoriesData.find((c) => String(c.id) === String(catId));
  return cat ? escapeHtml(cat.name) : `Cat #${catId}`;
}

// Utility: HTML Sanitizer
function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Expose all interactive functions to global window scope so HTML onclick handlers always find them
window.initPromotionalTitle = initPromotionalTitle;
window.switchPromoCategory = switchPromoCategory;
window.selectSlot = selectSlot;
window.openEditTitleModal = openEditTitleModal;
window.closeEditTitleModal = closeEditTitleModal;
window.saveSlotTitle = saveSlotTitle;
window.openAssignModal = openAssignModal;
window.closeAssignModal = closeAssignModal;
window.filterAssignedTable = filterAssignedTable;
window.filterModalProducts = filterModalProducts;
window.toggleSelectAllModal = toggleSelectAllModal;
window.updateModalSelectedCounter = updateModalSelectedCounter;
window.saveModalAssignments = saveModalAssignments;
window.toggleProductAssignment = toggleProductAssignment;
window.removeProductFromSlot = removeProductFromSlot;
window.openEditMainSectionModal = openEditMainSectionModal;
window.closeEditMainSectionModal = closeEditMainSectionModal;
window.updateMainSectionPreview = updateMainSectionPreview;
window.clearMainSectionSubtitle = clearMainSectionSubtitle;
window.restoreMainSectionSubtitle = restoreMainSectionSubtitle;
window.saveMainSectionHeader = saveMainSectionHeader;
window.openAllSectionsModal = openAllSectionsModal;
window.closeAllSectionsModal = closeAllSectionsModal;
window.updateMainSectionInfoCard = updateMainSectionInfoCard;

// ========================================================
// Section Heading & Subtitle Management Functions
// ========================================================

function getActiveSectionHeaderInfo() {
  const meta =
    CATEGORY_SECTION_MAP[currentCategory] || CATEGORY_SECTION_MAP.best_selling;
  const data = allSectionHeadersData[meta.key];
  return {
    key: meta.key,
    tag: meta.tag,
    title:
      data && data.title && data.title.trim() !== ""
        ? data.title.trim()
        : meta.fallbackTitle,
    subtitle:
      data && typeof data.subtitle === "string"
        ? data.subtitle
        : meta.fallbackSubtitle,
  };
}

function updateMainSectionInfoCard() {
  const info = getActiveSectionHeaderInfo();
  $("#promo-sec-tag-text").text(info.tag);
  $("#promo-sec-heading-text").text(info.title);

  const subEl = $("#promo-sec-subtitle-text");
  if (info.subtitle && info.subtitle.trim() !== "") {
    subEl
      .text(info.subtitle)
      .css("color", "#475569")
      .css("font-style", "normal");
  } else {
    subEl
      .text("(No subtitle set — hidden on store)")
      .css("color", "#94a3b8")
      .css("font-style", "italic");
  }
}

function openEditMainSectionModal(targetKey) {
  const key =
    targetKey || CATEGORY_SECTION_MAP[currentCategory]?.key || "best_selling";
  const data = allSectionHeadersData[key];
  const meta = Object.values(CATEGORY_SECTION_MAP).find(
    (m) => m.key === key,
  ) || {
    key: key,
    tag: (data?.section_name || key) + " Section",
    fallbackTitle: data?.title || key,
    fallbackSubtitle: data?.subtitle || "",
  };

  const titleVal = data && data.title ? data.title : meta.fallbackTitle;
  const subtitleVal =
    data && typeof data.subtitle === "string"
      ? data.subtitle
      : meta.fallbackSubtitle;

  $("#edit-main-sec-key").val(key);
  $("#edit-main-sec-name-badge").text(meta.tag || data?.section_name || key);
  $("#edit-main-sec-title-input").val(titleVal);
  $("#edit-main-sec-subtitle-input").val(subtitleVal);

  updateMainSectionPreview();

  $("#edit-main-section-modal").css("display", "flex").hide().fadeIn(200);
  $("body").css("overflow", "hidden");
  setTimeout(() => $("#edit-main-sec-title-input").focus(), 100);
}

function closeEditMainSectionModal() {
  $("#edit-main-section-modal").fadeOut(150);
  if (
    !$("#all-sections-modal").is(":visible") &&
    !$("#assign-products-modal").is(":visible")
  ) {
    $("body").css("overflow", "auto");
  }
}

function updateMainSectionPreview() {
  const title = ($("#edit-main-sec-title-input").val() || "").trim();
  const subtitle = ($("#edit-main-sec-subtitle-input").val() || "").trim();

  $("#preview-heading-text").text(title || "Section Heading Preview");
  const prevSub = $("#preview-subtitle-text");
  if (subtitle) {
    prevSub
      .text(subtitle)
      .css("color", "#475569")
      .css("font-style", "normal")
      .show();
  } else {
    prevSub
      .text("(Subtitle is hidden on store)")
      .css("color", "#94a3b8")
      .css("font-style", "italic")
      .show();
  }
}

function clearMainSectionSubtitle() {
  $("#edit-main-sec-subtitle-input").val("");
  updateMainSectionPreview();
}

function restoreMainSectionSubtitle() {
  const key = $("#edit-main-sec-key").val();
  const meta = Object.values(CATEGORY_SECTION_MAP).find((m) => m.key === key);
  if (meta && meta.fallbackSubtitle) {
    $("#edit-main-sec-subtitle-input").val(meta.fallbackSubtitle);
  } else {
    const data = allSectionHeadersData[key];
    if (data?.subtitle) {
      $("#edit-main-sec-subtitle-input").val(data.subtitle);
    }
  }
  updateMainSectionPreview();
}

function saveMainSectionHeader() {
  const key = $("#edit-main-sec-key").val();
  const title = ($("#edit-main-sec-title-input").val() || "").trim();
  const subtitle = ($("#edit-main-sec-subtitle-input").val() || "").trim();

  if (!title) {
    Swal.fire({
      icon: "warning",
      title: "Title Required",
      text: "Please enter a title for this section",
    });
    return;
  }

  const btn = $("#btn-save-main-section-header");
  btn
    .prop("disabled", true)
    .html('<i class="bi bi-hourglass-split"></i> Saving...');

  const targetApi = getTargetApiUrl();
  $.ajax({
    url: targetApi,
    type: "POST",
    data: {
      type: "update_section_header",
      section_key: key,
      title: title,
      subtitle: subtitle,
    },
    dataType: "text",
    success: function (res) {
      btn
        .prop("disabled", false)
        .html('<i class="bi bi-check2"></i> Save Section Heading');

      // Update local cache
      if (!allSectionHeadersData[key]) {
        allSectionHeadersData[key] = {
          section_key: key,
          section_name: key,
          title: title,
          subtitle: subtitle,
        };
      } else {
        allSectionHeadersData[key].title = title;
        allSectionHeadersData[key].subtitle = subtitle;
      }

      // Also update in allSectionHeadersList
      const listIdx = allSectionHeadersList.findIndex(
        (item) => item.section_key === key,
      );
      if (listIdx !== -1) {
        allSectionHeadersList[listIdx].title = title;
        allSectionHeadersList[listIdx].subtitle = subtitle;
      }

      closeEditMainSectionModal();
      updateMainSectionInfoCard();
      renderAllSectionsList();

      Swal.fire({
        icon: "success",
        title: "Section Heading Saved",
        text: `"${title}" is now live on store home screen`,
        timer: 1800,
        showConfirmButton: false,
      });
    },
    error: function (xhr, status, error) {
      btn
        .prop("disabled", false)
        .html('<i class="bi bi-check2"></i> Save Section Heading');
      Swal.fire({
        icon: "error",
        title: "Error Saving",
        text: "Could not save section header: " + error,
      });
    },
  });
}

function openAllSectionsModal() {
  renderAllSectionsList();
  $("#all-sections-modal").css("display", "flex").hide().fadeIn(200);
  $("body").css("overflow", "hidden");
}

function closeAllSectionsModal() {
  $("#all-sections-modal").fadeOut(150);
  $("body").css("overflow", "auto");
}

function renderAllSectionsList() {
  const container = $("#all-sections-list-container");
  if (!container.length) return;
  container.empty();

  // Master Store Home Sections (NO slots duplication - 100% clean & clear!)
  const masterSections = [
    {
      key: "best_selling",
      name: "Bestseller Items Banner",
      fallbackTitle: "Bestseller Items",
      fallbackSubtitle: "Most loved essentials & daily customer favorites",
    },
    {
      key: "timer",
      name: "Deal of the Day (Timer)",
      fallbackTitle: "Deal of the Day",
      fallbackSubtitle: "Limited time flash deals & exclusive discounts",
    },
    {
      key: "recently_viewed",
      name: "Recently Viewed Shelf",
      fallbackTitle: "Recently Viewed",
      fallbackSubtitle: "Pick up right where you left off",
    },
    {
      key: "top_product",
      name: "Top Product Collections Banner",
      fallbackTitle: "Top Product Collections",
      fallbackSubtitle:
        "Trending picks, seasonal highlights & everyday favourites",
    },
    {
      key: "discover_new_finds",
      name: "Discover New Finds Banner",
      fallbackTitle: "Discover New Finds",
      fallbackSubtitle:
        "Pooja specials, daily essentials & fresh farm collections",
    },
    {
      key: "best_discount",
      name: "Super Deals & Best Discounts",
      fallbackTitle: "Best Discount Deals",
      fallbackSubtitle: "Handpicked deals across top categories",
    },
  ];

  masterSections.forEach((item) => {
    const key = item.key;
    const data = allSectionHeadersData[key];
    const name = item.name;
    const title =
      data && data.title && data.title.trim() !== ""
        ? data.title.trim()
        : item.fallbackTitle;
    const subtitle =
      data && typeof data.subtitle === "string"
        ? data.subtitle
        : item.fallbackSubtitle;

    const html = `
      <div class="all-sections-item-card" data-key="${escapeHtml(key)}">
        <div class="all-sections-item-left">
          <div class="all-sections-item-tag">${escapeHtml(name)}</div>
          <div class="all-sections-item-title">${escapeHtml(title)}</div>
          <p class="all-sections-item-subtitle">
            ${
              subtitle
                ? escapeHtml(subtitle)
                : '<span style="font-style: italic; color: #94a3b8;">No subtitle (hidden on store)</span>'
            }
          </p>
        </div>
        <button
          type="button"
          class="all-sections-item-btn-edit"
          onclick="openEditMainSectionModal('${escapeHtml(key)}')"
        >
          <i class="bi bi-pencil-square"></i> Edit Heading
        </button>
      </div>
    `;
    container.append(html);
  });
}

// Close modal when clicking on overlay backdrop
$(document).on("click", "#edit-main-section-modal", function (e) {
  if (e.target === this) {
    closeEditMainSectionModal();
  }
});

$(document).on("click", "#all-sections-modal", function (e) {
  if (e.target === this) {
    closeAllSectionsModal();
  }
});
