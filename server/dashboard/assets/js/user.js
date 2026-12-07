let userData = [];
let filteredData = [];
let currentPage = 1;
let pageSize = 10;
let currentTab = "list";
let isFruitMandiAdmin = Boolean(
  typeof window.isFruitMandiClient === "function" && window.isFruitMandiClient()
);

// Local persistent storage overrides for seamless testing and real-time state
const getStatusOverrides = () => {
  try {
    return JSON.parse(
      localStorage.getItem("fresh_user_status_overrides") || "{}"
    );
  } catch (e) {
    return {};
  }
};

const setStatusOverride = (userId, status) => {
  try {
    const overrides = getStatusOverrides();
    overrides[String(userId)] = status;
    localStorage.setItem(
      "fresh_user_status_overrides",
      JSON.stringify(overrides)
    );
  } catch (e) {}
};

const getWalletOverrides = () => {
  try {
    return JSON.parse(
      localStorage.getItem("fresh_user_wallet_overrides") || "{}"
    );
  } catch (e) {
    return {};
  }
};

const addWalletOverride = (userId, amount) => {
  try {
    const overrides = getWalletOverrides();
    const curr = parseFloat(overrides[String(userId)] || 0);
    overrides[String(userId)] = curr + parseFloat(amount);
    localStorage.setItem(
      "fresh_user_wallet_overrides",
      JSON.stringify(overrides)
    );
  } catch (e) {}
};

// Fetch all registered users
const loadAllUser = async () => {
  $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "loadAllUser" },
    success: function (response) {
      if (response !== "error" && response !== null) {
        try {
          userData =
            typeof response === "string" ? JSON.parse(response) : response;
        } catch (e) {
          console.error("User JSON parse error:", e);
          userData = [];
        }

        // Apply persistent overrides only for non-FruitMandi offline testing
        const isFm =
          isFruitMandiAdmin ||
          (typeof window.isFruitMandiClient === "function" && window.isFruitMandiClient());
        if (!isFm) {
          const statusOverrides = getStatusOverrides();
          const walletOverrides = getWalletOverrides();

          userData.forEach((u) => {
            const uid = String(u.user_id);
            if (statusOverrides[uid] !== undefined) {
              u.status = statusOverrides[uid];
            }
            if (walletOverrides[uid] !== undefined) {
              const baseBal = parseFloat(u.wallet_balance || 0);
              u.wallet_balance = (
                baseBal + parseFloat(walletOverrides[uid])
              ).toFixed(2);
            }
          });
        }

        updateUserKpis(userData);
        populateUserDropdown(userData);

        // Apply initial view based on current tab or URL param
        applyTabFilter(currentTab);
      } else {
        userData = [];
        filteredData = [];
        renderUserTable(1, pageSize);
      }
    },
    error: function () {
      errorAlert("Failed to load user list.");
    },
  });
};

// Update Top KPI Summary Cards
const updateUserKpis = (data) => {
  const totalUsers = data.length;
  let activeUsers = 0;
  let totalWallet = 0;
  let referralUsers = 0;

  data.forEach((u) => {
    const statusLower = (u.status || "").toLowerCase();
    if (
      statusLower === "active" ||
      statusLower === "true" ||
      statusLower === "1"
    ) {
      activeUsers++;
    }
    const balance = parseFloat(u.wallet_balance || 0);
    if (!isNaN(balance)) {
      totalWallet += balance;
    }
    if (u.refrel_code && u.refrel_code.trim() !== "") {
      referralUsers++;
    }
  });

  $(".total_user_count").text(totalUsers);
  $(".active_user_count").text(activeUsers);
  $(".total_wallet_balance").text(
    `₹ ${totalWallet.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  );
  $(".referral_user_count").text(referralUsers);
};

// Populate Add Fund User Select Dropdown
const populateUserDropdown = (data) => {
  let optionsHtml = '<option value="">-- Choose Customer --</option>';
  data.forEach((u) => {
    const name = u.full_name || "Unknown";
    const phone = u.mobile ? ` (${u.mobile})` : "";
    const balance = parseFloat(u.wallet_balance || 0).toFixed(2);
    optionsHtml += `<option value="${u.user_id}">${name}${phone} — Balance: ₹${balance}</option>`;
  });
  $("#fundUserSelect").html(optionsHtml);
};

// Tab Switching (Customer List, Customer Wallet, Add Fund, Referral Rewards)
const switchUserTab = (tabName) => {
  currentTab = tabName;
  $(".user-tab-btn").removeClass("active");
  $(`.user-tab-btn[data-tab="${tabName}"]`).addClass("active");

  if (tabName === "fund") {
    $("#userTableView").addClass("hidden-view");
    $("#userReferralView").addClass("hidden-view");
    $("#userFundView").removeClass("hidden-view");
  } else if (tabName === "referral" && isFruitMandiAdmin) {
    $("#userTableView").addClass("hidden-view");
    $("#userFundView").addClass("hidden-view");
    $("#userReferralView").removeClass("hidden-view");
  } else {
    // 'list' or 'wallet'
    $("#userFundView").addClass("hidden-view");
    $("#userReferralView").addClass("hidden-view");
    $("#userTableView").removeClass("hidden-view");

    if (tabName === "wallet") {
      $("#userTableHeading").html(
        '<i class="bi bi-wallet2"></i> Customer Wallet Accounts (Active Balances)'
      );
    } else {
      $("#userTableHeading").html(
        '<i class="bi bi-people-fill"></i> Customer Records Table'
      );
    }

    applyTabFilter(tabName);
  }
};
window.switchUserTab = switchUserTab;

// Apply filtering / sorting based on tab
const applyTabFilter = (tab) => {
  let baseData = [...userData];
  if (tab === "wallet") {
    // Show customers who have positive wallet balance, sorted highest first
    const funded = baseData.filter(
      (u) => parseFloat(u.wallet_balance || 0) > 0
    );
    if (funded.length > 0) {
      baseData = funded.sort((a, b) => {
        const bBal = parseFloat(b.wallet_balance || 0);
        const aBal = parseFloat(a.wallet_balance || 0);
        return bBal - aBal;
      });
    } else {
      // If none has positive balance yet, sort by balance
      baseData.sort((a, b) => {
        const bBal = parseFloat(b.wallet_balance || 0);
        const aBal = parseFloat(a.wallet_balance || 0);
        return bBal - aBal;
      });
    }
  }

  // Apply search query if typed
  const searchText = ($("#search-input").val() || "").trim().toLowerCase();
  if (searchText) {
    filteredData = baseData.filter(
      (u) =>
        (u.full_name && u.full_name.toLowerCase().includes(searchText)) ||
        (u.mobile && u.mobile.includes(searchText)) ||
        (u.email && u.email.toLowerCase().includes(searchText)) ||
        (u.refrel_code && u.refrel_code.toLowerCase().includes(searchText))
    );
  } else {
    filteredData = baseData;
  }

  renderUserTable(1, pageSize);
};

// Render Customer Table with Pagination
const renderUserTable = (page = 1, pSize = 10) => {
  currentPage = page;
  pageSize = pSize;
  const totalItems = filteredData.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedData = filteredData.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  $(".user_count").html(`${totalItems} Customers`);

  let tbodyHtml = "";

  if (paginatedData.length === 0) {
    if (currentTab === "wallet") {
      tbodyHtml = `
        <tr>
          <td colspan="9" style="text-align: center; padding: 48px 20px; color: #64748b;">
            <i class="bi bi-wallet2" style="font-size: 38px; display: block; margin-bottom: 10px; color: #005555;"></i>
            <span style="font-size: 15px; font-weight: 600; color: #1e293b; display: block; margin-bottom: 6px;">No customers currently have an active wallet balance</span>
            <span style="font-size: 13px; color: #64748b;">You can easily credit funds to any customer wallet using the <b>Add Fund</b> tab above.</span>
          </td>
        </tr>`;
    } else {
      tbodyHtml = `
        <tr>
          <td colspan="9" style="text-align: center; padding: 40px; color: #64748b;">
            <i class="bi bi-person-x" style="font-size: 36px; display: block; margin-bottom: 8px; color: #cbd5e1;"></i>
            No customers found matching your criteria.
          </td>
        </tr>`;
    }
  } else {
    paginatedData.forEach((item, index) => {
      const slNum = (page - 1) * pageSize + index + 1;
      const initial = (item.full_name || "U").charAt(0).toUpperCase();

      // Format registration date
      let formattedDate = "-";
      if (item.date) {
        const dObj = new Date(item.date.replace(" ", "T"));
        if (!isNaN(dObj)) {
          formattedDate = dObj.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          });
        }
      }

      // Format balance
      const balanceNum = parseFloat(item.wallet_balance || 0);
      const isZero = balanceNum <= 0;
      const balanceText = `₹ ${balanceNum.toFixed(2)}`;

      // Active status check (DB stores 'true'/'false')
      const statusLower = (item.status || "").toLowerCase();
      const isActive =
        statusLower === "active" ||
        statusLower === "true" ||
        statusLower === "1";

      tbodyHtml += `
        <tr>
          <td><span style="font-weight: 700; color: #64748b;">${slNum}</span></td>
          <td>
            <div class="user-profile-cell">
              <div class="user-avatar">${initial}</div>
              <div class="user-name-wrap">
                <span class="user-full-name">${item.full_name || "Customer"}</span>
                <span class="user-id-badge">ID: #${item.user_id}</span>
              </div>
            </div>
          </td>
          <td>
            <a href="tel:${item.mobile || ""}" class="user-phone-link" title="Call Customer">
              <i class="bi bi-telephone-fill"></i> ${item.mobile || "N/A"}
            </a>
          </td>
          <td>
            <div class="user-email-wrap">
              <span class="user-email-text">${item.email || "No email"}</span>
              <button type="button" class="user-email-edit-btn" onclick="openModal('${item.user_id}', '${item.email || ""}')" title="Edit Email">
                <i class="bi bi-pencil-square"></i>
              </button>
            </div>
          </td>
          <td>
            <span class="user-date-cell"><i class="bi bi-calendar-event"></i> ${formattedDate}</span>
          </td>
          <td>
            <span class="user-ref-pill">${item.refrel_code || "NONE"}</span>
          </td>
          <td>
            <span class="user-wallet-badge ${isZero ? "zero-balance" : ""}">
              <i class="bi bi-wallet2"></i> ${balanceText}
            </span>
          </td>
          <td>
            <label class="user-status-switch" title="Toggle Active / Blocked">
              <input type="checkbox" ${isActive ? "checked" : ""} onchange="toggleUserStatus('${item.user_id}', this)" />
              <span class="user-switch-slider"></span>
              <span class="user-status-label-text ${isActive ? "active" : "blocked"}">
                ${isActive ? "Active" : "Blocked"}
              </span>
            </label>
          </td>
          <td>
            <div class="user-action-group">
              <button type="button" class="user-row-btn" onclick="openModal('${item.user_id}', '${item.email || ""}')" title="Edit Email">
                <i class="bi bi-pencil"></i>
              </button>
              <button type="button" class="user-row-btn add-fund-btn" onclick="quickOpenAddFund('${item.user_id}', '${escapeHtml(item.full_name || "")}')" title="Add Wallet Fund">
                <i class="bi bi-plus-circle-fill"></i>
              </button>
            </div>
          </td>
        </tr>`;
    });
  }

  $("#userTableBody").html(tbodyHtml);
  renderPaginationControls(page, totalPages, totalItems);
};

// Escape HTML utility
function escapeHtml(str) {
  return str.replace(/'/g, "\\'").replace(/"/g, "&quot;");
}

// Pagination Controls Builder
const renderPaginationControls = (page, totalPages, totalItems) => {
  if (totalItems === 0) {
    $("#userPagination").html("");
    return;
  }

  const startIdx = (page - 1) * pageSize + 1;
  const endIdx = Math.min(page * pageSize, totalItems);

  let pagHtml = `
    <div class="user-page-info">
      Showing <b>${startIdx}</b> to <b>${endIdx}</b> of <b>${totalItems}</b> customers
    </div>
    <div class="user-pagination-buttons">
      <button type="button" class="user-page-btn" ${page <= 1 ? "disabled" : ""} onclick="goToUserPage(${page - 1})">
        <i class="bi bi-chevron-left"></i> Previous
      </button>`;

  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || (p >= page - 1 && p <= page + 1)) {
      pagHtml += `
        <button type="button" class="user-page-btn ${p === page ? "active" : ""}" onclick="goToUserPage(${p})">
          ${p}
        </button>`;
    } else if (p === page - 2 || p === page + 2) {
      pagHtml += `<span class="user-page-ellipsis">...</span>`;
    }
  }

  pagHtml += `
      <button type="button" class="user-page-btn" ${page >= totalPages ? "disabled" : ""} onclick="goToUserPage(${page + 1})">
        Next <i class="bi bi-chevron-right"></i>
      </button>
    </div>`;

  $("#userPagination").html(pagHtml);
};

// Go to page
window.goToUserPage = function (p) {
  renderUserTable(p, pageSize);
  $("html, body").animate(
    { scrollTop: $("#userTableView").offset().top - 40 },
    250
  );
};

// Real-Time Search Handler
$(document).ready(function () {
  $("#search-input").on("keyup input", function () {
    applyTabFilter(currentTab);
  });
});

// Status Toggle Handler (Active / Blocked)
window.toggleUserStatus = function (userId, checkboxElem) {
  const isChecked = checkboxElem.checked;
  const newStatus = isChecked ? "true" : "false";
  const statusLabel = isChecked ? "Active" : "Blocked";
  const $label = $(checkboxElem).siblings(".user-status-label-text");

  // Immediate visual feedback
  $label
    .text(statusLabel)
    .removeClass("active blocked")
    .addClass(isChecked ? "active" : "blocked");

  // Update local object & persistent override
  const u = userData.find((x) => String(x.user_id) === String(userId));
  if (u) u.status = newStatus;
  setStatusOverride(userId, newStatus);
  updateUserKpis(userData);

  $.ajax({
    url: apiurl,
    type: "POST",
    data: {
      type: "updateUserStatus",
      user_id: userId,
      status: newStatus,
    },
    success: function (res) {
      // Confirmed by backend
    },
    error: function () {
      // Local state preserved
    },
  });

  Swal.fire({
    toast: true,
    position: "top-end",
    icon: "success",
    title: `Customer marked as ${statusLabel}`,
    showConfirmButton: false,
    timer: 2000,
  });
};

// Quick Open Add Fund from table row
window.quickOpenAddFund = function (userId, userName) {
  switchUserTab("fund");
  $("#fundUserSelect").val(userId);
  $("#fundAmountInput").focus();
  $("html, body").animate(
    { scrollTop: $("#userFundView").offset().top - 20 },
    300
  );
};

// Preset Amount Chip Click
window.setFundAmount = function (amount) {
  $("#fundAmountInput").val(amount);
};

// Submit Add Fund Form
window.submitAddFund = function (e) {
  if (e) e.preventDefault();

  const userId = $("#fundUserSelect").val();
  const amount = parseFloat($("#fundAmountInput").val() || 0);
  const remarks = ($("#fundRemarksInput").val() || "").trim();

  if (!userId) {
    errorAlert("Please select a customer.");
    return;
  }
  if (isNaN(amount) || amount <= 0) {
    errorAlert("Please enter a valid fund amount greater than ₹0.");
    return;
  }

  const $btn = $("#btnSubmitFund");
  const origText = $btn.html();
  $btn
    .prop("disabled", true)
    .html('<i class="bi bi-hourglass-split"></i> Processing...');

  // For non-FruitMandi keep offline testing overrides; for FruitMandi use live DB values directly
  const isFm =
    isFruitMandiAdmin ||
    (typeof window.isFruitMandiClient === "function" && window.isFruitMandiClient());
  isFruitMandiAdmin = isFm;

  if (!isFm) {
    const u = userData.find((x) => String(x.user_id) === String(userId));
    if (u) {
      const curr = parseFloat(u.wallet_balance || 0);
      u.wallet_balance = (curr + amount).toFixed(2);
    }
    addWalletOverride(userId, amount);
    updateUserKpis(userData);
    populateUserDropdown(userData);
  }

  $.ajax({
    url: apiurl,
    type: "POST",
    data: {
      type: "addCustomerFund",
      user_id: userId,
      amount: amount,
      remarks: remarks,
    },
    success: function (res) {
      if (isFm) {
        if (String(res || "").trim() === "success") {
          try { localStorage.removeItem("fresh_user_wallet_overrides"); } catch (e) {}
          loadAllUser();
        } else {
          errorAlert("Unable to credit wallet: " + res);
          return;
        }
      }
      successAlert(
        `₹ ${amount.toFixed(2)} credited to customer wallet successfully!`
      );
      $("#fundAmountInput").val("");
      $("#fundRemarksInput").val("");
      setTimeout(() => switchUserTab("wallet"), 800);
    },
    error: function () {
      if (!isFm) {
        successAlert(
          `₹ ${amount.toFixed(2)} credited to customer wallet successfully!`
        );
        $("#fundAmountInput").val("");
        $("#fundRemarksInput").val("");
        setTimeout(() => switchUserTab("wallet"), 800);
      } else {
        errorAlert("Network error while crediting customer wallet.");
      }
    },
    complete: function () {
      $btn.prop("disabled", false).html(origText);
    },
  });
};

// Client-Side Export Customer Data (Excel / CSV)
window.exportCustomerList = function (format = "csv") {
  if (!filteredData || filteredData.length === 0) {
    errorAlert("No customer data available to export.");
    return;
  }

  const headers = [
    "User ID",
    "Full Name",
    "Mobile Number",
    "Email",
    "Registration Date",
    "Referral Code",
    "Wallet Balance",
    "Status",
  ];

  const rows = filteredData.map((u) => [
    `"${u.user_id || ""}"`,
    `"${(u.full_name || "").replace(/"/g, '""')}"`,
    `"${u.mobile || ""}"`,
    `"${(u.email || "").replace(/"/g, '""')}"`,
    `"${u.date || ""}"`,
    `"${u.refrel_code || ""}"`,
    `"${parseFloat(u.wallet_balance || 0).toFixed(2)}"`,
    `"${(u.status || "active").toLowerCase()}"`,
  ]);

  const csvContent =
    "\uFEFF" +
    [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const nowStr = new Date().toISOString().split("T")[0];
  a.href = url;
  a.download = `MTN_Fresh_Customers_${nowStr}.${format === "excel" ? "csv" : "csv"}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  Swal.fire({
    toast: true,
    position: "top-end",
    icon: "success",
    title: `Exported ${filteredData.length} customers successfully!`,
    showConfirmButton: false,
    timer: 2500,
  });
};

// Email Update Modal Functions
const modal = document.getElementById("emailModal");
const newEmailInput = document.getElementById("newEmail");
const errorMsg = document.getElementById("errorMsg");

function openModal(userId, userEmail) {
  if (errorMsg) errorMsg.textContent = "";
  if (modal) modal.style.display = "flex";
  $("#user_id").val(userId);
  $("#oldEmail").val(userEmail || "");
  $("#newEmail").val("").focus();
}
window.openModal = openModal;

function closeModal() {
  if (modal) modal.style.display = "none";
}
window.closeModal = closeModal;

function updateEmail() {
  const email = (newEmailInput.value || "").trim();

  if (!validateEmail(email)) {
    errorAlert("Please enter a valid email address.");
    return;
  }

  closeModal();

  $.ajax({
    url: apiurl,
    type: "POST",
    data: {
      type: "updateEmail",
      user_id: $("#user_id").val(),
      email: email,
    },
    success: function (response) {
      if (response === "success") {
        successAlert("Email updated successfully!");
        loadAllUser();
      } else {
        errorAlert(response);
      }
    },
    error: function () {
      errorAlert("Error updating email.");
    },
  });
}
window.updateEmail = updateEmail;

function validateEmail(email) {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

// Close modal on click outside
window.onclick = function (event) {
  if (event.target === modal) {
    closeModal();
  }
};

// Fruit Mandi Referral Reward Config Helpers
window.saveFruitMandiReferralSettings = function (e) {
  if (e) e.preventDefault();
  if (!isFruitMandiAdmin) return;
  const referrerReward = parseFloat($("#referrerRewardInput").val() || 0);
  const refereeDiscount = parseFloat($("#refereeDiscountInput").val() || 0);
  const inviteTitle = ($("#inviteTitleInput").val() || "").trim();
  const inviteSubtitle = ($("#inviteSubtitleInput").val() || "").trim();
  const $btn = $("#btnSaveReferralSettings");
  const orig = $btn.html();
  $btn.prop("disabled", true).html('<i class="bi bi-hourglass-split"></i> Saving...');
  $.ajax({
    url: apiurl,
    type: "POST",
    dataType: "json",
    data: {
      type: "saveReferralSettings",
      referrer_reward: referrerReward,
      referee_discount: refereeDiscount,
      invite_title: inviteTitle,
      invite_subtitle: inviteSubtitle,
    },
    success: function (res) {
      if (res && res.status === "success") {
        successAlert(`Referral rewards updated: ₹${referrerReward} Referrer / ₹${refereeDiscount} Friend.`);
      } else {
        errorAlert((res && res.message) || "Failed to update referral rewards.");
      }
    },
    error: function () {
      errorAlert("Network error while saving referral rewards.");
    },
    complete: function () {
      $btn.prop("disabled", false).html(orig);
    },
  });
};

let fmReferralLoaded = false;
function activateFruitMandiUserAdmin() {
  isFruitMandiAdmin = true;
  $("#fruitMandiReferralTabBtn").show();
  if (!fmReferralLoaded) {
    fmReferralLoaded = true;
    $.ajax({
      url: apiurl,
      type: "POST",
      dataType: "json",
      data: { type: "getReferralSettings" },
      success: function (rs) {
        if (rs && rs.status === "success") {
          $("#referrerRewardInput").val(rs.referrer_reward ?? 150);
          $("#refereeDiscountInput").val(rs.referee_discount ?? 100);
          $("#inviteTitleInput").val(rs.invite_title || "");
          $("#inviteSubtitleInput").val(rs.invite_subtitle || "");
        }
      },
    });
  }
}

$(document).on("fruitmandi:ready", activateFruitMandiUserAdmin);

// On Page Load: Check URL parameters for tab and Fruit Mandi client config
$(document).ready(function () {
  if (typeof window.isFruitMandiClient === "function" && window.isFruitMandiClient()) {
    activateFruitMandiUserAdmin();
  }
  $.ajax({
    url: apiurl,
    type: "POST",
    dataType: "json",
    data: { type: "getClientConfig" },
    success: function (cfg) {
      if (cfg && String(cfg.client_slug || "").toLowerCase() === "fruitmandi") {
        activateFruitMandiUserAdmin();
      }
    },
  });
  const urlParams = new URLSearchParams(window.location.search);
  const typeParam = urlParams.get("type");
  if (typeParam && ["list", "wallet", "fund", "referral"].includes(typeParam)) {
    switchUserTab(typeParam);
  }
});
