// Toggle Coupon Form visibility with smooth animation
function toggleCouponForm(forceOpen = null) {
  const formCard = $("#coupon-form-card");
  const toggleBtn = $("#btn-toggle-add-coupon");
  const toggleIcon = $("#btn-cpn-toggle-icon");
  const toggleText = $("#btn-cpn-toggle-text");

  const isCurrentlyOpen = formCard.is(":visible");
  const shouldOpen = forceOpen !== null ? forceOpen : !isCurrentlyOpen;

  if (shouldOpen) {
    formCard.slideDown(260, function () {
      formCard.css("overflow", "visible");
    });
    toggleBtn.addClass("is-open");
    toggleIcon.attr("class", "bi bi-dash-circle-fill");
    toggleText.text("Close Form");
  } else {
    formCard.slideUp(260);
    toggleBtn.removeClass("is-open");
    toggleIcon.attr("class", "bi bi-plus-circle-fill");
    toggleText.text("Add New Coupon");
  }
}
window.toggleCouponForm = toggleCouponForm;

$("#coupon-form").submit(function (e) {
  e.preventDefault();
  const coupon_type = $("#coupon-type").val();
  const coupon_title = $("#coupon-title").val();
  const coupon_desc = $("#coupon-desc").val();
  const coupon_code = $("#coupon-code").val();
  const coupon_limit = $("#coupon-limit").val();
  const discount_type = $("#discount-type").val();
  const discount_amount = $("#discount-amount").val();
  const minimum_purchase = $("#minimum-purchase").val();
  const start_date = $("#start-date").val();
  const end_date = $("#end-date").val();

  $.ajax({
    url: apiurl,
    type: "POST",
    data: {
      type: "addCoupon",
      coupon_type: coupon_type,
      coupon_title: coupon_title,
      coupon_desc: coupon_desc,
      coupon_code: coupon_code,
      coupon_limit: coupon_limit,
      discount_type: discount_type,
      discount_amount: discount_amount,
      minimum_purchase: minimum_purchase,
      start_date: start_date,
      end_date: end_date,
    },
    success: function (response) {
      if (response == "success") {
        successAlert("Successfully added!");
        loadCoupon();

        $("#coupon-title").val("");
        $("#coupon-desc").val("");
        $("#coupon-code").val("");
        $("#coupon-limit").val("1");
        $("#discount-amount").val("");
        $("#minimum-purchase").val("");
        $("#start-date").val("");
        $("#end-date").val("");
        toggleCouponForm(false);
      } else {
        errorAlert("Failed to add coupon. Please try again.");
      }
    },
  });
});

// Reset form
$("#reset-button").click(function () {
  $("#coupon-id").val("");
  $("#coupon-title").val("");
  $("#coupon-desc").val("");
  $("#coupon-code").val("");
  $("#coupon-limit").val("1");
  $("#discount-amount").val("");
  $("#minimum-purchase").val("");
  $("#start-date").val("");
  $("#end-date").val("");
  $("#submit-button").show();
  $("#update-button").hide();
});

let couponData = [];
const loadCoupon = () => {
  $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "loadCoupon" },
    success: function (response) {
      if (response != null && response != "error") {
        let data = JSON.parse(response);
        couponData = data;
        renderCoupon(data);
      } else {
        $("#result").html(
          '<tbody><tr><td colspan="7" style="padding: 30px; text-align: center; color: #64748b;">No coupons found</td></tr></tbody>',
        );
      }
    },
  });
};

const renderCoupon = (data) => {
  $(".tableCount").html(data.length);
  let html = `
    <thead>
        <tr>
            <th>SL</th>
            <th>Coupon</th>
            <th>Coupon Type</th>
            <th>Discount</th>
            <th>Duration</th>
            <th>User Limit</th>
            <th>Action</th>
        </tr>
    </thead>
    <tbody>
    `;
  if (!data || data.length === 0) {
    html += `<tr><td colspan="7" style="padding: 30px; text-align: center; color: #64748b;">No coupons found</td></tr>`;
  } else {
    data.forEach((item, index) => {
      let items = JSON.stringify(item).replace(/'/g, "`");
      let discountDisplay =
        item.discount_type === "percent"
          ? `${item.amount}% OFF`
          : `₹ ${item.amount} OFF`;

      html += `
            <tr>
                <td class="sl">${index + 1}</td>
                <td class="coupon-td-main">
                    <div class="coupon-td-code-wrap">
                        <span class="coupon-table-code">${item.code}</span>
                        <strong class="coupon-table-title">${item.title}</strong>
                    </div>
                </td>
                <td><span class="coupon-type-badge">${item.type || "Default"}</span></td>
                <td><span class="coupon-discount-badge">${discountDisplay}</span></td>
                <td class="coupon-duration"><i class="bi bi-calendar3"></i> ${item.start_date} <span class="to">to</span> ${item.end_date}</td>
                <td><span class="coupon-limit-badge"><i class="bi bi-person"></i> ${item.limit}</span></td>
                <td>
                    <div class="flex coupon-action-btns">
                        <button class="view flex" title="View Voucher" onclick='viewCoupon(${items})'><i class="bi bi-eye"></i></button>
                        <button class="edit flex" title="Edit Coupon" onclick='editCoupon(${items})'><i class="bi bi-pencil"></i></button>
                        <button class="delete flex" title="Delete Coupon" onclick='deleteCoupon(${items})'><i class="bi bi-trash3"></i></button>
                    </div>
                </td>
            </tr>
            `;
    });
  }
  html += `</tbody>`;
  $("#result").html(html);
};

const searchCoupon = () => {
  let searchText = ($("#search-input").val() || "").trim().toLowerCase();
  let filteredData = couponData.filter(
    (item) =>
      (item.title && item.title.toLowerCase().includes(searchText)) ||
      (item.code && item.code.toLowerCase().includes(searchText)) ||
      (item.type && item.type.toLowerCase().includes(searchText)),
  );
  renderCoupon(filteredData);
};

$(document).on("input keyup", "#search-input", function () {
  searchCoupon();
});

$(document).on("click", "#search-button", function () {
  searchCoupon();
});

const viewCoupon = (item) => {
  item = JSON.stringify(item).replace(/`/g, "'");
  item = JSON.parse(item);
  $(".coupon-card").addClass("active");
  $(".wrapper-overlay").addClass("active");
  $("body").css("overflow", "hidden");

  $(".coupon-title").html(item.title);
  $(".couponCode").html(item.code);
  $(".coupon-desc").html(item.description);
  $(".minPurchase").html(
    `Minimum Purchase : <b>₹ ${item.minimum_purchase}</b>`,
  );
  $(".startDate").html(`Start Date :  ${item.start_date}`);
  $(".endDate").html(`Expiry Date :  ${item.end_date}`);
  let discountText =
    item.discount_type === "percent" ? `${item.amount}%` : `₹ ${item.amount}`;
  $(".coupon-amount").html(`<p>${discountText}<br><span>OFF</span></p>`);
};

const closeCoupon = () => {
  $(".coupon-card").removeClass("active");
  $(".wrapper-overlay").removeClass("active");
  $("body").css("overflow", "auto");
};

// Close on overlay click or Esc
$(document).on("click", ".wrapper-overlay", function () {
  closeCoupon();
});

$(document).on("keydown", function (e) {
  if (e.key === "Escape" && $(".coupon-card").hasClass("active")) {
    closeCoupon();
  }
});

const deleteCoupon = async (item) => {
  item = JSON.stringify(item).replace(/`/g, "'");
  item = JSON.parse(item);
  const result = await showConfirmationDialog(
    "Are you sure you want to delete this coupon?",
  );
  if (result) {
    $.ajax({
      url: apiurl,
      type: "POST",
      data: { type: "deleteCoupon", id: item.id },
      success: function (response) {
        if (response != "error" && response != "null") {
          successAlert("Successfully deleted!");
          loadCoupon();
        } else {
          errorAlert("Something went wrong");
        }
      },
    });
  }
};

const editCoupon = (item) => {
  item = JSON.stringify(item).replace(/`/g, "'");
  item = JSON.parse(item);

  toggleCouponForm(true);

  setTimeout(function () {
    const targetOffset = $("#coupon-form-card").length
      ? $("#coupon-form-card").offset().top - 30
      : 0;
    $("html, body").animate({ scrollTop: targetOffset }, 400);
  }, 100);

  $("#submit-button").hide();
  $("#update-button").show();

  $("#coupon-id").val(item.id);
  $("#coupon-type").val(item.type);
  $("#coupon-title").val(item.title);
  $("#coupon-desc").val(item.description);
  $("#coupon-code").val(item.code);
  $("#coupon-limit").val(item.limit);
  $("#discount-type").val(item.discount_type);
  $("#discount-amount").val(item.amount);
  $("#minimum-purchase").val(item.minimum_purchase);
  $("#start-date").val(item.start_date);
  $("#end-date").val(item.end_date);
};

$("#update-button").click((e) => {
  e.preventDefault();
  const coupon_id = $("#coupon-id").val();
  const coupon_type = $("#coupon-type").val();
  const coupon_title = $("#coupon-title").val();
  const coupon_desc = $("#coupon-desc").val();
  const coupon_code = $("#coupon-code").val();
  const coupon_limit = $("#coupon-limit").val();
  const discount_type = $("#discount-type").val();
  const discount_amount = $("#discount-amount").val();
  const minimum_purchase = $("#minimum-purchase").val();
  const start_date = $("#start-date").val();
  const end_date = $("#end-date").val();

  const values = [
    coupon_type,
    coupon_title,
    coupon_desc,
    coupon_code,
    coupon_limit,
    discount_type,
    discount_amount,
    minimum_purchase,
    start_date,
    end_date,
  ];

  const allFilled = values.every((val) => val !== null && val !== "");

  if (!allFilled) {
    errorAlert("Please fill in all the required fields");
    return;
  }

  $.ajax({
    url: apiurl,
    type: "POST",
    data: {
      type: "updateCoupon",
      coupon_type: coupon_type,
      coupon_title: coupon_title,
      coupon_desc: coupon_desc,
      coupon_code: coupon_code,
      coupon_limit: coupon_limit,
      discount_type: discount_type,
      discount_amount: discount_amount,
      minimum_purchase: minimum_purchase,
      start_date: start_date,
      end_date: end_date,
      id: coupon_id,
    },
    success: function (response) {
      if (response == "success") {
        successAlert("Successfully updated!");
        loadCoupon();

        $("#submit-button").show();
        $("#update-button").hide();

        $("#coupon-id").val("");
        $("#coupon-title").val("");
        $("#coupon-desc").val("");
        $("#coupon-code").val("");
        $("#coupon-limit").val("1");
        $("#discount-amount").val("");
        $("#minimum-purchase").val("");
        $("#start-date").val("");
        $("#end-date").val("");
        toggleCouponForm(false);
      } else {
        errorAlert("Failed to update coupon. Please try again.");
      }
    },
  });
});
