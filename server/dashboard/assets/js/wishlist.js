let wishlistRecords = [];

function resolveWishlistImg(rawPath) {
  const p = String(rawPath || "").trim();
  if (!p) {
    return "https://placehold.co/80x80/f1f5f9/94a3b8?text=Item";
  }
  if (p.startsWith("http://") || p.startsWith("https://") || p.startsWith("data:")) {
    return p;
  }
  return imgurl + p.replace(/^\/+/, "");
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderWishlistTable(items) {
  const $tbody = $("#wl-tbody");
  $("#wl-count-badge").text(`${items.length} ${items.length === 1 ? "Record" : "Records"}`);

  if (!items || items.length === 0) {
    $tbody.html(`
      <tr>
        <td colspan="7" style="text-align: center; padding: 44px; color: #94a3b8;">
          <i class="bi bi-heart" style="font-size: 32px; display: block; margin-bottom: 8px; color: #fda4af;"></i>
          No wishlist items saved by customers yet.
        </td>
      </tr>
    `);
    return;
  }

  let html = "";
  items.forEach((item, idx) => {
    const imgSrc = resolveWishlistImg(item.live_image_path || item.image);
    const prodName = escapeHtml(item.product_name || "Product #" + item.product_id);
    const cat = escapeHtml(item.category || "Produce");
    const weight = escapeHtml(item.weight || "—");
    const price = item.live_selling_price && parseFloat(item.live_selling_price) > 0
      ? item.live_selling_price
      : (item.price || "0");
    const custName = escapeHtml(item.customer_name || "App User");
    const custContact = escapeHtml(item.customer_mobile || item.user_id || "—");
    const savedAt = item.created_at ? escapeHtml(String(item.created_at).slice(0, 16)) : "—";

    html += `
      <tr>
        <td><b>${idx + 1}</b></td>
        <td>
          <div class="wl-prod-cell">
            <img src="${imgSrc}" alt="${prodName}" class="wl-prod-img" onerror="this.src='https://placehold.co/80x80/f1f5f9/94a3b8?text=Item'" />
            <div>
              <div style="font-weight: 700; color: #0f172a;">${prodName}</div>
              <div style="font-size: 11px; color: #64748b;">ID: #${escapeHtml(item.product_id)}</div>
            </div>
          </div>
        </td>
        <td>
          <div style="font-weight: 600; color: #334155;">${cat}</div>
          <div style="font-size: 11.5px; color: #64748b;">${weight}</div>
        </td>
        <td>
          <span style="font-weight: 800; color: #065f46;">₹${escapeHtml(price)}</span>
        </td>
        <td>
          <div style="font-weight: 700; color: #0f172a;">${custName}</div>
          <div style="font-size: 11.5px; color: #64748b;">${custContact}</div>
        </td>
        <td style="font-size: 12px; color: #475569;">${savedAt}</td>
        <td>
          <button type="button" class="delete" title="Remove Entry" onclick="deleteWishlistEntry(${Number(item.id)})">
            <i class="bi bi-trash3"></i>
          </button>
        </td>
      </tr>
    `;
  });

  $tbody.html(html);
}

function loadAdminWishlist() {
  $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "loadAdminWishlist" },
    success: function (response) {
      try {
        const res = typeof response === "string" ? JSON.parse(response) : response;
        if (res && res.status === "success") {
          wishlistRecords = Array.isArray(res.items) ? res.items : [];
          const stats = res.stats || {};
          $("#wl-total-entries").text(stats.total_entries || 0);
          $("#wl-unique-users").text(stats.unique_users || 0);
          $("#wl-unique-products").text(stats.unique_products || 0);
          $("#wl-top-product").text(
            stats.top_product_count > 0
              ? `${stats.top_product_name} (${stats.top_product_count})`
              : "—"
          );

          const topProducts = Array.isArray(res.top_products) ? res.top_products : [];
          if (topProducts.length > 0) {
            const pillsHtml = topProducts
              .map(
                (tp) =>
                  `<span class="wl-top-pill"><i class="bi bi-heart-fill"></i> ${escapeHtml(tp.product_name)} <b>(${tp.count})</b></span>`
              )
              .join("");
            $("#wl-top-pills").html(pillsHtml).show();
          } else {
            $("#wl-top-pills").hide().empty();
          }

          renderWishlistTable(wishlistRecords);
          return;
        }
      } catch (e) {
        console.warn("Wishlist parse error:", e);
      }
      renderWishlistTable([]);
    },
    error: function () {
      renderWishlistTable([]);
    },
  });
}

window.deleteWishlistEntry = function (id) {
  if (!id) return;
  Swal.fire({
    title: "Remove wishlist entry?",
    text: "This will remove the saved item from this customer's wishlist.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Yes, Remove",
    cancelButtonText: "Cancel",
  }).then((result) => {
    if (!result.isConfirmed) return;
    $.ajax({
      url: apiurl,
      type: "POST",
      data: { type: "deleteAdminWishlist", id: id },
      success: function (response) {
        const res = typeof response === "string" ? JSON.parse(response) : response;
        if (res && res.status === "success") {
          Swal.fire({
            title: "Removed",
            text: "Wishlist entry deleted successfully",
            icon: "success",
            timer: 1400,
            showConfirmButton: false,
          });
          loadAdminWishlist();
        } else {
          Swal.fire("Error", "Failed to remove wishlist entry", "error");
        }
      },
    });
  });
};

$(document).ready(function () {
  loadAdminWishlist();

  $("#btn-refresh-wishlist").on("click", function () {
    loadAdminWishlist();
  });

  $("#wl-search-input").on("input keyup", function () {
    const q = ($(this).val() || "").toLowerCase().trim();
    if (!q) {
      renderWishlistTable(wishlistRecords);
      return;
    }
    const filtered = wishlistRecords.filter((item) => {
      return (
        String(item.product_name || "").toLowerCase().includes(q) ||
        String(item.customer_name || "").toLowerCase().includes(q) ||
        String(item.customer_mobile || "").toLowerCase().includes(q) ||
        String(item.user_id || "").toLowerCase().includes(q) ||
        String(item.category || "").toLowerCase().includes(q)
      );
    });
    renderWishlistTable(filtered);
  });
});
