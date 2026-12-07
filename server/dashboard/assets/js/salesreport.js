let fullSalesData = [];

const loadSalesReport = () => {
  $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "loadSalesReport" },
    success: function (response) {
      if (response && response.status != "error") {
        try {
          fullSalesData =
            typeof response === "string" ? JSON.parse(response) : response;
        } catch (e) {
          console.error("JSON parse error:", e);
          fullSalesData = [];
        }
        renderSalesReport("all");
      } else {
        errorAlert(
          (response && response.message) || "Failed to load sales report.",
        );
      }
    },
    error: function () {
      errorAlert("Failed to load sales report.");
    },
  });
};

const getCurrentWeekRange = () => {
  const today = new Date();
  const day = today.getDay(); // Sunday = 0, Monday = 1...
  const diffToMonday = day === 0 ? -6 : 1 - day;

  const monday = new Date(today);
  monday.setDate(today.getDate() + diffToMonday);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const format = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  return {
    start: format(monday),
    end: format(sunday),
  };
};

const clearSalesReport = () => {
  $("#startDate").val("");
  $("#endDate").val("");
  $("#orderStatusFilter").val("");
  $(".filter_btn").removeClass("active");
  $('.filter_btn[data-range="all"]').addClass("active");
  renderSalesReport("all");
};

const renderSalesReport = (filterType = "") => {
  const statusFilter = ($("#orderStatusFilter").val() || "").trim();

  // Destroy previous DataTable instance if it exists
  if ($.fn.DataTable.isDataTable("#salesTable")) {
    $("#salesTable").DataTable().destroy();
  }

  let startDate = $("#startDate").val();
  let endDate = $("#endDate").val();
  const today = new Date();

  const formatDate = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  // Handle shortcut filters
  if (filterType === "all") {
    startDate = "";
    endDate = "";
    $("#startDate").val("");
    $("#endDate").val("");
  } else if (filterType === "today") {
    const todayStr = formatDate(today);
    startDate = todayStr;
    endDate = todayStr;
    $("#startDate").val(todayStr);
    $("#endDate").val(todayStr);
  } else if (filterType === "yesterday") {
    const yest = new Date(today);
    yest.setDate(yest.getDate() - 1);
    const yestStr = formatDate(yest);
    startDate = yestStr;
    endDate = yestStr;
    $("#startDate").val(yestStr);
    $("#endDate").val(yestStr);
  } else if (filterType === "this_week") {
    const { start, end } = getCurrentWeekRange();
    startDate = start;
    endDate = end;
    $("#startDate").val(start);
    $("#endDate").val(end);
  } else if (filterType === "this_month") {
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    startDate = formatDate(firstDay);
    endDate = formatDate(lastDay);
    $("#startDate").val(startDate);
    $("#endDate").val(endDate);
  } else if (filterType === "last_30_days") {
    const past30 = new Date(today);
    past30.setDate(past30.getDate() - 30);
    startDate = formatDate(past30);
    endDate = formatDate(today);
    $("#startDate").val(startDate);
    $("#endDate").val(endDate);
  }

  // Update active pill state if a filterType shortcut was passed
  if (filterType) {
    $(".filter_btn").removeClass("active");
    $(`.filter_btn[data-range="${filterType}"]`).addClass("active");
  }

  const groupedData = {};
  const uniqueOrders = new Set();

  fullSalesData.forEach((item) => {
    const itemDate = new Date(item.dor);
    const filterStart = startDate ? new Date(startDate) : null;
    const filterEnd = endDate ? new Date(endDate) : null;
    if (filterEnd) filterEnd.setHours(23, 59, 59, 999);

    // Date range filter
    if (filterStart && itemDate < filterStart) return;
    if (filterEnd && itemDate > filterEnd) return;

    // Status filter
    if (statusFilter && item.order_status !== statusFilter) return;

    // Track unique order IDs for accurate total orders count
    if (item.idfr) {
      uniqueOrders.add(item.idfr);
    }

    const dateOnly = itemDate.toISOString().split("T")[0];
    const variantKey = item.vid || 0;
    const key = `${item.p_id}_${variantKey}_${dateOnly}`;
    const nop = parseInt(item.nop) || 0;
    const sellingPrice = parseFloat(item.selling_price) || 0;
    const lineTotal = nop * sellingPrice;

    if (!groupedData[key]) {
      groupedData[key] = { ...item };
      groupedData[key].nop = nop;
      groupedData[key].dor = dateOnly;
      groupedData[key].total_price = lineTotal;
    } else {
      groupedData[key].nop += nop;
      groupedData[key].total_price += lineTotal;
    }
  });

  const salesData = Object.values(groupedData);
  let totalQty = 0;
  let totalAmount = 0;
  let htmlContent = "";

  const defaultPlaceholder =
    "data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%2248%22%20height%3D%2248%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2048%2048%22%3E%3Crect%20fill%3D%22%23F1F5F9%22%20width%3D%2248%22%20height%3D%2248%22%20rx%3D%228%22%2F%3E%3Cpath%20d%3D%22M16%2032l6-8%205%206%207-10%206%2012H16z%22%20fill%3D%22%2394A3B8%22%2F%3E%3C%2Fsvg%3E";

  salesData.forEach((item, index) => {
    const dateObj = new Date(item.dor);
    const options = { day: "2-digit", month: "short", year: "numeric" };
    const formattedDate = !isNaN(dateObj)
      ? dateObj.toLocaleDateString("en-GB", options)
      : item.dor;
    const imgSrc = item.image_path
      ? imgurl + item.image_path
      : defaultPlaceholder;

    totalQty += item.nop || 0;
    totalAmount += item.total_price || 0;

    htmlContent += `
      <tr>
        <td>${index + 1}</td>
        <td class="product-info">
          <img src="${imgSrc}" class="product-img" alt="${item.name || "Product"}" onerror="this.src='${defaultPlaceholder}'">
          <div class="product-name-wrap">
            <span class="product-name-title">${item.name || "Unknown"}</span>
          </div>
        </td>
        <td><span class="variant-tag">${item.quantity || ""} ${item.unit || ""}</span></td>
        <td><span class="qty-box">${item.nop}</span></td>
        <td>${formattedDate}</td>
        <td class="sales-amount-val">₹ ${item.total_price.toFixed(2)}</td>
      </tr>`;
  });

  $(".sales_report_data").html(htmlContent);

  // Accurate KPI Calculations
  const totalOrdersCount =
    uniqueOrders.size > 0 ? uniqueOrders.size : salesData.length;
  const aovValue = totalOrdersCount > 0 ? totalAmount / totalOrdersCount : 0;

  // Format currency with Indian grouping: e.g. ₹ 1,21,302.35
  const formattedAmount = `₹ ${totalAmount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
  const formattedAov = `₹ ${aovValue.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

  // Update KPI Summary Badges
  $(".total_orders").text(totalOrdersCount);
  $(".total_item_qty").text(totalQty);
  $(".total_amount").text(formattedAmount);
  $(".avg_order_value").text(formattedAov);
  $("#salesRecordCount").text(`${salesData.length} Records`);

  // Update Table Footer Totals
  $("#footerTotalOrders").text(`${totalOrdersCount} Orders`);
  $("#footerTotalQty").text(`${totalQty} Items`);
  $("#footerTotalAmount").text(formattedAmount);

  const reportStoreName = typeof getActiveBrandName === "function" ? getActiveBrandName() : "Store";

  // Initialize DataTables with customized layout and export buttons
  $("#salesTable").DataTable({
    dom: '<"sales-table-actions"Bf><"sales-table-responsive"rt><"sales-table-pagination"lip>',
    buttons: [
      {
        extend: "excelHtml5",
        text: '<i class="bi bi-file-earmark-excel-fill"></i> Excel',
        className: "sales-btn-export sales-btn-excel",
        title: `${reportStoreName} - Sales Report`,
      },
      {
        extend: "csvHtml5",
        text: '<i class="bi bi-file-earmark-text-fill"></i> CSV',
        className: "sales-btn-export sales-btn-csv",
        title: `${reportStoreName} - Sales Report`,
      },
      {
        extend: "pdfHtml5",
        text: '<i class="bi bi-file-earmark-pdf-fill"></i> PDF',
        className: "sales-btn-export sales-btn-pdf",
        orientation: "landscape",
        pageSize: "A4",
        title: `${reportStoreName} - Sales Report`,
      },
      {
        extend: "print",
        text: '<i class="bi bi-printer-fill"></i> Print',
        className: "sales-btn-export sales-btn-print",
        title: `${reportStoreName} - Sales Report`,
      },
    ],
    responsive: true,
    pageLength: 25,
    lengthMenu: [
      [10, 25, 50, 100, -1],
      [10, 25, 50, 100, "All"],
    ],
    language: {
      search: "_INPUT_",
      searchPlaceholder: "Search sales report...",
      lengthMenu: "Show _MENU_ entries",
    },
  });
};

// Order status dropdown change handler
$("#orderStatusFilter").on("change", function () {
  renderSalesReport();
});
