const BANNER_PLACEHOLDER_IMAGE =
  "data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22600%22%20height%3D%22220%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20600%20220%22%3E%3Crect%20fill%3D%22%23F8FAFC%22%20stroke%3D%22%23CBD5E1%22%20stroke-width%3D%222%22%20stroke-dasharray%3D%226%204%22%20width%3D%22596%22%20height%3D%22216%22%20x%3D%222%22%20y%3D%222%22%20rx%3D%2210%22%2F%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%2394A3B8%22%20stroke-width%3D%222.5%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20transform%3D%22translate(276%2C%2050)%22%3E%3Crect%20x%3D%220%22%20y%3D%220%22%20width%3D%2248%22%20height%3D%2236%22%20rx%3D%226%22%2F%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%224%22%2F%3E%3Cpath%20d%3D%22M4%2032l12-11%208%207%2012-10%208%206%22%2F%3E%3C%2Fg%3E%3Ctext%20x%3D%22300%22%20y%3D%22135%22%20font-family%3D%22-apple-system%2C%20BlinkMacSystemFont%2C%20Segoe%20UI%2C%20Roboto%2C%20sans-serif%22%20font-size%3D%2214%22%20font-weight%3D%22700%22%20fill%3D%22%23475569%22%20text-anchor%3D%22middle%22%3EBanner%20Live%20Preview%3C%2Ftext%3E%3Ctext%20x%3D%22300%22%20y%3D%22160%22%20font-family%3D%22-apple-system%2C%20BlinkMacSystemFont%2C%20Segoe%20UI%2C%20Roboto%2C%20sans-serif%22%20font-size%3D%2212%22%20font-weight%3D%22500%22%20fill%3D%22%2394A3B8%22%20text-anchor%3D%22middle%22%3ESelect%20Banner%20Type%20%26amp%3B%20Upload%20Photo%3C%2Ftext%3E%3C%2Fsvg%3E";

// Target dimensions and aspect ratios per banner type
// Website banner: 3.1:1 ratio with 1920×620 Full HD resolution for razor-sharp visual clarity
// Mobile banners: 1080px Retina resolution so banners look crisp and vivid on all modern smartphones
const BANNER_DIMENSIONS = {
  website_bannner: {
    ratio: 2.4, // 2.4 : 1 (Recommended balanced ratio)
    ratioBadge: "2.4:1 Website",
    width: 1920,
    height: 800,
    minKB: 100,
    maxKB: 340,
    maxDim: 1920,
    label: "Website Hero Banner (2.4:1 Ratio - 1920×800 Full HD)",
  },
  main: {
    ratio: 1000 / 850, // 1000 : 850
    ratioBadge: "1000:850 Mobile",
    width: 1000,
    height: 850,
    minKB: 60,
    maxKB: 180,
    maxDim: 1000,
    label: "Mobile Main Banner (1000:850 Ratio)",
  },
  upper: {
    ratio: 3 / 1, // 3 : 1
    ratioBadge: "3:1 Upper",
    width: 1200,
    height: 400,
    minKB: 50,
    maxKB: 160,
    maxDim: 1200,
    label: "Upper Strip Banner (3:1 Ratio - 1200×400 HD)",
  },
  mid: {
    ratio: 1.6, // 1.6 : 1 (16:10)
    ratioBadge: "1.6:1 Mid",
    width: 1080,
    height: 675,
    minKB: 60,
    maxKB: 180,
    maxDim: 1080,
    label: "Mid Promo Banner (1.6:1 Ratio - 1080×675 HD)",
  },
  lower: {
    ratio: 1.6, // 1.6 : 1 (16:10)
    ratioBadge: "1.6:1 Lower",
    width: 1080,
    height: 675,
    minKB: 60,
    maxKB: 180,
    maxDim: 1080,
    label: "Lower Promo Banner (1.6:1 Ratio - 1080×675 HD)",
  },
  last: {
    ratio: 2 / 1, // 2 : 1
    ratioBadge: "2:1 Last",
    width: 1080,
    height: 540,
    minKB: 50,
    maxKB: 160,
    maxDim: 1080,
    label: "Last Combo Banner (2:1 Ratio - 1080×540 HD)",
  },
  category: {
    ratio: 2 / 1, // 2 : 1
    ratioBadge: "2:1 Category",
    width: 1080,
    height: 540,
    minKB: 50,
    maxKB: 160,
    maxDim: 1080,
    label: "Category Banner (2:1 Ratio - 1080×540 HD)",
  },
};

const FRUIT_MANDI_MAIN_BANNER_SPECS = {
  ratio: 1, // 1 : 1 Square
  ratioBadge: "1:1 Mobile",
  width: 1080,
  height: 1080,
  minKB: 60,
  maxKB: 200,
  maxDim: 1080,
  label: "Mobile Main Banner (1:1 Ratio - 1080×1080 Square)",
};

function isFruitMandiBannerClient() {
  return (
    typeof window.isFruitMandiClient === "function" &&
    window.isFruitMandiClient()
  );
}

function getBannerSpecs(type) {
  if (type === "main" && isFruitMandiBannerClient()) {
    return FRUIT_MANDI_MAIN_BANNER_SPECS;
  }
  return BANNER_DIMENSIONS[type] || BANNER_DIMENSIONS["website_bannner"];
}

// Toggle Banner Form visibility with smooth animation
function toggleBannerForm(forceOpen = null) {
  const formCard = $("#banner-form-card");
  const toggleBtn = $("#btn-toggle-add-banner");
  const toggleIcon = $("#btn-ban-toggle-icon");
  const toggleText = $("#btn-ban-toggle-text");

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
    toggleText.text("Add New Banner");
  }
}
window.toggleBannerForm = toggleBannerForm;

$(document).ready(function () {
  // Configure Fruit Mandi-only Banner Setup: remove Website Main Banner & Header Text Colour, keep Upper & Category Banner
  const ensureFruitMandiCategoryBannerOption = () => {
    if (isFruitMandiBannerClient()) {
      $(".banner-theme").remove();
      const $select = $("#banner_type");
      if ($select.length) {
        $select.find('option[value="website_bannner"]').remove();
        if ($select.val() === "website_bannner") {
          $select.val("");
          bannerType();
        } else if ($select.val() === "main") {
          bannerType();
        }
        if ($select.find('option[value="category"]').length === 0) {
          $select.append('<option value="category">Category Banner</option>');
        }
      }
      if (
        $("#result th").filter(function () {
          return $(this).text().trim() === "Header Text";
        }).length > 0
      ) {
        loadBanner();
      }
    }
  };
  ensureFruitMandiCategoryBannerOption();
  $(document).on("fruitmandi:ready", ensureFruitMandiCategoryBannerOption);

  // Variable to hold compressed and cropped image result
  let compressedImageData = null;
  let currentSelectedFile = null;

  // Interactive Cropper + Compressor for Banners
  function openBannerCropper(file) {
    if (!file) return;

    const bType = $("#banner_type").val();
    if (!bType) {
      Swal.fire({
        title: "Select Banner Type First",
        text: "Kripya pehle Banner Type select karein taaki sahi aspect ratio me crop ho sake.",
        icon: "warning",
        confirmButtonText: "OK",
      });
      $("#banner-image").val("");
      return;
    }

    const specs = getBannerSpecs(bType);

    if (typeof ImageCropperModal !== "undefined") {
      ImageCropperModal.open({
        file: file,
        targetRatio: specs.ratio,
        ratioBadgeText: specs.ratioBadge,
        autoCropArea: 1,
        minKB: specs.minKB || 50,
        maxKB: specs.maxKB || 200,
        maxDim: specs.maxDim || 1920,
        title: `Crop ${specs.label}`,
        onSave: function (result) {
          compressedImageData = result;
          currentSelectedFile = file;
          $("#preview-img").attr("src", result.base64);
          $(".banner-preview-box").addClass("has-image");
          $("#btn-recrop-banner").show();

          const origSize = file.size;
          let origText =
            origSize >= 1024 * 1024
              ? (origSize / (1024 * 1024)).toFixed(2) + " MB"
              : (origSize / 1024).toFixed(1) + " KB";

          $("#compression-info")
            .html(
              `✨ <b>Cropped & Compressed (HD):</b> ${origText} &rarr; <b>${result.sizeKB} KB</b> (${result.width}×${result.height}px) &nbsp;|&nbsp; 📐 <b>Ratio:</b> ${specs.ratioBadge}`,
            )
            .show();
        },
        onCancel: function () {
          if (!compressedImageData) {
            $("#banner-image").val("");
            $("#btn-recrop-banner").hide();
            $("#preview-img").attr("src", BANNER_PLACEHOLDER_IMAGE);
            $(".banner-preview-box").removeClass("has-image");
            $("#compression-info").hide().text("");
          }
        },
      });
    } else {
      // Fallback reader
      const reader = new FileReader();
      reader.onload = function (e) {
        $("#preview-img").attr("src", e.target.result);
        $(".banner-preview-box").addClass("has-image");
        compressedImageData = {
          base64: e.target.result,
          extension: file.name.split(".").pop().toLowerCase(),
        };
      };
      reader.readAsDataURL(file);
    }
  }

  // Image file select handler
  $("#banner-image").change(function () {
    const file = this.files && this.files[0];
    if (file) {
      openBannerCropper(file);
    } else {
      compressedImageData = null;
      currentSelectedFile = null;
      $("#btn-recrop-banner").hide();
      $("#compression-info").hide();
      $("#preview-img").attr("src", BANNER_PLACEHOLDER_IMAGE);
      $(".banner-preview-box").removeClass("has-image");
    }
  });

  // Re-crop button handler
  $("#btn-recrop-banner").click(function () {
    const file =
      ($("#banner-image")[0] &&
        $("#banner-image")[0].files &&
        $("#banner-image")[0].files[0]) ||
      currentSelectedFile;
    if (file) {
      openBannerCropper(file);
    }
  });

  window.reCropIfSelected = function () {
    const file =
      ($("#banner-image")[0] &&
        $("#banner-image")[0].files &&
        $("#banner-image")[0].files[0]) ||
      currentSelectedFile;
    if (file && compressedImageData) {
      openBannerCropper(file);
    }
  };

  // Reset form
  $("#reset-button").click(function () {
    $("#banner_type").val("");
    $("#category").val("");
    $("#sub-category").val("");
    $("#text-theme").val("light");
    $("#banner-image").val("");
    $("#preview-img").attr("src", BANNER_PLACEHOLDER_IMAGE);
    $(".banner-preview-box").removeClass("has-image");
    compressedImageData = null;
    currentSelectedFile = null;
    $("#btn-recrop-banner").hide();
    $("#compression-info").hide().text("");
    $("#banner-ratio-hint").hide().text("");
    bannerType();
  });

  // Submit form
  $("#banner-form").submit(function (e) {
    e.preventDefault();

    // Fetch input values
    const bannerTypeVal = $("#banner_type").val();
    const category = $("#category").val();
    const subCategory = $("#sub-category").val();
    const file = $("#banner-image")[0].files[0];

    if (!file || !compressedImageData) {
      errorAlert("Please select a banner image.");
      return;
    }

    const base64Image = compressedImageData.base64;
    const fileExtension = compressedImageData.extension || "jpg";

    let data = {
      type: "addBanner",
      bannerType: bannerTypeVal,
      base64Image: base64Image,
      fileExtension: fileExtension,
      device: "mobile",
    };

    if (
      bannerTypeVal == "main" ||
      bannerTypeVal == "website_bannner" ||
      bannerTypeVal == "category"
    ) {
      data.category = category || "";
      if (bannerTypeVal == "main" && !isFruitMandiBannerClient()) {
        data.textTheme = $("#text-theme").val() || "light";
      }
    } else {
      data.subCategory = subCategory || "";
    }

    const $submitBtn = $("#submit-button");
    const origBtnText = $submitBtn.text();
    $submitBtn.prop("disabled", true).text("Uploading...");

    $.ajax({
      url: apiurl,
      type: "POST",
      data: data,
      success: function (response) {
        $submitBtn.prop("disabled", false).text(origBtnText);
        if (response === "success") {
          successAlert("Banner successfully added");
          $("#reset-button").click();
          loadBanner();
          toggleBannerForm(false);
        } else {
          errorAlert("Error occurred while adding the banner: " + response);
        }
      },
      error: function (xhr, status, error) {
        console.error("Banner upload error:", xhr, status, error);
        $submitBtn.prop("disabled", false).text(origBtnText);
        errorAlert(
          "Error submitting data. Please ensure dashboard is open via http://localhost",
        );
      },
    });
  });
});

const updateBannerTheme = (select, id) => {
  $.ajax({
    url: apiurl,
    type: "POST",
    data: {
      type: "updateBanner",
      typeStatus: "text_theme",
      id: id,
      statusText: select.value,
    },
    success: function (response) {
      if (response === "success") {
        successAlert("Header text colour updated");
      } else {
        errorAlert("Could not update header text colour");
        loadBanner();
      }
    },
    error: function () {
      errorAlert("Could not update header text colour");
      loadBanner();
    },
  });
};

const loadBanner = () => {
  const showThemeCol = !isFruitMandiBannerClient();
  $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "loadBanner" },
    success: function (response) {
      if (response != null && response != "error") {
        let data = JSON.parse(response);
        $("#totalData").html(data.length);
        let html = `
                    <thead>
                            <tr>
                                <th>SN</th>
                                <th>Image</th>
                                <th>Type</th>
                                <th>Link With</th>
                                ${showThemeCol ? "<th>Header Text</th>" : ""}
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                    <tbody>
                    `;
        const typeLabels = {
          website_bannner: "Website Banner",
          main: "Mobile Main",
          upper: "Upper Strip",
          mid: "Mid Promo",
          lower: "Lower Promo",
          last: "Last Combo",
          category: "Category Banner",
        };

        data.forEach((item, index) => {
          let linkWith = "-";

          if (
            item.type === "main" ||
            item.type === "website_bannner" ||
            item.type === "category"
          ) {
            linkWith = item.category_name || "All Categories";
          } else if (item.type !== "last") {
            // If not main or banner, and not last, then use subcategory
            linkWith = item.subcategory_name || "All Subcategories";
          } else {
            linkWith = "General";
          }

          const typeName = typeLabels[item.type] || item.type || "-";

          html += `
                    <tr>
                            <td class="sl">${index + 1}</td>
                            <td class="bannerImg">
                              <div class="banner-table-img-wrap" title="Click to view full image" onclick="viewFullBannerImage('${imgurl + item.img_path}', '${typeName}')">
                                <img src="${imgurl + item.img_path}" alt="${typeName}" onerror="this.onerror=null;this.src=BANNER_PLACEHOLDER_IMAGE">
                                <div class="banner-table-img-zoom-hint"><i class="bi bi-arrows-fullscreen"></i></div>
                              </div>
                            </td>
                            <td><span class="banner-type-badge ${item.type}">${typeName}</span></td>
                            <td style="font-weight: 600; color: #1e293b;">${linkWith}</td>
                            ${
                              showThemeCol
                                ? `<td>${
                                    item.type === "main"
                                      ? `<select onchange="updateBannerTheme(this, '${item.b_id}')">
                                    <option value="light" ${item.text_theme !== "dark" ? "selected" : ""}>Light</option>
                                    <option value="dark" ${item.text_theme === "dark" ? "selected" : ""}>Dark</option>
                                  </select>`
                                      : "-"
                                  }</td>`
                                : ""
                            }
                            <td>
                                <label class="switch">
                                    <input type="checkbox" ${item.status == "true" ? "checked" : ""}
                                    onclick="handleCheckboxChange(this,'status','${item.b_id}')">
                                    <span class="slider"></span>
                                </label>
                            </td>
                            <td>
                                <button class="delete" title="Delete Banner" onclick="deleteBanber(${item.b_id})"><i class="bi bi-trash3"></i></button>
                            </td>
                        </tr>
                        `;
        });
        html += `</tbody>`;
        $("#result").html(html);
      } else {
        $("#result").html(
          `<tbody><tr><td colspan="${showThemeCol ? 7 : 6}" style="padding: 30px; color: #64748b; font-size: 14px;">No banners found</td></tr></tbody>`,
        );
      }
    },
  });
};

function handleCheckboxChange(checkbox, typeStatus, id) {
  const isChecked = checkbox.checked;
  console.log("type : ", typeStatus, id);
  Swal.fire({
    title: "Are you sure?",
    text: isChecked
      ? "You want to activate this Banner"
      : "You want to deactivate this Banner",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Yes",
    cancelButtonText: "No",
    customClass: {
      confirmButton: "custom-confirm-button-class",
      cancelButton: "custom-cancel-button-class",
    },
  }).then((result) => {
    if (result.isConfirmed) {
      let statusText = isChecked ? "true" : "false";
      $.ajax({
        url: apiurl,
        type: "POST",
        data: {
          type: "updateBanner",
          typeStatus: typeStatus,
          id: id,
          statusText: statusText,
        },
        success: function (response) {
          if (response != "error") {
            Swal.fire({
              title: "Success!",
              text: isChecked
                ? `Banner  activated successfully`
                : `Banner deactivated successfully`,
              icon: "success",
              timer: 1500,
              showConfirmButton: false,
            });
          } else {
            checkbox.checked = !isChecked;
          }
        },
      });
    } else {
      checkbox.checked = !isChecked;
    }
  });
}

const bannerType = () => {
  const bType = $("#banner_type").val();
  console.log(bType);

  if (bType) {
    const specs = getBannerSpecs(bType);
    $("#banner-ratio-hint").text(`Required: ${specs.label}`).show();
  } else {
    $("#banner-ratio-hint").hide();
  }

  $(".banner-theme").toggle(!isFruitMandiBannerClient() && bType == "main");

  if (bType == "main" || bType == "website_bannner" || bType == "category") {
    $(".banner-subcategory").hide();
    $(".banner-category").show();
  } else if (bType == "last") {
    $(".banner-subcategory").hide();
    $(".banner-category").hide();
  } else {
    $(".banner-subcategory").show();
    $(".banner-category").hide();
  }

  if (typeof window.reCropIfSelected === "function") {
    window.reCropIfSelected();
  }
};

const loadCategoryList = () => {
  $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "loadCategory" },
    success: function (response) {
      if (response != null || response != "error") {
        let data = JSON.parse(response);

        let categoryList =
          ' <option value="" selected disabled hidden>Select Category</option>';
        data.forEach((item, index) => {
          categoryList += `
                            <option value="${item.id}">${item.name}</option>
                            `;
        });
        $("#category").html(categoryList);
      }
    },
  });
};

const loadSubCategoryList = () => {
  let categoryid = $("#category").val();

  $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "loadSubCategory" },
    success: function (response) {
      console.log(response);
      if (response != null && response != "error") {
        let data = JSON.parse(response);
        let subCategoryList =
          ' <option value="" selected disabled hidden>Select Sub Category</option>';
        data.forEach((item, index) => {
          subCategoryList += `
                        <option value="${item.id}">${item.name}</option>
                        `;
        });
        $("#sub-category").html(subCategoryList);
      } else {
        $("#sub-category").html(`
                        <option value="" selected disabled hidden>no data found</option>
                        `);
      }
    },
  });
};

const deleteBanber = async (b_id) => {
  const result = await showConfirmationDialog("you want to delete");
  if (result) {
    $.ajax({
      url: apiurl,
      type: "POST",
      data: { type: "deleteBanber", b_id: b_id },
      success: function (response) {
        if (response != "error" && response != "null") {
          successAlert("Successfully Deleted");
          loadBanner();
        } else {
          errorAlert("Something went wromg");
        }
      },
    });
  }
};

// Live table search filtering
$(document).on("input keyup", "#search-input", function () {
  let searchText = ($(this).val() || "").trim().toLowerCase();
  $("#result tbody tr").each(function () {
    let rowText = $(this).text().toLowerCase();
    $(this).toggle(rowText.indexOf(searchText) > -1);
  });
});

$(document).on("click", "#search-button", function () {
  let searchText = ($("#search-input").val() || "").trim().toLowerCase();
  $("#result tbody tr").each(function () {
    let rowText = $(this).text().toLowerCase();
    $(this).toggle(rowText.indexOf(searchText) > -1);
  });
});

// Full banner image preview modal with dedicated header and clean close button
window.viewFullBannerImage = function (imgSrc, title) {
  if (!imgSrc || imgSrc.includes("BANNER_PLACEHOLDER_IMAGE")) return;
  if (typeof Swal !== "undefined") {
    Swal.fire({
      html: `
        <div class="banner-modal-content">
          <div class="banner-modal-header">
            <div class="banner-modal-title">
              <i class="bi bi-image"></i>
              <span>${title || "Banner Preview"}</span>
            </div>
            <button type="button" class="banner-modal-close-btn" onclick="Swal.close()" title="Close">
              <i class="bi bi-x-lg"></i>
            </button>
          </div>
          <div class="banner-modal-body">
            <img src="${imgSrc}" alt="${title || "Banner"}" class="banner-modal-img" />
          </div>
        </div>
      `,
      showCloseButton: false,
      showConfirmButton: false,
      padding: 0,
      width: "auto",
      background: "transparent",
      customClass: {
        popup: "banner-custom-modal-popup",
      },
    });
  }
};
