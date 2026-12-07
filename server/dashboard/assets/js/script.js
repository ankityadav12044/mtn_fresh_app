const getHostOrigin = () => {
  if (
    window.location.protocol === "file:" ||
    !window.location.origin ||
    window.location.origin === "null"
  ) {
    return "http://localhost";
  }
  return window.location.origin;
};

const getDashboardBasePath = () => {
  const origin = getHostOrigin();
  const pathname = window.location.pathname;
  if (pathname.includes("/DBI-project/MTN_Fresh/dashboard/")) {
    return origin + "/DBI-project/MTN_Fresh/dashboard/";
  }
  const idx = pathname.indexOf("/dashboard");
  if (idx !== -1) {
    return origin + pathname.substring(0, idx + 11);
  }
  return origin + "/dashboard/";
};

const _basePath = getDashboardBasePath();

// Smart API Backend Resolution:
// When running locally (localhost / 127.0.0.1 / file:), default to Dev Cloud Server APIs
// so frontend developers can work on the Dashboard UI without running local MySQL/PHP.
let apiurl = _basePath + "api/";
let imgurl = _basePath;

if (
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1" ||
  window.location.protocol === "file:"
) {
  const inXampp = window.location.pathname.includes("/DBI-project/");
  const useLocal =
    localStorage.getItem("fresh_use_local_backend") === "true" || inXampp;
  if (!useLocal) {
    apiurl = "https://dev.fresh.mtechnova.in/dashboard/api/";
    imgurl = "https://dev.fresh.mtechnova.in/dashboard/";
  }
}

// Automatically ensure favicon is active across all dashboard pages
(function ensureDashboardFavicon() {
  let favicon = document.querySelector("link[rel*='icon']");
  if (!favicon) {
    favicon = document.createElement("link");
    favicon.rel = "icon";
    favicon.type = "image/png";
    document.head.appendChild(favicon);
  }
  favicon.href = _basePath + "assets/images/favicon.png";
})();

// Dynamic Multi-Tenant Brand Resolution
const getActiveBrandName = () => {
  if (
    window.APP_BRAND_NAME &&
    typeof window.APP_BRAND_NAME === "string" &&
    window.APP_BRAND_NAME.trim()
  ) {
    return window.APP_BRAND_NAME.trim();
  }
  const host = (window.location.hostname || "").toLowerCase();
  if (
    host === "127.0.0.1" ||
    host === "localhost" ||
    /^\d+\.\d+\.\d+\.\d+$/.test(host)
  ) {
    return "MTN Fresh";
  }
  if (host.includes("vegmarket")) return "VEG Market";
  if (host.includes("fruitmandi")) return "Fruit Mandi";
  if (host.includes("dev.")) return "Dev Staging";
  if (host.includes("fresh.mtechnova.in") || host.includes("mtnfresh"))
    return "MTN Fresh";

  // Check subdomains (e.g. client.fresh.mtechnova.in)
  const parts = host.split(".");
  if (
    parts.length > 2 &&
    parts[0] !== "www" &&
    parts[0] !== "fresh" &&
    !/^\d+$/.test(parts[0])
  ) {
    return parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
  }
  return "MTN Fresh";
};
window.getActiveBrandName = getActiveBrandName;
window.APP_BRAND_NAME = getActiveBrandName();

// Auto-adjust document title and billing elements to client brand
(function initializeDynamicBranding() {
  const brand = getActiveBrandName();
  if (typeof document !== "undefined") {
    if (document.title && document.title.includes("MTN Fresh")) {
      document.title = document.title.replace(/MTN Fresh/g, brand);
    }
  }

  $(function () {
    $(".billStoreName").text(brand);
    $(".billYear").text(new Date().getFullYear());

    // Do not inject dynamic title into navbar next to sidebar toggle
    $(".navbar-brand-title").remove();
  });
})();

$(".sidebar-box").click(function () {
  const down = $(this).find(".down");
  down.toggleClass("active");
  const subBox = $(this).children(".sub-box");
  if (down.hasClass("active")) {
    subBox.css("marginTop", "15px");
    subBox.css("height", "auto");
    const height = subBox.outerHeight();
    subBox.css("height", "0");
    subBox.show().animate({ height: height }, 300);
  } else {
    subBox.css("marginTop", "0px");
    subBox.css("height", "0");
  }
});

// Sidebar Toggle Functions
function openSidebar() {
  $(".sidebar").addClass("active");
  if (window.innerWidth <= 999) {
    $(".wrapper-overlay").addClass("active");
    $(".main-container").css("paddingLeft", "5%");
  } else {
    if (
      !$(
        ".model.active, .modal.show, #editBasketModal.active, #all-sections-modal.active, .img-model.active",
      ).length
    ) {
      $(".wrapper-overlay").removeClass("active");
    }
    $(".main-container").css("paddingLeft", "270px");
  }
}

function closeSidebar() {
  $(".sidebar").removeClass("active");
  if (
    !$(
      ".model.active, .modal.show, #editBasketModal.active, #all-sections-modal.active, .img-model.active",
    ).length
  ) {
    $(".wrapper-overlay").removeClass("active");
  }
  $(".main-container").css("paddingLeft", "5%");
}

$(document).on("click", ".navbar .bi-chevron-bar-right", openSidebar);
$(document).on(
  "click",
  ".sidebar-header i, .sidebar-header .bi-chevron-bar-left, .wrapper-overlay",
  closeSidebar,
);

$(".dashBox").click(() => {
  location.href = "dashboard.html";
});
$(".brandsBox").click(() => {
  location.href = "brands.html";
});
$(".productBox").click(() => {
  location.href = "product.html";
});
$(".promotionalTitleBox").click(() => {
  location.href = "promotional-title.html";
});
$(".basketBox").click(() => {
  location.href = "basket.html";
});
$(document).on("click", ".wishlistBox", () => {
  location.href = "wishlist.html";
});

// Client Isolation Helper for Fruit Mandi (keeps MTN Fresh & Veg Market untouched)
(function initClientSpecificNavigation() {
  const getSyncClientSlug = () => {
    const host = (window.location.hostname || "").toLowerCase();
    if (host.includes("fruitmandi")) return "fruitmandi";
    if (host.includes("vegmarket")) return "vegmarket";
    if (host.includes("dev.")) return "dev";
    if (host.includes("mtnfresh") || host.includes("fresh.mtechnova.in")) {
      return "mtnfresh";
    }
    const qsSlug = new URLSearchParams(window.location.search).get("client");
    if (qsSlug) {
      try {
        localStorage.setItem("active_client_slug", qsSlug.toLowerCase());
      } catch (e) {}
      return qsSlug.toLowerCase();
    }
    try {
      return (localStorage.getItem("active_client_slug") || "").toLowerCase();
    } catch (e) {
      return "";
    }
  };

  window.isFruitMandiClient = () => getSyncClientSlug() === "fruitmandi";

  const applyFruitMandiSidebarAndTitle = () => {
    if (!window.isFruitMandiClient()) return;

    // 1. Remove My Basket & Customer Wishlist from Fruit Mandi Admin Sidebar
    $(".sidebar-box.basketBox, .sidebar-box.wishlistBox").remove();

    // 2. Ensure Fruit Mandi brand name if running locally
    window.APP_BRAND_NAME = "Fruit Mandi";
    $(".billStoreName").text("Fruit Mandi");

    // 3. Broadcast event so pages like banner.js can enable Fruit Mandi-only options
    $(document).trigger("fruitmandi:ready");
  };

  $(function () {
    applyFruitMandiSidebarAndTitle();

    // Verify client_slug silently from backend PHP .env / index.html when running locally
    const host = (window.location.hostname || "").toLowerCase();
    const isLocalHost =
      host === "localhost" ||
      host === "127.0.0.1" ||
      window.location.protocol === "file:";

    if (isLocalHost) {
      $.ajax({
        url: apiurl,
        type: "POST",
        data: { type: "getClientConfig" },
        timeout: 3000,
        success: function (res) {
          try {
            const parsed = typeof res === "string" ? JSON.parse(res) : res;
            if (parsed && parsed.client_slug) {
              localStorage.setItem("active_client_slug", parsed.client_slug);
              applyFruitMandiSidebarAndTitle();
            }
          } catch (e) {}
        },
        error: function () {
          // Static server fallback (e.g. python http.server): inspect root index.html title set by set-client.js
          fetch(_basePath + "index.html")
            .then((r) => (r.ok ? r.text() : ""))
            .then((html) => {
              if (html && /<title>[^<]*Fruit Mandi/i.test(html)) {
                localStorage.setItem("active_client_slug", "fruitmandi");
                applyFruitMandiSidebarAndTitle();
              }
            })
            .catch(() => {});
        },
      });
    }
  });
})();
$(".categoryBox").click(() => {
  location.href = "category.html";
});
$(".subCategoryBox").click(() => {
  location.href = "sub-category.html";
});
$(".bannerBox").click(() => {
  location.href = "banner.html";
});

$(".posBoxNewList").click(() => {
  location.href = "pos.html";
});

$(".posBoxOrders").click(() => {
  location.href = "order.html?source=pos";
});

$(".orderBoxAll").click(() => {
  location.href = "order.html?type=all";
});
$(".orderBoxPending").click(() => {
  location.href = "order.html?type=pending";
});
$(".orderBoxConfirmed").click(() => {
  location.href = "order.html?type=confirmed";
});

$(".orderBoxPackaging").click(() => {
  location.href = "order.html?type=packaging";
});

$(".orderBoxDelivered").click(() => {
  location.href = "order.html?type=delivered";
});

$(".orderBoxReturened").click(() => {
  location.href = "order.html?type=returened";
});

// $(".orderBoxReturened").click(()=>{
//     location.href='order.html?type=returened';
// })

$(".orderBoxCanceled").click(() => {
  location.href = "order.html?type=cancelled";
});

$(".userManagementBox").click(() => {
  location.href = "user.html";
});

$(".customerListBox").click(() => {
  location.href = "user.html?type=list";
});
$(".customerWalletBox").click(() => {
  location.href = "user.html?type=wallet";
});
$(".customerFundBox").click(() => {
  location.href = "user.html?type=fund";
});
$(".flashSaleBox").click(() => {
  location.href = "flash-sale.html";
});
$(".categoryDiscountBox").click(() => {
  warningAlert("this will be addon");
});
$(".productReviewBox").click(() => {
  warningAlert("this will be addon");
});
$(".deliveryManBox").click(() => {
  location.href = "delivery-man.html";
});
$(".employesBox").click(() => {
  location.href = "employee.html";
});
$(".couponsBox").click(() => {
  location.href = "coupon.html";
});

$(".salesReportBox").click(() => {
  location.href = "sales-report.html";
});

$(".otherSetupBox").click(() => {
  location.href = "other.html";
});

$(".pushNotificationBox").click(() => {
  location.href = "push-notification.html";
});

$(".whatsappBox").click(() => {
  location.href = "whatsapp.html";
});

$(".faqsBox").click(() => {
  location.href = "faqs.html";
});

const successAlert = (msg) => {
  if (typeof ensureOrderToastStyles === "function") {
    ensureOrderToastStyles();
  }
  Swal.fire({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    showCancelButton: false,
    timer: 4500,
    timerProgressBar: true,
    scrollbarPadding: false,
    showClass: {
      popup: "swal2-show mtn-toast-in",
    },
    hideClass: {
      popup: "swal2-hide mtn-toast-out",
    },
    customClass: {
      popup: "mtn-order-toast",
    },
    html: `
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 14px; width: 100%;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <div class="mtn-toast-bell" style="animation: none;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="display:block;"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
          </div>
          <div style="text-align: left; line-height: 1.35;">
            <div style="font-size: 14.5px; font-weight: 700; color: #0f172a; margin-bottom: 2px;">
              Success
            </div>
            <div style="font-size: 13px; font-weight: 600; color: #065F46;">
              ${msg}
            </div>
          </div>
        </div>
        <button type="button" onclick="Swal.close();" class="mtn-toast-close-btn" title="Dismiss">&times;</button>
      </div>
    `,
  });
};

const warningAlert = (msg) => {
  if (typeof ensureOrderToastStyles === "function") {
    ensureOrderToastStyles();
  }
  Swal.fire({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    showCancelButton: false,
    timer: 4500,
    timerProgressBar: true,
    scrollbarPadding: false,
    showClass: {
      popup: "swal2-show mtn-toast-in",
    },
    hideClass: {
      popup: "swal2-hide mtn-toast-out",
    },
    customClass: {
      popup: "mtn-order-toast mtn-toast-warning",
    },
    html: `
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 14px; width: 100%;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <div class="mtn-toast-bell" style="animation: none; background: #fef3c7; color: #d97706;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="display:block;">
              <path d="M12 2L1 21h22L12 2zm0 3.99L19.53 19H4.47L12 5.99zM11 10h2v4h-2zm0 6h2v2h-2z"/>
            </svg>
          </div>
          <div style="text-align: left; line-height: 1.35;">
            <div style="font-size: 14.5px; font-weight: 700; color: #0f172a; margin-bottom: 2px;">
              Notice
            </div>
            <div style="font-size: 13px; font-weight: 600; color: #b45309;">
              ${msg}
            </div>
          </div>
        </div>
        <button type="button" onclick="Swal.close();" class="mtn-toast-close-btn" title="Dismiss">&times;</button>
      </div>
    `,
  });
};

const infoAlert = (msg) => {
  if (typeof ensureOrderToastStyles === "function") {
    ensureOrderToastStyles();
  }
  Swal.fire({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    showCancelButton: false,
    timer: 4500,
    timerProgressBar: true,
    scrollbarPadding: false,
    showClass: {
      popup: "swal2-show mtn-toast-in",
    },
    hideClass: {
      popup: "swal2-hide mtn-toast-out",
    },
    customClass: {
      popup: "mtn-order-toast",
    },
    html: `
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 14px; width: 100%;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <div class="mtn-toast-bell" style="animation: none; background: #e0f2fe; color: #0284c7;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="display:block;">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>
            </svg>
          </div>
          <div style="text-align: left; line-height: 1.35;">
            <div style="font-size: 14.5px; font-weight: 700; color: #0f172a; margin-bottom: 2px;">
              Info
            </div>
            <div style="font-size: 13px; font-weight: 600; color: #0369a1;">
              ${msg}
            </div>
          </div>
        </div>
        <button type="button" onclick="Swal.close();" class="mtn-toast-close-btn" title="Dismiss">&times;</button>
      </div>
    `,
  });
};

const errorAlert = (msg) => {
  if (typeof ensureOrderToastStyles === "function") {
    ensureOrderToastStyles();
  }
  Swal.fire({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    showCancelButton: false,
    timer: 4500,
    timerProgressBar: true,
    scrollbarPadding: false,
    showClass: {
      popup: "swal2-show mtn-toast-in",
    },
    hideClass: {
      popup: "swal2-hide mtn-toast-out",
    },
    customClass: {
      popup: "mtn-order-toast mtn-toast-error",
    },
    html: `
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 14px; width: 100%;">
        <div style="display: flex; align-items: center; gap: 12px;">
          <div class="mtn-toast-bell" style="animation: none; background: #fee2e2; color: #dc2626;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="display:block;">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
            </svg>
          </div>
          <div style="text-align: left; line-height: 1.35;">
            <div style="font-size: 14.5px; font-weight: 700; color: #0f172a; margin-bottom: 2px;">
              Error
            </div>
            <div style="font-size: 13px; font-weight: 600; color: #dc2626;">
              ${msg}
            </div>
          </div>
        </div>
        <button type="button" onclick="Swal.close();" class="mtn-toast-close-btn" title="Dismiss">&times;</button>
      </div>
    `,
  });
};

window.successAlert = successAlert;
window.infoAlert = infoAlert;
window.warningAlert = warningAlert;
window.errorAlert = errorAlert;

function showConfirmationDialog(message) {
  return Swal.fire({
    title: "Are you sure?",
    text: message,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Yes",
    cancelButtonText: "No",
    customClass: {
      confirmButton: "custom-confirm-button-class",
      cancelButton: "custom-cancel-button-class",
    },
  }).then((result) => {
    return result.isConfirmed;
  });
}

const adminLogin = () => {
  let username = $("#username").val().trim();
  let password = $("#password").val().trim();

  // 1. Check LocalStorage employees fallback (works immediately on local staging 127.0.0.1:5500)
  try {
    const rawLocalEmps = localStorage.getItem("mtn_employees_list");
    if (rawLocalEmps) {
      const emps = JSON.parse(rawLocalEmps);
      const cleanUser = username.replace(/\D/g, "");
      const last10User = cleanUser.length >= 10 ? cleanUser.slice(-10) : cleanUser;

      const matched = emps.find((e) => {
        const p = String(e.phone || "").replace(/\D/g, "");
        const p10 = p.length >= 10 ? p.slice(-10) : p;
        const em = String(e.email || "").trim().toLowerCase();
        const matchesUser =
          String(e.phone || "").trim() === username ||
          (last10User && p10 === last10User) ||
          (username.includes("@") && em === username.toLowerCase());
        return matchesUser && String(e.password || "").trim() === password && e.status !== "false";
      });

      if (matched) {
        localStorage.setItem("admin_login_status", "true");
        localStorage.setItem("user_role", matched.role || "Staff");
        localStorage.setItem(
          "staff_name",
          `${matched.f_name || ""} ${matched.l_name || ""}`.trim() || "Staff",
        );

        const r = (matched.role || "").toLowerCase();
        if (r.includes("cashier") || r.includes("pos")) {
          location.href = "pages/pos.html";
        } else if (r.includes("inventory") || r.includes("stock")) {
          location.href = "pages/product.html";
        } else {
          location.href = "pages/dashboard.html";
        }
        return;
      }
    }
  } catch (e) {}

  // 2. Call API (Server database authentication)
  $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "adminLogin", username: username, password: password },
    success: function (response) {
      let isSuccess = false;
      let role = "admin";
      let staffName = "Admin";

      try {
        const parsed =
          typeof response === "string" ? JSON.parse(response) : response;
        if (parsed && (parsed.status === "success" || parsed === "success")) {
          isSuccess = true;
          role = parsed.role || "admin";
          staffName = parsed.name || "Admin";
        } else if (parsed && parsed.status === "inactive") {
          errorAlert(parsed.message || "This account is inactive. Please contact admin.");
          return;
        }
      } catch (e) {
        if (response && response.includes("success")) {
          isSuccess = true;
        }
      }

      if (isSuccess) {
        localStorage.setItem("admin_login_status", "true");
        localStorage.setItem("user_role", role);
        localStorage.setItem("staff_name", staffName);

        const r = role.toLowerCase();
        if (r.includes("cashier") || r.includes("pos")) {
          location.href = "pages/pos.html";
        } else if (r.includes("inventory") || r.includes("stock")) {
          location.href = "pages/product.html";
        } else {
          location.href = "pages/dashboard.html";
        }
      } else {
        errorAlert("Invalid username or password");
      }
    },
    error: function () {
      errorAlert("Login request failed. Please check your network connection.");
    },
  });
};

$(".navbar button").click(() => {
  showConfirmationDialog("Are you sure you want to logout?").then((result) => {
    if (result) {
      localStorage.setItem("admin_login_status", false);
      if (typeof successAlert === "function") {
        successAlert("Logged out successfully. Redirecting...");
      }
      setTimeout(() => {
        location.href = "../index.html";
      }, 700);
    }
  });
});

const checkLogintStatus = () => {
  let status = localStorage.getItem("admin_login_status");

  if (status != "true") {
    location.href = "../index.html";
  }
};

/* =======       responsive.js        ========= */

function setupSidebarForSmallScreens() {
  if (window.innerWidth <= 999) {
    if ($(".sidebar").hasClass("active")) {
      $(".wrapper-overlay").addClass("active");
      $(".main-container").css("paddingLeft", "5%");
    }
  } else {
    if ($(".sidebar").hasClass("active")) {
      if (
        !$(
          ".model.active, .modal.show, #editBasketModal.active, #all-sections-modal.active, .img-model.active",
        ).length
      ) {
        $(".wrapper-overlay").removeClass("active");
      }
      $(".main-container").css("paddingLeft", "270px");
    }
  }
}

// Initial check
setupSidebarForSmallScreens();

// Also run on resize
$(window).on("resize", setupSidebarForSmallScreens);

if (window.innerWidth <= 999) {
  if ($(".sidebar").hasClass("active")) {
    // $(".sidebar").removeClass("active");
  }
}

// new order alert notification

function checkForNewOrder() {
  return new Promise((resolve) => {
    let lastOrderId = localStorage.getItem("fresh_last_order_id") || "0";
    $.ajax({
      url: apiurl,
      type: "POST",
      data: {
        type: "checkForNewOrder",
        lastOrderId: lastOrderId,
      },
      success: function (response) {
        try {
          let data =
            typeof response === "object" ? response : JSON.parse(response);
          resolve(data);
        } catch (e) {
          resolve(null);
        }
      },
      error: function () {
        resolve(null);
      },
    });
  });
}

let alarmAudio = null;
let isAudioUnlocked = false;

function getAlarmAudio() {
  if (!alarmAudio) {
    // Use local audio file relative to dashboard root (zero network latency)
    alarmAudio = new Audio(_basePath + "mp3/alarm.mp3");
    alarmAudio.loop = true;
  }
  return alarmAudio;
}

// Silent Audio Unlock: Warm up and unlock audio context on the user's first click/touch/keydown anywhere
function unlockAudioSilently() {
  if (isAudioUnlocked) return;
  try {
    const audio = getAlarmAudio();
    audio.muted = true;
    const p = audio.play();
    if (p !== undefined) {
      p.then(() => {
        audio.pause();
        audio.currentTime = 0;
        audio.muted = false;
        isAudioUnlocked = true;
        ["click", "touchstart", "keydown"].forEach((ev) => {
          document.removeEventListener(ev, unlockAudioSilently, true);
        });
      }).catch(() => {
        audio.muted = false;
      });
    }
  } catch (e) {
    // Silently catch
  }
}

["click", "touchstart", "keydown"].forEach((ev) => {
  document.addEventListener(ev, unlockAudioSilently, {
    capture: true,
    once: false,
  });
});

function playAlarm() {
  try {
    const audio = getAlarmAudio();
    audio.muted = false;
    audio.play().catch((error) => {
      console.warn("Audio autoplay pending user interaction:", error);
    });
  } catch (e) {
    console.warn("Audio play error:", e);
  }
}

function stopAlarm() {
  if (alarmAudio) {
    alarmAudio.pause();
    alarmAudio.currentTime = 0;
  }
}

function ensureOrderToastStyles() {
  if (document.getElementById("mtn-order-toast-styles")) {
    // Update existing style element if already added
    document.getElementById("mtn-order-toast-styles").remove();
  }
  const style = document.createElement("style");
  style.id = "mtn-order-toast-styles";
  style.textContent = `
        .swal2-container.swal2-top-end {
            top: 16px !important;
            right: 16px !important;
        }
        .swal2-popup.mtn-order-toast {
            padding: 12px 18px !important;
            width: auto !important;
            min-width: 350px !important;
            max-width: 480px !important;
            background: #ffffff !important;
            border: 1px solid #e2e8f0 !important;
            border-left: 4px solid var(--main-clr, #005555) !important;
            border-radius: 10px !important;
            box-shadow: 0 10px 25px -5px rgba(0, 85, 85, 0.2), 0 8px 10px -6px rgba(0, 0, 0, 0.05) !important;
            margin: 0 !important;
            overflow: hidden !important;
            position: relative !important;
        }

        /* Entrance + Continuous Live Ambient Pulse (Active for the ENTIRE duration) */
        .swal2-popup.mtn-order-toast.mtn-toast-in {
            animation: mtnToastSlideIn 0.35s cubic-bezier(0.16, 1, 0.3, 1), mtnToastLivePulse 2s ease-in-out 0.35s infinite !important;
        }

        /* Exit Slide-Out Animation */
        .swal2-popup.mtn-order-toast.mtn-toast-out {
            animation: mtnToastSlideOut 0.3s cubic-bezier(0.4, 0, 1, 1) forwards !important;
        }

        @keyframes mtnToastSlideIn {
            0% {
                opacity: 0;
                transform: translate3d(60px, 0, 0) scale(0.96);
            }
            100% {
                opacity: 1;
                transform: translate3d(0, 0, 0) scale(1);
            }
        }

        @keyframes mtnToastLivePulse {
            0%, 100% {
                box-shadow: 0 10px 25px -5px rgba(0, 85, 85, 0.22), 0 0 0 0 rgba(0, 85, 85, 0.25);
                border-left-color: var(--main-clr, #005555);
            }
            50% {
                box-shadow: 0 14px 30px -4px rgba(0, 85, 85, 0.38), 0 0 0 4px rgba(0, 85, 85, 0.14);
                border-left-color: var(--main-clr-hover, #007373);
            }
        }

        @keyframes mtnToastSlideOut {
            0% {
                opacity: 1;
                transform: translate3d(0, 0, 0) scale(1);
            }
            100% {
                opacity: 0;
                transform: translate3d(60px, -6px, 0) scale(0.94);
            }
        }

        /* 10-second Countdown Progress Bar with Continuous Shimmer/Flow Animation */
        .swal2-popup.mtn-order-toast .swal2-timer-progress-bar-container {
            height: 4px !important;
            background: #e2e8f0 !important;
            border-bottom-left-radius: 10px !important;
            border-bottom-right-radius: 10px !important;
            overflow: hidden !important;
            position: absolute !important;
            bottom: 0 !important;
            left: 0 !important;
            right: 0 !important;
        }
        .swal2-popup.mtn-order-toast .swal2-timer-progress-bar {
            height: 4px !important;
            background: linear-gradient(90deg, var(--main-clr, #005555), #008080, #2dd4bf, var(--main-clr, #005555)) !important;
            background-size: 200% 100% !important;
            animation: mtnBarFlow 2s linear infinite !important;
            border-radius: 4px !important;
        }

        @keyframes mtnBarFlow {
            0% { background-position: 100% 0; }
            100% { background-position: -100% 0; }
        }

        /* Warning Variant */
        .swal2-popup.mtn-order-toast.mtn-toast-warning {
            border-left: 4px solid #f59e0b !important;
            box-shadow: 0 10px 25px -5px rgba(245, 158, 11, 0.22), 0 8px 10px -6px rgba(0, 0, 0, 0.05) !important;
        }
        .swal2-popup.mtn-order-toast.mtn-toast-warning .swal2-timer-progress-bar {
            background: linear-gradient(90deg, #f59e0b, #fbbf24, #f59e0b) !important;
        }

        /* Error Variant */
        .swal2-popup.mtn-order-toast.mtn-toast-error {
            border-left: 4px solid #ef4444 !important;
            box-shadow: 0 10px 25px -5px rgba(239, 68, 68, 0.22), 0 8px 10px -6px rgba(0, 0, 0, 0.05) !important;
        }
        .swal2-popup.mtn-order-toast.mtn-toast-error .swal2-timer-progress-bar {
            background: linear-gradient(90deg, #ef4444, #f87171, #ef4444) !important;
        }

        .swal2-popup.mtn-order-toast .swal2-html-container {
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
            text-align: left !important;
        }
        .mtn-toast-bell {
            width: 38px;
            height: 38px;
            border-radius: 50%;
            background: #e6f0f0;
            color: var(--main-clr, #005555);
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            animation: mtnBellRing 1.2s ease-in-out infinite;
        }
        @keyframes mtnBellRing {
            0%, 100% { transform: rotate(0); }
            15% { transform: rotate(14deg); }
            30% { transform: rotate(-14deg); }
            45% { transform: rotate(9deg); }
            60% { transform: rotate(-9deg); }
            75% { transform: rotate(0); }
        }
        .mtn-toast-view-btn {
            background: var(--main-clr, #005555) !important;
            color: #ffffff !important;
            font-size: 13px !important;
            font-weight: 600 !important;
            padding: 7px 15px !important;
            border-radius: 6px !important;
            text-decoration: none !important;
            display: inline-flex !important;
            align-items: center !important;
            gap: 4px !important;
            border: none !important;
            cursor: pointer !important;
            transition: background 0.15s ease, transform 0.15s ease !important;
        }
        .mtn-toast-view-btn:hover {
            background: var(--main-clr-hover, #007373) !important;
            color: #ffffff !important;
            transform: translateY(-1px);
        }
        .mtn-toast-close-btn {
            background: transparent !important;
            border: none !important;
            color: #94a3b8 !important;
            font-size: 22px !important;
            line-height: 1 !important;
            cursor: pointer !important;
            padding: 2px 6px !important;
            transition: color 0.15s ease !important;
        }
        .mtn-toast-close-btn:hover {
            color: #334155 !important;
        }
    `;
  document.head.appendChild(style);
}

function showOrderToast(orderIdfr = "", orderTotal = null) {
  ensureOrderToastStyles();
  const orderTitle = orderIdfr ? `Order #${orderIdfr}` : "New Order";
  const totalText =
    orderTotal !== null && !isNaN(orderTotal)
      ? `₹${orderTotal.toFixed(2)}`
      : "";

  // Modern Premium Toast (10s duration, continuous live pulse & flowing countdown progress bar)
  if (typeof Swal !== "undefined") {
    Swal.fire({
      toast: true,
      position: "top-end",
      showConfirmButton: false,
      showCancelButton: false,
      timer: 10000,
      timerProgressBar: true,
      scrollbarPadding: false,
      showClass: {
        popup: "swal2-show mtn-toast-in",
      },
      hideClass: {
        popup: "swal2-hide mtn-toast-out",
      },
      customClass: {
        popup: "mtn-order-toast",
      },
      html: `
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 16px; width: 100%;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <div class="mtn-toast-bell">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="display:block;"><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg>
                        </div>
                        <div style="text-align: left; line-height: 1.35;">
                            <div style="font-size: 15px; font-weight: 700; color: #0f172a; margin-bottom: 2px;">
                                ${orderTitle}
                            </div>
                            <div style="font-size: 13.5px; font-weight: 700; color: #005555;">
                                ${totalText ? totalText + " " : ""}<span style="font-weight: 400; color: #64748b; font-size: 12px;">• Just now</span>
                            </div>
                        </div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 10px; flex-shrink: 0;">
                        <a href="order.html?type=pending" target="_blank" onclick="stopAlarm(); Swal.close();" class="mtn-toast-view-btn">
                            View ↗
                        </a>
                        <button type="button" onclick="stopAlarm(); Swal.close();" class="mtn-toast-close-btn" title="Dismiss">&times;</button>
                    </div>
                </div>
            `,
      didOpen: () => {
        playAlarm();
      },
      didClose: () => {
        stopAlarm();
      },
    });
  } else {
    playAlarm();
  }
}

// Global test helper: call testOrderToast() anytime in browser console to test toast & sound
window.testOrderToast = function (id = "938957", amount = 450) {
  showOrderToast(id, amount);
};

async function checkOrderAndNotify() {
  const res = await checkForNewOrder();
  if (res) {
    if (res.latestOrderId) {
      localStorage.setItem("fresh_last_order_id", String(res.latestOrderId));
    }
    if (res.newOrder === true || res.newOrder === "true") {
      const orderInfo =
        Array.isArray(res.data) && res.data.length > 0 ? res.data[0] : null;
      const orderIdfr = orderInfo ? orderInfo.idfr || orderInfo.id || "" : "";
      const orderTotal =
        orderInfo && orderInfo.total ? parseFloat(orderInfo.total) : null;
      if (orderInfo && orderInfo.id) {
        localStorage.setItem("fresh_last_order_id", String(orderInfo.id));
      }
      showOrderToast(orderIdfr, orderTotal);
    }
  }
}

// Web Worker for unthrottled background order polling (runs accurately even when Chrome is minimized/inactive)
function initOrderPollingWorker() {
  // Initial check 1.5s after load
  setTimeout(checkOrderAndNotify, 1500);

  // Immediate check whenever user switches back to the tab
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") {
      checkOrderAndNotify();
    }
  });

  // If browser supports Web Workers, use worker thread (not throttled by Chrome in background)
  if (window.Worker && window.Blob && window.URL) {
    try {
      const workerCode = `
                let timer = null;
                self.onmessage = function(e) {
                    if (e.data === 'start') {
                        if (timer) clearInterval(timer);
                        timer = setInterval(function() {
                            self.postMessage('tick');
                        }, 15000);
                    } else if (e.data === 'stop') {
                        if (timer) clearInterval(timer);
                    }
                };
            `;
      const blob = new Blob([workerCode], { type: "application/javascript" });
      const workerUrl = URL.createObjectURL(blob);
      const orderWorker = new Worker(workerUrl);

      orderWorker.onmessage = function (e) {
        if (e.data === "tick") {
          checkOrderAndNotify();
        }
      };

      orderWorker.postMessage("start");
      return;
    } catch (err) {
      console.warn("Web Worker setup fallback to standard setInterval:", err);
    }
  }

  // Standard fallback if Web Workers are unavailable
  setInterval(checkOrderAndNotify, 15000);
}

initOrderPollingWorker();

// Prevent mouse wheel scrolling from unintentionally changing number input values only when focused
$(document).on("wheel", "input[type=number]:focus", function (e) {
  e.currentTarget.blur();
});
