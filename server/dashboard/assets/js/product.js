// Image upload and preview (Unified Single or Multiple via #product-image)
const MAX_EXTRA_IMAGES = 4; // Primary ke alawa maximum 4 extra gallery photos allowed
let singleImageName = "";
let imageExtension = "";
let singleImageCompressedData = null;
let imageFiles = []; // Array to hold additional file data
let isReplacingPrimary = false;

function updateProductImageStatus() {
  const statusEl = document.getElementById("prod-file-status");
  const fileInput = document.getElementById("product-image");
  const inputGroup = document.querySelector(".prod-file-input-group");
  if (!statusEl) return;

  if (!singleImageName) {
    statusEl.innerHTML = `Select 1 primary photo (up to ${MAX_EXTRA_IMAGES} extra gallery photos allowed).`;
    statusEl.style.color = "#64748b";
    if (fileInput) fileInput.disabled = false;
    if (inputGroup) inputGroup.classList.remove("disabled");
  } else {
    const extraCount = imageFiles.length;
    if (extraCount >= MAX_EXTRA_IMAGES) {
      statusEl.innerHTML = `✅ <b>1 Primary Photo</b> + <b>${extraCount} Extra Photos</b> <br><span style="display:inline-block; margin-top:4px; color:#b91c1c; font-weight:700; background:#fee2e2; padding:2px 8px; border-radius:4px;"><i class="bi bi-lock-fill"></i> Limit Reached (Max ${MAX_EXTRA_IMAGES} Extra)</span>`;
      statusEl.style.color = "#047857";
      if (fileInput) fileInput.disabled = true;
      if (inputGroup) inputGroup.classList.add("disabled");
    } else {
      const remaining = MAX_EXTRA_IMAGES - extraCount;
      statusEl.innerHTML = `✅ <b>1 Primary Photo</b> + <b>${extraCount} Extra Photo${extraCount === 1 ? "" : "s"}</b> attached (${remaining} slot${remaining === 1 ? "" : "s"} left).`;
      statusEl.style.color = "#047857";
      if (fileInput) fileInput.disabled = false;
      if (inputGroup) inputGroup.classList.remove("disabled");
    }
  }
}

function setPrimaryImage(result, file) {
  singleImageCompressedData = result;
  singleImageName = result.base64;
  imageExtension = "jpg";
  $("#preview-img").attr("src", result.base64);
  $("#product-crop-badge")
    .html(`✨ <b>1:1 Cropped:</b> ${result.sizeKB} KB`)
    .show();
  $("#prod-primary-overlay").show();
  $("#prod-primary-tag").show();
  updateProductImageStatus();
  renderExtraImageThumbnails();
}

function addExtraGalleryImage(result, file) {
  if (imageFiles.length >= MAX_EXTRA_IMAGES) {
    return false;
  }
  const cleanName =
    (file && file.name ? file.name : "image").replace(/\.[^/.]+$/, "") + ".jpg";
  imageFiles.push({
    name: cleanName,
    data: result.base64,
    imgExtentsion: "jpg",
    sizeKB: result.sizeKB,
  });
  return true;
}

function renderExtraImageThumbnails() {
  const container = document.getElementById("multiple-image-preview");
  if (!container) return;
  container.innerHTML = "";

  // Strictly enforce max 4 extra images in imageFiles
  if (imageFiles.length > MAX_EXTRA_IMAGES) {
    imageFiles = imageFiles.slice(0, MAX_EXTRA_IMAGES);
  }

  imageFiles.forEach((img, idx) => {
    const item = document.createElement("div");
    item.className = "mip";
    item.innerHTML = `
      <img src="${img.data}" alt="Gallery ${idx + 1}">
      <span class="mip-tag">Extra #${idx + 1}</span>
      <button type="button" class="delete-icon" title="Delete image" onclick="deleteExtraImage(${idx})">&times;</button>
      <button type="button" class="mip-make-primary-btn" title="Make Primary Image" onclick="makeExtraPrimary(${idx})">
        <i class="bi bi-star"></i> Set Main
      </button>
    `;
    container.appendChild(item);
  });

  // ONLY render "+ Add Photo" tile when primary is set AND extra photos count is STRICTLY LESS than 4
  if (singleImageName && imageFiles.length < MAX_EXTRA_IMAGES) {
    const remaining = MAX_EXTRA_IMAGES - imageFiles.length;
    const addTile = document.createElement("div");
    addTile.className = "prod-add-extra-tile";
    addTile.title = `Click to add extra gallery photo (${remaining} slot${remaining === 1 ? "" : "s"} left)`;
    addTile.innerHTML = `
      <i class="bi bi-plus-lg"></i>
      <span>+ Add Photo</span>
    `;
    addTile.addEventListener("click", function () {
      if (imageFiles.length >= MAX_EXTRA_IMAGES) {
        alert(
          `Primary ke alawa maximum ${MAX_EXTRA_IMAGES} extra gallery photos hi allowed hain.`,
        );
        return;
      }
      isReplacingPrimary = false;
      const fInput = document.getElementById("product-image");
      if (fInput) {
        fInput.disabled = false;
        fInput.click();
      }
    });
    container.appendChild(addTile);
  }

  updateProductImageStatus();
}

window.deleteExtraImage = function (idx) {
  if (idx >= 0 && idx < imageFiles.length) {
    imageFiles.splice(idx, 1);
    const fileInput = document.getElementById("product-image");
    if (fileInput) fileInput.disabled = false;
    const inputGroup = document.querySelector(".prod-file-input-group");
    if (inputGroup) inputGroup.classList.remove("disabled");
    renderExtraImageThumbnails();
  }
};

window.makeExtraPrimary = function (idx) {
  if (idx < 0 || idx >= imageFiles.length) return;
  const currentPrimaryData = singleImageName;
  const targetExtra = imageFiles[idx];

  // Set selected extra as new primary
  singleImageName = targetExtra.data;
  imageExtension = targetExtra.imgExtentsion || "jpg";
  $("#preview-img").attr("src", targetExtra.data);
  $("#product-crop-badge")
    .html(`✨ <b>Primary:</b> ${targetExtra.sizeKB || "40.0"} KB`)
    .show();

  // Move old primary into extra images in place of the promoted one
  if (currentPrimaryData) {
    targetExtra.data = currentPrimaryData;
    targetExtra.imgExtentsion = "jpg";
  } else {
    imageFiles.splice(idx, 1);
  }
  renderExtraImageThumbnails();
};

function handleProductImagesUpload(files) {
  files = Array.from(files || []);
  if (!files.length) return;

  // Case 1: User explicitly requested to replace the Primary Image
  if (isReplacingPrimary) {
    isReplacingPrimary = false;
    const file = files[0];
    if (typeof ImageCropperModal !== "undefined") {
      ImageCropperModal.open({
        file: file,
        targetRatio: 1,
        minKB: 20,
        maxKB: 50,
        title: "Change Primary Product Image (1:1 Ratio)",
        onSave: function (result) {
          setPrimaryImage(result, file);
        },
      });
    } else {
      const reader = new FileReader();
      reader.onload = function (e) {
        singleImageName = e.target.result;
        imageExtension = file.name.split(".").pop().toLowerCase();
        $("#preview-img").attr("src", e.target.result);
        updateProductImageStatus();
      };
      reader.readAsDataURL(file);
    }
    return;
  }

  // Case 2: No Primary Image set yet
  if (!singleImageName) {
    if (files.length === 1) {
      if (typeof ImageCropperModal !== "undefined") {
        ImageCropperModal.open({
          file: files[0],
          targetRatio: 1,
          minKB: 20,
          maxKB: 50,
          title: "Crop Primary Product Image (1:1 Ratio)",
          onSave: function (result) {
            setPrimaryImage(result, files[0]);
          },
          onCancel: function () {
            if (!singleImageName) {
              $("#preview-img").attr("src", "https://placehold.co/500x500");
              $("#product-crop-badge").hide().text("");
              $("#prod-primary-overlay").hide();
              $("#prod-primary-tag").hide();
              updateProductImageStatus();
            }
          },
        });
      } else {
        const reader = new FileReader();
        reader.onload = function (e) {
          singleImageName = e.target.result;
          imageExtension = files[0].name.split(".").pop().toLowerCase();
          $("#preview-img").attr("src", e.target.result);
          updateProductImageStatus();
        };
        reader.readAsDataURL(files[0]);
      }
    } else {
      // Multiple files selected at once on initial upload:
      // Index 0 -> Primary
      // Index 1..MAX_EXTRA_IMAGES -> Extra Gallery Photos
      const allowedExtraCount = MAX_EXTRA_IMAGES;
      if (files.length - 1 > allowedExtraCount) {
        alert(
          `You selected ${files.length} images. First image will be Primary, and next ${allowedExtraCount} will be Extra gallery images. Remaining will be skipped.`,
        );
        files = files.slice(0, allowedExtraCount + 1);
      }

      if (typeof ImageCropperModal !== "undefined") {
        ImageCropperModal.openQueue({
          files: files,
          targetRatio: 1,
          minKB: 20,
          maxKB: 50,
          onSaveEach: function (result, file, index, total) {
            if (index === 0) {
              setPrimaryImage(result, file);
            } else {
              addExtraGalleryImage(result, file);
            }
          },
          onComplete: function () {
            renderExtraImageThumbnails();
          },
        });
      } else {
        files.forEach((file, index) => {
          const reader = new FileReader();
          reader.onload = function (e) {
            if (index === 0) {
              singleImageName = e.target.result;
              imageExtension = file.name.split(".").pop().toLowerCase();
              $("#preview-img").attr("src", e.target.result);
            } else {
              imageFiles.push({
                name: file.name,
                data: e.target.result,
                imgExtentsion: file.name.split(".").pop().toLowerCase(),
              });
            }
            if (index === files.length - 1) {
              renderExtraImageThumbnails();
            }
          };
          reader.readAsDataURL(file);
        });
      }
    }
    return;
  }

  // Case 3: Primary Image is ALREADY SET!
  // Any newly selected file(s) are EXTRA GALLERY PHOTOS!
  const remainingSlots = MAX_EXTRA_IMAGES - imageFiles.length;
  if (remainingSlots <= 0) {
    alert(`Maximum limit of ${MAX_EXTRA_IMAGES} extra gallery images reached.`);
    return;
  }
  if (files.length > remainingSlots) {
    alert(
      `Only ${remainingSlots} more extra image(s) allowed. Selecting first ${remainingSlots}.`,
    );
    files = files.slice(0, remainingSlots);
  }

  if (typeof ImageCropperModal !== "undefined") {
    ImageCropperModal.openQueue({
      files: files,
      targetRatio: 1,
      minKB: 20,
      maxKB: 50,
      onSaveEach: function (result, file, index, total) {
        addExtraGalleryImage(result, file);
      },
      onComplete: function () {
        renderExtraImageThumbnails();
      },
    });
  } else {
    files.forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = function (e) {
        imageFiles.push({
          name: file.name,
          data: e.target.result,
          imgExtentsion: file.name.split(".").pop().toLowerCase(),
        });
        if (index === files.length - 1) {
          renderExtraImageThumbnails();
        }
      };
      reader.readAsDataURL(file);
    });
  }
}

// Block file picker click if max extra images limit is reached
$(document).on("click", "#product-image", function (e) {
  if (isReplacingPrimary) {
    return;
  }
  if (singleImageName && imageFiles.length >= MAX_EXTRA_IMAGES) {
    e.preventDefault();
    alert(
      `Primary ke alawa maximum ${MAX_EXTRA_IMAGES} extra photos hi allowed hain. Agar koi nayi image add karni ho to pehle kisi extra image ko delete (×) karein.`,
    );
    return false;
  }
});

$("#product-image").on("change", function () {
  const files = Array.from(this.files || []);
  if (!files.length) return;
  this.value = ""; // Clear file input value immediately so re-selecting same file triggers change
  handleProductImagesUpload(files);
});

// Click handler for "Change Primary Image" button
$(document).on("click", "#btn-change-primary", function (e) {
  e.preventDefault();
  isReplacingPrimary = true;
  const fInput = document.getElementById("product-image");
  if (fInput) {
    fInput.disabled = false;
    fInput.click();
  }
});

// Toggle Add Product form hide/show smoothly (Screenshot 2 Button)
function toggleProductForm(forceOpen = null) {
  const formCard = $("#prod-form-card");
  const toggleBtn = $("#btn-toggle-add-product");
  const toggleIcon = $("#btn-toggle-icon");
  const toggleText = $("#btn-toggle-text");

  const isCurrentlyOpen = formCard.is(":visible");
  const shouldOpen = forceOpen !== null ? forceOpen : !isCurrentlyOpen;

  if (shouldOpen) {
    // EXPAND (Smooth slide down)
    formCard.slideDown(280, function () {
      formCard.css("overflow", "visible");
    });
    toggleBtn.addClass("is-open");
    toggleIcon.attr("class", "bi bi-dash-circle-fill");
    toggleText.text("Close Form");
  } else {
    // COLLAPSE (Smooth slide up)
    formCard.slideUp(280);
    toggleBtn.removeClass("is-open");
    toggleIcon.attr("class", "bi bi-plus-circle-fill");
    toggleText.text("Add New Product");
  }
}

window.toggleProductForm = toggleProductForm;

// Highlights & Information Section State & Controls (Mirror of Variant Pattern)
let highlightData = [];
let informationData = [];

function openSpecsSection() {
  const $card = $("#prod-specs-subcard");
  const $center = $("#specs-center-view");
  const $active = $("#specs-active-content");

  $center.addClass("fade-out");
  setTimeout(() => {
    $center.hide().removeClass("fade-out");
    $card.addClass("is-open");
    $active.show();
    requestAnimationFrame(() => {
      $active.addClass("fade-in");
      setTimeout(() => {
        $("#input-hl-title").focus();
      }, 50);
    });
  }, 120);
}

function closeSpecsSection() {
  const $card = $("#prod-specs-subcard");
  const $center = $("#specs-center-view");
  const $active = $("#specs-active-content");

  $active.removeClass("fade-in");
  setTimeout(() => {
    $active.hide();
    $card.removeClass("is-open");
    $center.show();
    requestAnimationFrame(() => {
      $center.removeClass("fade-out");
      updateSpecsCenterBtn();
    });
  }, 120);
}

function updateSpecsCenterBtn() {
  const total = (highlightData?.length || 0) + (informationData?.length || 0);
  if (total > 0) {
    $("#open-specs-btn").html(
      `<i class="bi bi-card-checklist"></i> View / Manage Highlights & Info (${total} Added)`,
    );
    $("#specs-center-sub").text(
      `${highlightData.length} highlight(s), ${informationData.length} info item(s) configured. Click to manage.`,
    );
  } else {
    $("#open-specs-btn").html(
      `<i class="bi bi-plus-circle-fill"></i> Add Highlights & Info`,
    );
    $("#specs-center-sub").text(
      `For product origin, freshness, storage & shelf life (Optional)`,
    );
  }
}

function addHighlightChip() {
  const title = $("#input-hl-title").val().trim();
  const desc = $("#input-hl-desc").val().trim();
  if (!title && !desc) {
    $("#input-hl-title").focus();
    return;
  }
  highlightData.push({
    id: "hl_" + Date.now() + Math.random().toString(36).substr(2, 4),
    htitle: title,
    hdescription: desc,
  });
  $("#input-hl-title").val("");
  $("#input-hl-desc").val("");
  renderSpecsChips();
  updateSpecsCenterBtn();
  $("#input-hl-title").focus();
}

function deleteHighlightChip(id) {
  highlightData = highlightData.filter(
    (item) => String(item.id) !== String(id),
  );
  renderSpecsChips();
  updateSpecsCenterBtn();
}

function addInfoChip() {
  const title = $("#input-info-title").val().trim();
  const desc = $("#input-info-desc").val().trim();
  if (!title && !desc) {
    $("#input-info-title").focus();
    return;
  }
  informationData.push({
    id: "info_" + Date.now() + Math.random().toString(36).substr(2, 4),
    ititle: title,
    idescription: desc,
  });
  $("#input-info-title").val("");
  $("#input-info-desc").val("");
  renderSpecsChips();
  updateSpecsCenterBtn();
  $("#input-info-title").focus();
}

function deleteInfoChip(id) {
  informationData = informationData.filter(
    (item) => String(item.id) !== String(id),
  );
  renderSpecsChips();
  updateSpecsCenterBtn();
}

function renderSpecsChips() {
  const $bar = $("#specs-chips-bar");
  const $list = $("#specs-chips-list");
  $list.empty();

  const total = (highlightData?.length || 0) + (informationData?.length || 0);
  if (total === 0) {
    $bar.hide();
    return;
  }
  $bar.show();

  if (Array.isArray(highlightData)) {
    highlightData.forEach((h) => {
      $list.append(`
        <div class="prod-spec-chip hl-chip" title="${h.htitle}: ${h.hdescription}">
          <span class="prod-chip-tag"><i class="bi bi-stars"></i> ${h.htitle || "Highlight"}:</span>
          <span class="prod-chip-desc">${h.hdescription || ""}</span>
          <button type="button" class="prod-chip-del" onclick="deleteHighlightChip('${h.id}')" title="Delete highlight">
            <i class="bi bi-x"></i>
          </button>
        </div>
      `);
    });
  }

  if (Array.isArray(informationData)) {
    informationData.forEach((info) => {
      $list.append(`
        <div class="prod-spec-chip info-chip" title="${info.ititle}: ${info.idescription}">
          <span class="prod-chip-tag"><i class="bi bi-info-circle"></i> ${info.ititle || "Info"}:</span>
          <span class="prod-chip-desc">${info.idescription || ""}</span>
          <button type="button" class="prod-chip-del" onclick="deleteInfoChip('${info.id}')" title="Delete info">
            <i class="bi bi-x"></i>
          </button>
        </div>
      `);
    });
  }
}

// Data collection for Submit & Preview (Includes any unsaved active input text)
function collectHighlightsData() {
  const list = Array.isArray(highlightData)
    ? highlightData.map((h) => ({
        htitle: h.htitle,
        hdescription: h.hdescription,
      }))
    : [];
  const activeTitle = $("#input-hl-title").val()?.trim() || "";
  const activeDesc = $("#input-hl-desc").val()?.trim() || "";
  if (activeTitle || activeDesc) {
    list.push({ htitle: activeTitle, hdescription: activeDesc });
  }
  return list;
}

function collectInformationData() {
  const list = Array.isArray(informationData)
    ? informationData.map((info) => ({
        ititle: info.ititle,
        idescription: info.idescription,
      }))
    : [];
  const activeTitle = $("#input-info-title").val()?.trim() || "";
  const activeDesc = $("#input-info-desc").val()?.trim() || "";
  if (activeTitle || activeDesc) {
    list.push({ ititle: activeTitle, idescription: activeDesc });
  }
  return list;
}

$(document).on("keydown", "#input-hl-desc, #input-hl-title", function (e) {
  if (e.key === "Enter") {
    e.preventDefault();
    addHighlightChip();
  }
});

$(document).on("keydown", "#input-info-desc, #input-info-title", function (e) {
  if (e.key === "Enter") {
    e.preventDefault();
    addInfoChip();
  }
});

window.openSpecsSection = openSpecsSection;
window.closeSpecsSection = closeSpecsSection;
window.updateSpecsCenterBtn = updateSpecsCenterBtn;
window.addHighlightChip = addHighlightChip;
window.deleteHighlightChip = deleteHighlightChip;
window.addInfoChip = addInfoChip;
window.deleteInfoChip = deleteInfoChip;
window.renderSpecsChips = renderSpecsChips;
window.collectHighlightsData = collectHighlightsData;
window.collectInformationData = collectInformationData;

// Product Details Full Verification Preview Modal
function openProductPreview() {
  const name = $("#product-name").val() ? $("#product-name").val().trim() : "";
  const catText =
    $("#category option:selected").val() &&
    $("#category option:selected").val() !== ""
      ? $("#category option:selected").text().trim()
      : "General";
  const subCatText =
    $("#sub-category option:selected").val() &&
    $("#sub-category option:selected").val() !== ""
      ? $("#sub-category option:selected").text().trim()
      : "";

  const mrp = parseFloat($("#mrp").val()) || 0;
  const sp = parseFloat($("#selling-price").val()) || 0;
  const pp = parseFloat($("#purchase-price").val()) || 0;
  const qty = $("#quantity").val() ? $("#quantity").val().trim() : "";
  const unit = $("#unit").val() ? $("#unit").val().trim() : "";
  const stock = $("#stock").val() ? $("#stock").val().trim() : "0";

  // Image source: primary image or fallback preview
  let mainImg =
    singleImageName ||
    (singleImageCompressedData ? singleImageCompressedData.base64 : "");
  if (!mainImg) {
    const previewSrc = $("#preview-img").attr("src");
    if (previewSrc && !previewSrc.includes("placehold.co")) {
      mainImg = previewSrc;
    }
  }
  const displayImg =
    mainImg || "https://placehold.co/500x500?text=No+Product+Image";

  // Discount calculation
  let discountBadge = "";
  if (mrp > sp && mrp > 0) {
    const discPct = Math.round(((mrp - sp) / mrp) * 100);
    discountBadge = `<span class="prod-pv-discount-pill">${discPct}% OFF</span>`;
  }

  // Margin calculation
  let marginText = "";
  if (sp > 0 && pp > 0) {
    const marginVal = (sp - pp).toFixed(2);
    marginText = `<span class="prod-pv-cost-info">Cost: ₹${pp} • Est. Margin: <b style="color: #047857;">+₹${marginVal}</b></span>`;
  } else if (pp > 0) {
    marginText = `<span class="prod-pv-cost-info">Cost: ₹${pp}</span>`;
  }

  // Extra images thumbnails
  let galleryHtml = "";
  if (Array.isArray(imageFiles) && imageFiles.length > 0) {
    galleryHtml = `<div class="prod-pv-gallery">`;
    imageFiles.forEach((img, idx) => {
      galleryHtml += `<img src="${img.data}" class="prod-pv-thumb" alt="Extra Photo ${idx + 1}" title="Gallery Photo ${idx + 1}" />`;
    });
    galleryHtml += `</div>`;
  }

  // Variants list
  let variantsHtml = "";
  if (Array.isArray(varientData) && varientData.length > 0) {
    variantsHtml = `
      <div>
        <div class="prod-pv-sec-title"><i class="bi bi-layers-fill"></i> Available Variants (${varientData.length})</div>
        <div class="prod-pv-variants-grid">
    `;
    varientData.forEach((v) => {
      variantsHtml += `
        <div class="prod-pv-var-pill">
          <b>${v.quantity} ${v.unit}</b> • ₹${v.sellingPrice || v.mrp || 0} 
          <span style="color:#64748b; font-size:11px;">(MRP: ₹${v.mrp || 0}, Stock: ${v.stock || 0})</span>
        </div>
      `;
    });
    variantsHtml += `</div></div>`;
  }

  // Dynamically collected Highlights list
  const activeHighlights = collectHighlightsData();
  let highlightsHtml = "";
  if (activeHighlights.length > 0) {
    highlightsHtml = `
      <div>
        <div class="prod-pv-sec-title"><i class="bi bi-stars"></i> Product Highlights (${activeHighlights.length})</div>
        <ul class="prod-pv-list">
    `;
    activeHighlights.forEach((h) => {
      highlightsHtml += `<li><b>${h.htitle || "Highlight"}:</b> ${h.hdescription}</li>`;
    });
    highlightsHtml += `</ul></div>`;
  }

  // Dynamically collected Information list
  const activeInfo = collectInformationData();
  let infoHtml = "";
  if (activeInfo.length > 0) {
    infoHtml = `
      <div>
        <div class="prod-pv-sec-title"><i class="bi bi-info-circle"></i> Product Information (${activeInfo.length})</div>
        <ul class="prod-pv-list">
    `;
    activeInfo.forEach((info) => {
      infoHtml += `<li><b>${info.ititle || "Info"}:</b> ${info.idescription}</li>`;
    });
    infoHtml += `</ul></div>`;
  }

  // Missing essential fields warning
  let warningsHtml = "";
  const missing = [];
  if (!name) missing.push("Product Name");
  if (!sp) missing.push("Selling Price");
  if (!mrp) missing.push("MRP");
  if (!catText || catText === "General") missing.push("Category");
  if (!displayImg || displayImg.includes("placehold.co"))
    missing.push("Product Image");

  if (missing.length > 0) {
    warningsHtml = `
      <div style="background:#fffbeb; border:1px solid #fef3c7; color:#92400e; padding:10px 14px; border-radius:8px; margin-bottom:16px; font-size:12.5px; display:flex; align-items:center; gap:8px;">
        <i class="bi bi-exclamation-triangle-fill" style="font-size:16px; color:#f59e0b; flex-shrink:0;"></i>
        <span><b>Notice:</b> The following required fields are not filled yet: <b>${missing.join(", ")}</b>.</span>
      </div>
    `;
  }

  const modalContent = `
    ${warningsHtml}
    <div class="prod-pv-container">
      <div class="prod-pv-left">
        <div class="prod-pv-img-box">
          <img src="${displayImg}" alt="Primary Product Photo" />
        </div>
        ${galleryHtml}
        <div style="margin-top: 14px; font-size: 12px; color: #64748b; background: #f8fafc; border: 1px solid #e2e8f0; padding: 8px 12px; border-radius: 6px; text-align: center;">
          <i class="bi bi-box-seam"></i> Available Stock: <b style="color: #0f172a;">${stock} units</b>
          ${qty && unit ? `<br><span style="color:#047857; font-weight:600;">Pack: ${qty} ${unit}</span>` : ""}
        </div>
      </div>

      <div class="prod-pv-right">
        <div class="prod-pv-breadcrumbs">
          <span class="prod-pv-chip">${catText}</span>
          ${subCatText ? `<i class="bi bi-chevron-right" style="font-size:10px; color:#94a3b8;"></i><span class="prod-pv-chip">${subCatText}</span>` : ""}
        </div>

        <h3 class="prod-pv-title">${name || '<span style="color:#94a3b8; font-style:italic;">Untitled Product</span>'}</h3>

        <div class="prod-pv-price-card">
          <div style="display:flex; align-items:baseline; gap:8px;">
            <span class="prod-pv-main-price">₹${sp > 0 ? sp : "--"}</span>
            ${mrp > 0 ? `<span class="prod-pv-mrp">MRP ₹${mrp}</span>` : ""}
            ${discountBadge}
          </div>
          <div>${marginText}</div>
        </div>

        ${variantsHtml}
        ${highlightsHtml}
        ${infoHtml}
      </div>
    </div>
  `;

  $("#product-preview-modal-body").html(modalContent);
  $("#product-preview-modal").css("display", "flex").hide().fadeIn(180);
  $("body").css("overflow", "hidden");
}

function closeProductPreview() {
  $("#product-preview-modal").fadeOut(150, function () {
    $(this).css("display", "none");
    $("body").css("overflow", "auto");
  });
}

function confirmAndSubmitProduct() {
  closeProductPreview();
  setTimeout(() => {
    $("#product-form").submit();
  }, 160);
}

window.openProductPreview = openProductPreview;
window.closeProductPreview = closeProductPreview;
window.confirmAndSubmitProduct = confirmAndSubmitProduct;

//  add more multiple images
const fileInput2 = document.getElementById("add-product-images");
const imagePreviewContainer2 = document.getElementById(
  "add-multiple-image-preview",
);
let imageFiles2 = []; // Array to hold file data

fileInput2.addEventListener("change", (event) => {
  if (!fileInput2 || !imagePreviewContainer2) {
    console.error("File input or image preview container not found!");
    return;
  }
  const files = Array.from(event.target.files);
  if (!files.length) return;

  if (typeof ImageCropperModal !== "undefined") {
    ImageCropperModal.openQueue({
      files: files,
      targetRatio: 1,
      minKB: 20,
      maxKB: 50,
      onSaveEach: function (result, file, index, total) {
        const cleanName =
          (file.name || "image").replace(/\.[^/.]+$/, "") + ".jpg";
        imageFiles2.push({
          name: cleanName,
          data: result.base64,
          imgExtentsion: "jpg",
        });

        const imageElement = document.createElement("div");
        imageElement.classList.add("mip");
        imageElement.innerHTML = `
                    <div class="mip" style="position: relative;">
                        <img src="${result.base64}" alt="Preview">
                        <span style="display:block; font-size:10px; color:#16a34a; font-weight:700; text-align:center;">${result.sizeKB} KB</span>
                        <button type="button" class="delete-icon" title="Delete">&times;</button>
                    </div>
                `;
        imagePreviewContainer2.appendChild(imageElement);

        const deleteButton = imageElement.querySelector(".delete-icon");
        deleteButton.addEventListener("click", () => {
          imageElement.remove();
          imageFiles2 = imageFiles2.filter((img) => img.data !== result.base64);
          if (typeof updateGalleryStagedUI === "function")
            updateGalleryStagedUI();
        });
      },
      onComplete: function () {
        fileInput2.value = "";
        if (typeof updateGalleryStagedUI === "function")
          updateGalleryStagedUI();
      },
    });
  } else {
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64 = e.target.result;
        imageFiles2.push({
          name: file.name,
          data: base64,
          imgExtentsion: file.name.split(".").pop().toLowerCase(),
        });
        const imageElement = document.createElement("div");
        imageElement.classList.add("mip");
        imageElement.innerHTML = `
                    <div class="mip">
                        <img src="${base64}" alt="Preview">
                        <button class="delete-icon" title="Delete">&times;</button>
                    </div>
                `;
        imagePreviewContainer2.appendChild(imageElement);
        const deleteButton = imageElement.querySelector(".delete-icon");
        deleteButton.addEventListener("click", () => {
          imageElement.remove();
          imageFiles2 = imageFiles2.filter((img) => img.data !== base64);
          if (typeof updateGalleryStagedUI === "function")
            updateGalleryStagedUI();
        });
        if (typeof updateGalleryStagedUI === "function")
          updateGalleryStagedUI();
      };
      reader.readAsDataURL(file);
    });
    fileInput2.value = "";
  }
});

// Variant Section Controls in Add Product
function openVariantSection() {
  const $card = $("#prod-variant-subcard");
  const $center = $("#variant-center-view");
  const $active = $("#variant-active-content");

  $center.addClass("fade-out");
  setTimeout(() => {
    $center.hide().removeClass("fade-out");
    $card.addClass("is-open");
    $active.show();
    requestAnimationFrame(() => {
      $active.addClass("fade-in");
      setTimeout(() => {
        $("#vquantity").focus();
      }, 50);
    });
  }, 120);
}

function closeVariantSection() {
  const $card = $("#prod-variant-subcard");
  const $center = $("#variant-center-view");
  const $active = $("#variant-active-content");

  $active.removeClass("fade-in");
  setTimeout(() => {
    $active.hide();
    $card.removeClass("is-open");
    $center.show();
    requestAnimationFrame(() => {
      $center.removeClass("fade-out");
      updateVariantCenterBtn();
    });
  }, 120);
}

function updateVariantCenterBtn() {
  const count = Array.isArray(varientData) ? varientData.length : 0;
  if (count > 0) {
    $("#open-variant-btn").html(
      `<i class="bi bi-layers-fill"></i> View / Add Variants (${count} Added)`,
    );
    $(".prod-variant-center-sub").text(
      `${count} variant pack(s) currently added. Click to manage or add more.`,
    );
  } else {
    $("#open-variant-btn").html(
      `<i class="bi bi-plus-circle-fill"></i> Add Variant Option`,
    );
    $(".prod-variant-center-sub").text(
      `For multiple pack sizes & weights (e.g. 500g, 1kg, 5kg)`,
    );
  }
}

function toggleVariantForm(forceOpen) {
  if (forceOpen === true) {
    openVariantSection();
  } else if (forceOpen === false) {
    closeVariantSection();
  } else {
    if ($("#variant-active-content").is(":visible")) {
      closeVariantSection();
    } else {
      openVariantSection();
    }
  }
}

// Render Compact Variant Chips on Form
function renderVariantChips() {
  const $res = $("#vareint-result");
  const $bar = $("#variant-chips-bar");
  $res.empty();

  if (!Array.isArray(varientData) || varientData.length === 0) {
    $bar.hide();
    $("#variant-badge-count").text(0);
    return;
  }

  $bar.css("display", "flex");
  $("#variant-badge-count").text(varientData.length);

  varientData.forEach((v) => {
    $res.append(`
      <div class="vdata-chip" data-id="${v.vid}">
        <span class="vdata-chip-tag"><i class="bi bi-tag-fill"></i> ${v.quantity} ${v.unit}</span>
        <span class="vdata-chip-price">₹${v.sellingPrice || v.mrp || 0}</span>
        <button type="button" class="vdata-chip-del" onclick="vareintCancel(${v.vid})" title="Remove ${v.quantity} ${v.unit}">
          <i class="bi bi-x"></i>
        </button>
      </div>
    `);
  });
}

// Variant Quick Details Preview Modal
function openVariantPreviewModal() {
  renderVariantModalTable();
  $("#variant-preview-modal").fadeIn(150);
  $("body").css("overflow", "hidden");
}

function closeVariantPreviewModal() {
  $("#variant-preview-modal").fadeOut(120);
  $("body").css("overflow", "auto");
}

function renderVariantModalTable() {
  const $tbody = $("#variant-preview-table-body");
  $tbody.empty();
  const count = Array.isArray(varientData) ? varientData.length : 0;
  $("#modal-variant-total").text(count);

  if (count === 0) {
    $tbody.html(`
      <tr>
        <td colspan="7" style="text-align: center; padding: 24px; color: #64748b;">
          No variants added yet.
        </td>
      </tr>
    `);
    return;
  }

  varientData.forEach((v, index) => {
    $tbody.append(`
      <tr data-id="${v.vid}">
        <td><b>${index + 1}</b></td>
        <td><span class="badge-pack">${v.quantity} ${v.unit}</span></td>
        <td style="color: #047857; font-weight: 700;">₹${v.sellingPrice || 0}</td>
        <td style="color: #64748b; text-decoration: line-through;">₹${v.mrp || 0}</td>
        <td style="color: #475569;">₹${v.purchasePrice || 0}</td>
        <td><span class="badge-stock">${v.stock || 0} in stock</span></td>
        <td style="text-align: center;">
          <button type="button" class="btn-modal-del" onclick="vareintCancel(${v.vid})" title="Delete Variant">
            <i class="bi bi-trash3-fill"></i>
          </button>
        </td>
      </tr>
    `);
  });
}

$(document).on("click", "#variant-preview-modal", function (e) {
  if ($(e.target).is("#variant-preview-modal")) {
    closeVariantPreviewModal();
  }
});

$(document).on("keydown", function (e) {
  if (e.key === "Escape" && $("#variant-preview-modal").is(":visible")) {
    closeVariantPreviewModal();
  }
});

window.openVariantSection = openVariantSection;
window.closeVariantSection = closeVariantSection;
window.updateVariantCenterBtn = updateVariantCenterBtn;
window.toggleVariantForm = toggleVariantForm;
window.renderVariantChips = renderVariantChips;
window.openVariantPreviewModal = openVariantPreviewModal;
window.closeVariantPreviewModal = closeVariantPreviewModal;
window.renderVariantModalTable = renderVariantModalTable;

let varientData = [];
let vid = 1;
$("#addmore").click(() => {
  const vquantity = $("#vquantity").val();
  const vunit = $("#vunit").val();
  const vmrp = $("#vmrp").val();
  const vsellingPrice = $("#vselling-price").val();
  const vpurchasePrice = $("#vpurchase-price").val();
  const vstock = $("#vstock").val();

  if (!vquantity || !vunit || !vmrp || !vsellingPrice) {
    if (typeof warningAlert === "function") {
      warningAlert("Please enter Quantity, Unit, MRP and Selling Price.");
    } else {
      alert("Please enter Quantity, Unit, MRP and Selling Price.");
    }
    return;
  }

  varientData.push({
    vid: vid,
    quantity: vquantity,
    unit: vunit,
    mrp: vmrp,
    sellingPrice: vsellingPrice,
    purchasePrice: vpurchasePrice,
    stock: vstock,
  });

  console.log(varientData);

  renderVariantChips();
  updateVariantCenterBtn();

  $("#vquantity").val("");
  $("#vunit").val("");
  $("#vmrp").val("");
  $("#vselling-price").val("");
  $("#vpurchase-price").val("");
  $("#vstock").val("");

  vid++;
  $("#vquantity").focus();
});

function collectVariantData() {
  const list = Array.isArray(varientData) ? [...varientData] : [];
  const vquantity = $("#vquantity").val()?.trim() || "";
  const vunit = $("#vunit").val()?.trim() || "";
  const vmrp = $("#vmrp").val()?.trim() || "";
  const vsellingPrice = $("#vselling-price").val()?.trim() || "";
  const vpurchasePrice = $("#vpurchase-price").val()?.trim() || "";
  const vstock = $("#vstock").val()?.trim() || "";

  // Auto-collect if user typed in variant inputs but didn't click '+'
  if (vquantity && vunit && vmrp && vsellingPrice) {
    list.push({
      vid: vid++,
      quantity: vquantity,
      unit: vunit,
      mrp: vmrp,
      sellingPrice: vsellingPrice,
      purchasePrice: vpurchasePrice,
      stock: vstock,
    });
  }
  return list;
}

// Enter key in variant fields triggers '+' to add variant
$(document).on(
  "keydown",
  "#vquantity, #vmrp, #vselling-price, #vpurchase-price, #vstock",
  function (e) {
    if (e.key === "Enter") {
      e.preventDefault();
      $("#addmore").click();
    }
  },
);

function vareintCancel(vid) {
  if (confirm("Are you sure you want to delete this variant?")) {
    varientData = varientData.filter((variant) => variant.vid !== vid);
    renderVariantChips();
    updateVariantCenterBtn();
    renderVariantModalTable();

    console.log(`Variant with ID ${vid} has been removed.`);
    console.log("Updated variantData:", varientData);
  }
}

//  add more varient data

let addvarientData = [];
let addvid = 1;

$("#addmorevarient").click(() => {
  const vquantity = $("#addvquantity").val();
  const vunit = $("#addvunit").val();
  const vmrp = $("#addvmrp").val();
  const vsellingPrice = $("#addvselling-price").val();
  const vpurchasePrice = $("#addvpurchase-price").val();
  const vstock = $("#addvstock").val();

  addvarientData.push({
    vid: addvid,
    quantity: vquantity,
    unit: vunit,
    mrp: vmrp,
    sellingPrice: vsellingPrice,
    purchasePrice: vpurchasePrice,
    stock: vstock,
  });

  console.log(addvarientData);

  $("#addvareint-result").append(`
        <div class="addvdata" data-id="${addvid}">
          <p> Quantity: ${vquantity}</p>
          <p> Unit: ${vunit}</p>
          <p> MRP: ${vmrp}</p>
          <p> Selling Price: ${vsellingPrice}</p>
          <p> Purchase Price: ${vpurchasePrice}</p>
          <p> Stock: ${vstock}</p>
          <div class="vcancel flex" onclick="addVareintCancel(${addvid})">X</div>
        </div>
      `);

  $("#addvquantity").val("");
  $("#addvunit").val("");
  $("#addvmrp").val("");
  $("#addvselling-price").val("");
  $("#addvpurchase-price").val("");
  $("#addvstock").val("");

  addvid++;
  $("#addvquantity").focus();
});

const addMoreVarient = () => {
  let pid = localStorage.getItem("forAddMoreVarient_p_id");
  if (!pid) {
    warningAlert("Product not selected.");
    return;
  }

  const vquantity = $("#addvquantity").val()?.trim() || "";
  const vunit = $("#addvunit").val()?.trim() || "";
  const vmrp = $("#addvmrp").val()?.trim() || "";
  const vsellingPrice = $("#addvselling-price").val()?.trim() || "";
  const vpurchasePrice = $("#addvpurchase-price").val()?.trim() || "0";
  const vstock = $("#addvstock").val()?.trim() || "0";

  if (vquantity && vunit && vmrp && vsellingPrice) {
    addvarientData.push({
      vid: addvid++,
      quantity: vquantity,
      unit: vunit,
      mrp: vmrp,
      sellingPrice: vsellingPrice,
      purchasePrice: vpurchasePrice,
      stock: vstock,
    });
  }

  if (addvarientData.length === 0) {
    warningAlert(
      "Please fill in the variant fields (Quantity, Unit, MRP, Selling Price).",
    );
    return;
  }

  $.ajax({
    url: apiurl,
    type: "POST",
    data: {
      type: "addMoreVarient",
      p_id: pid,
      addvarientData: JSON.stringify(addvarientData),
    },
    success: function (response) {
      if (response == "success") {
        successAlert("Variant successfully added");
        $("#addvquantity").val("");
        $("#addvunit").val("");
        $("#addvmrp").val("");
        $("#addvselling-price").val("");
        $("#addvpurchase-price").val("");
        $("#addvstock").val("");
        addvarientData = [];
        $("#addvareint-result").empty();
        seeVarient(pid);
      } else {
        errorAlert(response || "Failed to add variant");
      }
    },
    error: function () {
      errorAlert("Network error while adding variant.");
    },
  });
};

function addVareintCancel(vid) {
  if (confirm("Are you sure you want to delete this variant?")) {
    $(`.addvdata[data-id="${vid}"]`).remove();

    addvarientData = addvarientData.filter((variant) => variant.vid !== vid);

    console.log(`Variant with ID ${vid} has been removed.`);
    console.log("Updated addvarientData:", addvarientData);
  }
}

// Clear / reset product add form completely
const resetProductForm = () => {
  // 1. Reset standard form fields
  if ($("#product-form").length > 0) {
    $("#product-form")[0].reset();
  }

  // 2. Clear selects & text/number inputs
  $("#category").val("");
  $("#sub-category").html(
    '<option value="" selected disabled hidden>Select Sub-Category</option>',
  );
  $("#sub-category").prop("required", false);
  $("#product-name").val("");
  $("#mrp").val("");
  $("#selling-price").val("");
  $("#purchase-price").val("");
  $("#stock").val("");
  $("#quantity").val("");
  $("#unit").val("");
  $("#sku-number").val("");

  // 3. Clear single product image & preview
  $("#product-image").val("").prop("disabled", false);
  $("#preview-img").attr("src", "https://placehold.co/500x500");
  singleImageName = "";
  imageExtension = "";
  singleImageCompressedData = null;
  isReplacingPrimary = false;
  $("#product-crop-badge").hide().text("");
  $("#prod-primary-overlay").hide();
  $("#prod-primary-tag").hide();

  // 4. Clear multiple product images
  imageFiles = [];
  renderExtraImageThumbnails();
  updateProductImageStatus();

  // 5. Clear variants
  varientData = [];
  vid = 1;
  renderVariantChips();
  closeVariantPreviewModal();
  $("#vquantity").val("");
  $("#vunit").val("");
  $("#vmrp").val("");
  $("#vselling-price").val("");
  $("#vpurchase-price").val("");
  $("#vstock").val("");
  closeVariantSection();
  updateVariantCenterBtn();

  // 6. Reset Specs (Highlights & Information) state & inputs
  highlightData = [];
  informationData = [];
  $("#input-hl-title").val("");
  $("#input-hl-desc").val("");
  $("#input-info-title").val("");
  $("#input-info-desc").val("");
  renderSpecsChips();
  closeSpecsSection();
  updateSpecsCenterBtn();
};

$(document).on("click", "#reset-button", function () {
  resetProductForm();
});

// add product

$("#product-form").submit(function (e) {
  e.preventDefault();

  // Collect form data
  const category = $("#category").val();
  const subCategory = $("#sub-category").val() || "";
  const productName = $("#product-name").val()
    ? $("#product-name").val().trim()
    : "";
  const mrp = $("#mrp").val();
  const sellingPrice = $("#selling-price").val();
  const purchasePrice = $("#purchase-price").val();
  const stock = $("#stock").val();
  const quantity = $("#quantity").val();
  const unit = $("#unit").val();
  const skuNumber = $("#sku-number").val() || "";

  // Validate required fields
  if (!productName || !mrp || !sellingPrice || !category) {
    alert("Please fill out all required fields.");
    return;
  }

  if (!singleImageName) {
    alert("Please upload and crop a product image (1:1 ratio).");
    return;
  }

  // Auto-collect dynamic highlights & information rows
  const highlightsToSubmit = collectHighlightsData();
  const informationToSubmit = collectInformationData();

  // Prepare FormData object
  const formData = new FormData();
  formData.append("type", "addProduct");
  formData.append("category", category);
  formData.append("subCategory", subCategory);
  formData.append("brandName", "");
  formData.append("productName", productName);
  formData.append("mrp", mrp);
  formData.append("sellingPrice", sellingPrice);
  formData.append("purchasePrice", purchasePrice);
  formData.append("stock", stock);
  formData.append("quantity", quantity);
  formData.append("unit", unit);
  formData.append("review", "5");
  formData.append("reviewNop", "0");
  formData.append("skuNumber", skuNumber);

  formData.append("base64Image", singleImageName);
  formData.append("fileExtension", imageExtension);
  const variantsToSubmit = collectVariantData();
  let isvarint = variantsToSubmit.length > 0 ? "true" : "false";
  formData.append("isvarint", isvarint);

  // Add array data (Auto-Saved on Submit)
  formData.append("informationData", JSON.stringify(informationToSubmit));
  formData.append("highlightData", JSON.stringify(highlightsToSubmit));
  formData.append("variantData", JSON.stringify(variantsToSubmit));
  formData.append("imageFiles", JSON.stringify(imageFiles));

  $("#submit-button").prop("disabled", true);
  $.ajax({
    url: apiurl,
    type: "POST",
    data: formData,
    contentType: false,
    processData: false,
    success: function (response) {
      if (
        response &&
        typeof response === "string" &&
        response.trim().toLowerCase().startsWith("error")
      ) {
        errorAlert(response);
        $("#submit-button").prop("disabled", false);
        return;
      }
      successAlert("Successfully added");
      resetProductForm();
      $("#submit-button").prop("disabled", false);
      loadProduct();
    },
    error: function (xhr, status, error) {
      alert("Error submitting data: " + error);
      $("#submit-button").prop("disabled", false);
    },
  });
});

let categoryListData = [];
const loadCategoryList = () => {
  $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "loadCategory" },
    success: function (response) {
      if (response && response !== "error" && response !== "null") {
        try {
          let data = JSON.parse(response);
          categoryListData = Array.isArray(data) ? data : [];
          let categoryList =
            ' <option value="" selected disabled hidden>Select Category</option>';
          let filterCatList = '<option value="">Select Category</option>';
          categoryListData.forEach((item, index) => {
            categoryList += `
                            <option value="${item.id}">${item.name}</option>
                            `;
            filterCatList += `
                            <option value="${item.id}">${item.name}</option>
                            `;
          });
          $("#category").html(categoryList);
          $("#filter-category").html(filterCatList);

          // Check URL parameter for pre-filtering by category
          const urlParams = new URLSearchParams(window.location.search);
          const catParam = urlParams.get("category");
          if (catParam && !window._userClearedCategoryFilter) {
            $("#filter-category").val(catParam);
            if (typeof populateSubCategoryFilter === "function") {
              populateSubCategoryFilter(catParam);
            }
            let catObj = categoryListData.find(
              (c) => String(c.id) === String(catParam),
            );
            if (catObj) {
              $("#active-cat-name").html(`<b>Category:</b> ${catObj.name}`);
            }
          }
        } catch (e) {
          console.error("Error parsing categoryListData:", e);
          categoryListData = [];
        }
      } else {
        categoryListData = [];
      }
    },
    error: function () {
      categoryListData = [];
    },
  });
};

let subCategoryListData = [];
const loadAllSubCategoryList = () => {
  $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "loadAllSubCategoryList" },
    success: function (response) {
      if (response && response !== "error" && response !== "null") {
        try {
          let data = JSON.parse(response);
          subCategoryListData = Array.isArray(data) ? data : [];
          populateSubCategoryFilter();
        } catch (e) {
          console.error("Error parsing subCategoryListData:", e);
          subCategoryListData = [];
        }
      } else {
        subCategoryListData = [];
      }
    },
    error: function () {
      subCategoryListData = [];
    },
  });
};

const populateSubCategoryFilter = (catId = "") => {
  let filterSubHtml = '<option value="">Select Subcategory</option>';
  let list = subCategoryListData;
  if (catId) {
    list = list.filter((item) => String(item.under_category) === String(catId));
  }
  list.forEach((item) => {
    filterSubHtml += `<option value="${item.id}">${item.name}</option>`;
  });
  $("#filter-subcategory").html(filterSubHtml);
};

const loadTitleFilterOptions = () => {
  $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "loadTitle" },
    success: function (response) {
      if (response && response !== "error" && response !== "null") {
        try {
          let data = JSON.parse(response);
          if (Array.isArray(data)) {
            // 1. Select Title (top_product -> title1..title6)
            let topProduct = data.find((t) => t.title_type === "top_product");
            let titleHtml = '<option value="">Select Title</option>';
            if (topProduct) {
              for (let i = 1; i <= 6; i++) {
                let label = (topProduct["title" + i] || "").trim();
                if (label) {
                  titleHtml += `<option value="title${i}">${label}</option>`;
                }
              }
            } else {
              for (let i = 1; i <= 6; i++) {
                titleHtml += `<option value="title${i}">Title ${i}</option>`;
              }
            }
            $("#filter-title").html(titleHtml);

            // 2. Select best Title (best_selling -> btitle1..btitle6)
            let bestSelling = data.find((t) => t.title_type === "best_selling");
            let bestHtml = '<option value="">Select best Title</option>';
            if (bestSelling) {
              for (let i = 1; i <= 6; i++) {
                let label = (bestSelling["title" + i] || "").trim();
                if (label) {
                  bestHtml += `<option value="btitle${i}">${label}</option>`;
                }
              }
            } else {
              for (let i = 1; i <= 6; i++) {
                bestHtml += `<option value="btitle${i}">Title ${i}</option>`;
              }
            }
            $("#filter-best-title").html(bestHtml);

            // 3. Select new find Title (new_finds -> dtitle1..dtitle6)
            let newFinds = data.find((t) => t.title_type === "new_finds");
            let newFindHtml = '<option value="">Select new find Title</option>';
            if (newFinds) {
              for (let i = 1; i <= 6; i++) {
                let label = (newFinds["title" + i] || "").trim();
                if (label) {
                  newFindHtml += `<option value="dtitle${i}">${label}</option>`;
                }
              }
            } else {
              for (let i = 1; i <= 6; i++) {
                newFindHtml += `<option value="dtitle${i}">Title ${i}</option>`;
              }
            }
            $("#filter-newfind-title").html(newFindHtml);
          }
        } catch (e) {
          console.error("Error parsing loadTitle for filters:", e);
        }
      }
    },
  });
};

const handleCategoryList = () => {
  let categoryid = $("#category").val();

  $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "loadSubCategoryList", categoryid: categoryid },
    success: function (response) {
      console.log(response);
      if (response && response !== "error" && response !== "null") {
        try {
          let data = JSON.parse(response);
          let subCategoryList =
            ' <option value="" selected disabled hidden>Select Sub Category</option>';
          if (Array.isArray(data)) {
            data.forEach((item, index) => {
              subCategoryList += `
                            <option value="${item.id}">${item.name}</option>
                            `;
            });
          }
          $("#sub-category").html(subCategoryList);
          $("#sub-category").prop("required", true);
        } catch (e) {
          $("#sub-category").html(
            `<option value="" selected disabled hidden>no data found</option>`,
          );
          $("#sub-category").prop("required", false);
        }
      } else {
        $("#sub-category").html(`
                    <option value="" selected disabled hidden>no data found</option>
                    `);
        $("#sub-category").prop("required", false);
      }
    },
  });
};

let brandListData = [];
const loadBrandList = () => {
  $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "loadBrands" },
    success: function (response) {
      if (response && response !== "error" && response !== "null") {
        try {
          let data = JSON.parse(response);
          brandListData = Array.isArray(data) ? data : [];
          let brandList =
            ' <option value="" selected disabled hidden>Select Brand</option>';
          brandListData.forEach((item, index) => {
            brandList += `
                        <option value="${item.id}">${item.name}</option>
                        `;
          });
          $("#brand_name").html(brandList);
        } catch (e) {
          brandListData = [];
          $("#brand_name").html(
            `<option value="" selected disabled hidden>no data found</option>`,
          );
        }
      } else {
        brandListData = [];
        $("#brand_name").html(`
                    <option value="" selected disabled hidden>no data found</option>
                    `);
      }
    },
    error: function () {
      brandListData = [];
      $("#brand_name").html(
        `<option value="" selected disabled hidden>no data found</option>`,
      );
    },
  });
};

//  fetch all product

let productData = [];
let filteredData = [];
let currentProductPage = 1;
let currentProductPageSize = 10;

const loadProduct = (pageNumber = 1, pageSize = null) => {
  $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "loadProduct" },
    success: function (response) {
      if (response != null && response != "error") {
        try {
          let data = JSON.parse(response);
          productData = Array.isArray(data) ? data : [];

          // Check URL parameter for pre-filtering by category
          const urlParams = new URLSearchParams(window.location.search);
          const catParam = urlParams.get("category");
          if (catParam && !window._userClearedCategoryFilter) {
            if ($('#filter-category option[value="' + catParam + '"]').length) {
              $("#filter-category").val(catParam);
            }
            if (typeof populateSubCategoryFilter === "function") {
              populateSubCategoryFilter(catParam);
            }
          }

          applyProductFilters(pageNumber, pageSize);
        } catch (e) {
          console.error("Error parsing loadProduct:", e);
        }
      }
    },
  });
};

const renderProduct = (page, pageSize) => {
  page = parseInt(page) || 1;
  pageSize = parseInt(pageSize) || currentProductPageSize || 10;
  currentProductPage = page;
  currentProductPageSize = pageSize;

  const totalItems = filteredData.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedData = filteredData.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );

  $("#totalData").html(
    filteredData.length !== productData.length
      ? `${filteredData.length} (Total: ${productData.length})`
      : productData.length,
  );
  let html = `
    <thead>
            <tr>
                <th>SL</th>
                <th>Image</th>
                <th>Name</th>
                <th>MRP</th>
                <th>Selling <br> price</th>
                <th>Purchase <br> price</th>
                <th>Stock <br> Limit</th>
                <th>Quantity</th>
                <th>Created <br> By</th>
                <th>Status</th>
                <th>Other</th>
                <th>Action</th>
            </tr>
        </thead>
    <tbody>
    `;
  paginatedData.forEach((item, index) => {
    let items = JSON.stringify(item).replace(/'/g, "`");
    html += `
       <tr>
            <td class="sl">${(page - 1) * pageSize + index + 1}</td>
            <td><img src="${imgurl + item.image_path}" alt="${item.name}" onerror="this.onerror=null;this.src='https://placehold.co/80x80?text=No+Image';"></td>
            <td class="product-name" title="${item.name}"><span class="product-name-ellipsis">${item.name}</span></td>
            <td>${item.mrp}</td>
            <td>${item.selling_price}</td>
            <td>${item.purchase_price}</td>
            <td>${item.stock}</td>
            <td>${item.quantity} ${item.unit}</td>
            <td>${item.created_by || item.creator || "Admin"}</td>
            <td>
            <label class="switch">
            <input type="checkbox" ${item.status == "true" ? "checked" : ""}
            onclick="handleCheckboxChange(this,'status','${item.p_id}')">
            <span class="slider"></span>
            </label>
            </td>
                    <td >
            <div class="flex gap-5 pbtn justify-center">
                <button class="flex" onclick="seeAllInfo(${item.p_id})" title="View Details"><i class="bi bi-eye"></i></button>
                <button class="flex" onclick="seeImages(${item.p_id})" title="View Images"><i class="bi bi-images"></i></button>
                <button class="flex" onclick="seeVarient(${item.p_id})" title="View Variants"><i class="bi bi-info-circle"></i></button>
                </div>
            </td>
            <td>
            <div class="flex gap-5 justify-center">
                <button class="edit flex" onclick="editProduct(${item.p_id}, ${page}, ${pageSize})" title="Edit Product"><i class="bi bi-pencil"></i></button>
                <button class="delete flex" onclick="deleteProduct(${item.p_id})" title="Delete Product"><i class="bi bi-trash3"></i></button>
                </div>
            </td>
        </tr>
        `;
  });
  html += `</tbody>`;
  $("#result").html(html);

  // Generate pagination buttons with Previous and Next
  // Generate pagination buttons
  let paginationHtml = `<div class="pagination">`;

  if (page > 1) {
    paginationHtml += `<button class="page-btn" onclick="renderProduct(${page - 1}, ${pageSize})"><i class="bi bi-chevron-double-left"></i></button>`;
  }

  let startPage = Math.max(1, page - 1);
  let endPage = Math.min(totalPages, page + 1);

  if (startPage > 1) {
    paginationHtml += `<button class="page-btn" onclick="renderProduct(1, ${pageSize})">1</button>`;
    if (startPage > 2) {
      paginationHtml += `<span class="ellipsis">..</span>`;
    }
  }

  for (let i = startPage; i <= endPage; i++) {
    paginationHtml += `<button class="page-btn ${i === page ? "active" : ""}" onclick="renderProduct(${i}, ${pageSize})">${i}</button>`;
  }

  if (endPage < totalPages) {
    if (endPage < totalPages - 1) {
      paginationHtml += `<span class="ellipsis">..</span>`;
    }
    paginationHtml += `<button class="page-btn" onclick="renderProduct(${totalPages}, ${pageSize})">${totalPages}</button>`;
  }

  if (page < totalPages) {
    paginationHtml += `<button class="page-btn" onclick="renderProduct(${page + 1}, ${pageSize})"><i class="bi bi-chevron-double-right"></i></button>`;
  }

  paginationHtml += `</div>`;
  $("#pagination").html(paginationHtml);
};

// Filter & Search product
const applyProductFilters = (pageNumber = 1, customPageSize = null) => {
  const sizeVal = customPageSize || $("#filter-pagesize").val();
  currentProductPageSize = sizeVal ? parseInt(sizeVal) : 10;
  if (customPageSize) {
    $("#filter-pagesize").val(String(currentProductPageSize));
  }

  const titleVal = $("#filter-title").val();
  const bestTitleVal = $("#filter-best-title").val();
  const newFindVal = $("#filter-newfind-title").val();

  // Category Filter Resolution (supports URL ?category= even before async category options finish rendering)
  const urlParams = new URLSearchParams(window.location.search);
  const catParam = urlParams.get("category");
  let catVal = $("#filter-category").val();
  if (!catVal && catParam && !window._userClearedCategoryFilter) {
    catVal = catParam;
    if ($('#filter-category option[value="' + catParam + '"]').length) {
      $("#filter-category").val(catParam);
    }
  }

  // Active Category Indicator Pill UI
  if (catVal) {
    let catObj = categoryListData.find((c) => String(c.id) === String(catVal));
    let catName = catObj ? catObj.name : `Category #${catVal}`;
    $("#active-cat-name").html(`<b>Category:</b> ${catName}`);
    $("#active-category-indicator").css("display", "inline-flex");
  } else {
    $("#active-category-indicator").hide();
  }

  const subCatVal = $("#filter-subcategory").val();
  const stockVal = $("#filter-stock").val();
  const creatorVal = ($("#filter-creator").val() || "").trim().toLowerCase();
  const searchVal = ($("#search-input").val() || "").trim().toLowerCase();

  filteredData = productData.filter((item) => {
    // 1. Search text filter (Name or SKU)
    if (searchVal) {
      const nameMatch = (item.name || "").toLowerCase().includes(searchVal);
      const skuMatch = (item.sku_number || "")
        .toLowerCase()
        .includes(searchVal);
      if (!nameMatch && !skuMatch) return false;
    }

    // Creator filter
    if (creatorVal) {
      const itemCreator = (
        item.created_by ||
        item.creator ||
        "Admin"
      ).toLowerCase();
      if (!itemCreator.includes(creatorVal)) return false;
    }

    // 2. Select Title filter (top_product: title1 - title6)
    if (titleVal) {
      if (
        item[titleVal] !== "true" &&
        item[titleVal] !== true &&
        item[titleVal] !== 1 &&
        item[titleVal] !== "1"
      ) {
        return false;
      }
    }

    // 3. Select best Title filter (best_selling: btitle1 - btitle6)
    if (bestTitleVal) {
      if (
        item[bestTitleVal] !== "true" &&
        item[bestTitleVal] !== true &&
        item[bestTitleVal] !== 1 &&
        item[bestTitleVal] !== "1"
      ) {
        return false;
      }
    }

    // 4. Select new find Title filter (new_finds: dtitle1 - dtitle6)
    if (newFindVal) {
      if (
        item[newFindVal] !== "true" &&
        item[newFindVal] !== true &&
        item[newFindVal] !== 1 &&
        item[newFindVal] !== "1"
      ) {
        return false;
      }
    }

    // 5. Select Category filter
    if (catVal) {
      if (String(item.under_category) !== String(catVal)) {
        return false;
      }
    }

    // 6. Select Subcategory filter
    if (subCatVal) {
      if (String(item.under_subcategory) !== String(subCatVal)) {
        return false;
      }
    }

    // 7. Select Stock (Out of Stock)
    if (stockVal === "out-of-stock") {
      const stockNum = parseFloat(item.stock) || 0;
      if (stockNum > 0) return false;
    }

    return true;
  });

  // 8. Select Stock sorting (Low to High / High to Low)
  if (stockVal === "low-to-high") {
    filteredData.sort(
      (a, b) => (parseFloat(a.stock) || 0) - (parseFloat(b.stock) || 0),
    );
  } else if (stockVal === "high-to-low") {
    filteredData.sort(
      (a, b) => (parseFloat(b.stock) || 0) - (parseFloat(a.stock) || 0),
    );
  }

  renderProduct(pageNumber, currentProductPageSize);
};

const searchProduct = () => {
  applyProductFilters(1);
};

// Filter & Search Event Listeners
$(document).on("change", "#filter-pagesize", function () {
  applyProductFilters(1, parseInt($(this).val()));
});

$(document).on("change", "#filter-stock, #filter-creator", function () {
  applyProductFilters(1);
});

$(document).on("change", "#filter-category", function () {
  const selectedCat = $(this).val();
  window._userClearedCategoryFilter = selectedCat === "";
  const newUrl = new URL(window.location);
  if (selectedCat) {
    newUrl.searchParams.set("category", selectedCat);
  } else {
    newUrl.searchParams.delete("category");
  }
  window.history.replaceState(
    {},
    "",
    newUrl.pathname + (newUrl.search ? newUrl.search : ""),
  );

  populateSubCategoryFilter(selectedCat);
  applyProductFilters(1);
});

$(document).on("click", "#clear-cat-filter-link", function (e) {
  e.preventDefault();
  $("#filter-category").val("").trigger("change");
});

$(document).on("change", "#filter-subcategory", function () {
  applyProductFilters(1);
});

$(document).on("click", "#search-button", function (e) {
  e.preventDefault();
  applyProductFilters(1);
});

$(document).on("keyup", "#search-input", function () {
  applyProductFilters(1);
});

$(document).on("click", "#clear-filters-btn", function () {
  window._userClearedCategoryFilter = true;
  const newUrl = new URL(window.location);
  newUrl.searchParams.delete("category");
  window.history.replaceState({}, "", newUrl.pathname);

  $("#filter-pagesize").val("10");
  $("#filter-category").val("");
  populateSubCategoryFilter("");
  $("#filter-subcategory").val("");
  $("#filter-stock").val("");
  $("#filter-creator").val("");
  $("#search-input").val("");
  applyProductFilters(1, 10);
});

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

const closeImgModal = () => {
  $(".wrapper-overlay").removeClass("active");
  $(".img-model").removeClass("active");
  $("body").css("overflow", "auto");
  localStorage.removeItem("foraddproduct_p_id");
};

const closeVarientModal = () => {
  $(".wrapper-overlay").removeClass("active");
  $(".v-model").removeClass("active");
  $("body").css("overflow", "auto");
  localStorage.removeItem("forAddMoreVarient_p_id");
};

const seeImages = (p_id) => {
  localStorage.setItem("foraddproduct_p_id", p_id);
  $("#product-id").val(p_id);

  const product =
    (Array.isArray(productData) ? productData : []).find(
      (p) => p.p_id == p_id,
    ) || {};
  const productName = product.name || "Product";
  $("#img-modal-product-subtitle").text(`Gallery for: ${productName}`);

  clearStagedGalleryImages();

  $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "seeImages", p_id: p_id },
    success: function (response) {
      let imgList = "";
      let count = 0;
      if (response && response !== "error" && response !== "null") {
        try {
          let data =
            typeof response === "string" ? JSON.parse(response) : response;
          if (Array.isArray(data)) {
            data = data.sort((a, b) => a.img_id - b.img_id);
            // Skip first image if it is the primary product image
            if (data.length > 1) {
              data.shift();
            }
            count = data.length;
            if (data.length > 0) {
              data.forEach((item) => {
                imgList += `
                  <div class="gallery-item-card">
                    <img src="${imgurl + item.image_path}" alt="Gallery Image" />
                    <button type="button" class="gallery-del-btn" onclick="deleteVarientImage(${item.img_id}, ${p_id})" title="Delete Image">
                      <i class="bi bi-trash3-fill"></i>
                    </button>
                  </div>
                `;
              });
            }
          }
        } catch (e) {
          console.error("seeImages parse error:", e);
        }
      }

      $("#gallery-current-count-text").text(
        count > 0
          ? `Current Gallery Images (${count} Photo${count === 1 ? "" : "s"})`
          : `Current Gallery Images`,
      );

      if (!imgList) {
        imgList = `
          <div class="gallery-empty-state">
            <i class="bi bi-image" style="font-size: 32px; color: #cbd5e1;"></i>
            <p>No additional gallery images for this product yet.</p>
          </div>
        `;
      }

      $(".img-model-result").html(imgList);
      $(".wrapper-overlay").addClass("active");
      $(".img-model").addClass("active");
      $("body").css("overflow", "hidden");
    },
    error: function () {
      errorAlert("Failed to load gallery images.");
    },
  });
};

const seeAllInfo = async (p_id) => {
  try {
    const res = await $.ajax({
      url: apiurl,
      type: "POST",
      data: { type: "seeAllInfo", p_id: p_id },
    });

    if (!res || res === "error" || res === "null") {
      warningAlert("No details found for this product.");
      return;
    }

    let data = typeof res === "string" ? JSON.parse(res) : res;
    if (!Array.isArray(data) || data.length === 0) {
      warningAlert("No details found for this product.");
      return;
    }

    const item = data[0];
    const imageSrc = item.image_path
      ? imgurl + item.image_path
      : "https://placehold.co/200x200?text=No+Image";

    // Safe parsing for highlights
    let highlights = [];
    try {
      if (item.highlight) {
        let rawH = item.highlight;
        if (typeof rawH === "string") {
          rawH = rawH.trim();
          if (rawH.startsWith("['") && rawH.endsWith("']")) {
            rawH = rawH.slice(2, -2).replace(/\\/g, "").replace(/'/g, '"');
          } else if (rawH.startsWith("[") && rawH.endsWith("]")) {
            rawH = rawH.replace(/\\/g, "");
          }
          highlights = JSON.parse(rawH);
        } else if (Array.isArray(rawH)) {
          highlights = rawH;
        }
      }
    } catch (e) {
      highlights = [];
    }
    if (!Array.isArray(highlights)) highlights = [];

    // Safe parsing for information
    let information = [];
    try {
      if (item.information) {
        let rawI = item.information;
        if (typeof rawI === "string") {
          rawI = rawI.trim();
          if (rawI.startsWith("['") && rawI.endsWith("']")) {
            rawI = rawI.slice(2, -2).replace(/\\/g, "").replace(/'/g, '"');
          } else if (rawI.startsWith("[") && rawI.endsWith("]")) {
            rawI = rawI.replace(/\\/g, "");
          }
          information = JSON.parse(rawI);
        } else if (Array.isArray(rawI)) {
          information = rawI;
        }
      }
    } catch (e) {
      information = [];
    }
    if (!Array.isArray(information)) information = [];

    let highlightHtml = "";
    if (highlights.length > 0) {
      highlightHtml = highlights
        .map(
          (h) => `
        <div class="prod-view-spec-item">
          <i class="bi bi-check2-circle" style="color: var(--prod-brand); font-size: 15px; margin-top: 2px;"></i>
          <div>
            <strong>${escapeHtml(h.htitle || "Highlight")}:</strong>
            <span>${escapeHtml(h.hdescription || "")}</span>
          </div>
        </div>
      `,
        )
        .join("");
    } else {
      highlightHtml = `<p class="prod-view-empty-text">No highlights specified.</p>`;
    }

    let informationHtml = "";
    if (information.length > 0) {
      informationHtml = information
        .map(
          (inf) => `
        <div class="prod-view-spec-item">
          <i class="bi bi-info-circle" style="color: #0284c7; font-size: 15px; margin-top: 2px;"></i>
          <div>
            <strong>${escapeHtml(inf.ititle || "Info")}:</strong>
            <span>${escapeHtml(inf.idescription || "")}</span>
          </div>
        </div>
      `,
        )
        .join("");
    } else {
      informationHtml = `<p class="prod-view-empty-text">No additional information specified.</p>`;
    }

    const modalHtml = `
      <div class="edit-modal-header">
        <div class="flex align-center gap-10">
          <div class="edit-modal-icon">
            <i class="bi bi-eye-fill"></i>
          </div>
          <div>
            <h3 class="edit-modal-title">Product Details</h3>
            <p class="edit-modal-subtitle">Full overview and specifications</p>
          </div>
        </div>
        <button type="button" class="edit-modal-close" onclick="closeProductModal()" title="Close">
          <i class="bi bi-x-lg"></i>
        </button>
      </div>

      <div class="prod-view-container">
        <div class="prod-view-top-row">
          <div class="prod-view-image-card">
            <img src="${imageSrc}" alt="${escapeHtml(item.name || "Product")}">
          </div>
          <div class="prod-view-main-info">
            <h2 class="prod-view-title">${escapeHtml(item.name || "Untitled Product")}</h2>
            <div class="prod-view-badges">
              <span class="prod-view-badge cat">${escapeHtml(item.under_category || "Category")}</span>
              ${item.under_subCategory ? `<span class="prod-view-badge subcat">${escapeHtml(item.under_subCategory)}</span>` : ""}
              <span class="prod-view-badge stock ${parseFloat(item.stock) > 0 ? "instock" : "outofstock"}">
                <i class="bi ${parseFloat(item.stock) > 0 ? "bi-check-circle-fill" : "bi-x-circle-fill"}"></i>
                Stock: ${item.stock || 0}
              </span>
            </div>

            <div class="prod-view-price-card">
              <div class="prod-view-price-item">
                <span class="lbl">Selling Price</span>
                <span class="val price">₹${item.selling_price || 0}</span>
              </div>
              <div class="prod-view-price-item">
                <span class="lbl">MRP</span>
                <span class="val mrp">₹${item.mrp || 0}</span>
              </div>
              <div class="prod-view-price-item">
                <span class="lbl">Purchase Price</span>
                <span class="val cost">₹${item.purchase_price || 0}</span>
              </div>
              <div class="prod-view-price-item">
                <span class="lbl">Quantity</span>
                <span class="val qty">${item.quantity || ""} ${item.unit || ""}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="prod-view-specs-grid">
          <div class="prod-view-spec-box">
            <h4><i class="bi bi-stars" style="color: #f59e0b;"></i> Highlights</h4>
            <div class="prod-view-spec-list">
              ${highlightHtml}
            </div>
          </div>

          <div class="prod-view-spec-box">
            <h4><i class="bi bi-file-text" style="color: var(--prod-brand);"></i> Information</h4>
            <div class="prod-view-spec-list">
              ${informationHtml}
            </div>
          </div>
        </div>
      </div>

      <div class="edit-modal-footer">
        <button type="button" class="prod-btn-cancel" onclick="closeProductModal()">Close</button>
      </div>
    `;

    $(".model-result").html(modalHtml);
    $(".wrapper-overlay").addClass("active");
    $(".model").addClass("active");
    $("body").css("overflow", "hidden");
  } catch (err) {
    console.error("seeAllInfo error:", err);
    errorAlert("Failed to load product details.");
  }
};

const seeVarient = async (p_id) => {
  localStorage.setItem("forAddMoreVarient_p_id", p_id);

  const product =
    (Array.isArray(productData) ? productData : []).find(
      (p) => p.p_id == p_id,
    ) || {};
  const productName = product.name || "Product";
  $("#vmodal-product-subtitle").text(`Variants for: ${productName}`);

  // Reset variant input fields
  $("#addvquantity").val("");
  $("#addvunit").val("");
  $("#addvmrp").val("");
  $("#addvselling-price").val("");
  $("#addvpurchase-price").val("");
  $("#addvstock").val("");
  addvarientData = [];
  $("#addvareint-result").empty();

  await $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "seeVarient", p_id: p_id },
    success: function (response) {
      let data = [];
      try {
        if (response && response !== "error" && response !== "null") {
          data = typeof response === "string" ? JSON.parse(response) : response;
        }
      } catch (e) {
        data = [];
      }
      if (!Array.isArray(data)) data = [];

      let varientHtml = "";
      if (data.length > 0) {
        data.forEach((item) => {
          varientHtml += `
            <div class="variant-card-item" data-id="${item.vid}">
              <div class="vcard-col vcard-info">
                <span class="vcard-qty-badge">${item.v_quantity} ${item.v_unit || ""}</span>
              </div>
              <div class="vcard-col">
                <label>MRP</label>
                <input type="number" value="${item.v_mrp}" id="v_mrp${item.vid}" readonly>
              </div>
              <div class="vcard-col">
                <label>Selling Price</label>
                <input type="number" value="${item.v_seliing_price}" id="v_seliing_price${item.vid}" readonly>
              </div>
              <div class="vcard-col">
                <label>Purchase Price</label>
                <input type="number" value="${item.v_purchase_price}" id="v_purchase_price${item.vid}" readonly>
              </div>
              <div class="vcard-col">
                <label>Stock</label>
                <input type="number" value="${item.v_stock}" id="v_stock${item.vid}" readonly>
              </div>
              <div class="vcard-actions">
                <button type="button" class="vbtn-action edit" onclick="editVarient(${item.vid})" title="Edit Variant">
                  <i class="bi bi-pencil-fill"></i>
                </button>
                <button type="button" class="vbtn-action update" style="display:none;" onclick="updateVarient(${item.vid})" title="Save Changes">
                  <i class="bi bi-check-lg"></i>
                </button>
                <button type="button" class="vbtn-action delete" onclick="deleteVarient(${item.vid})" title="Delete Variant">
                  <i class="bi bi-trash3-fill"></i>
                </button>
              </div>
            </div>
          `;
        });
      } else {
        varientHtml = `
          <div class="gallery-empty-state">
            <i class="bi bi-diagram-3" style="font-size: 32px; color: #cbd5e1;"></i>
            <p>No variants created for this product yet. Use the form below to add one.</p>
          </div>
        `;
      }

      $(".v-model-result").html(varientHtml);
      $(".wrapper-overlay").addClass("active");
      $(".v-model").addClass("active");
      $("body").css("overflow", "hidden");
    },
    error: function () {
      errorAlert("Failed to load variants.");
    },
  });
};

const editVarient = (vid) => {
  $(`.variant-card-item[data-id="${vid}"] input`)
    .removeAttr("readonly")
    .addClass("editable");
  $(`.variant-card-item[data-id="${vid}"] .update`).show();
  $(`.variant-card-item[data-id="${vid}"] .edit`).hide();
};

const updateVarient = (vid) => {
  const vquantity = $(`#v_quantity${vid}`).val();
  const vunit = $(`#v_unit${vid}`).val();
  const vmrp = $(`#v_mrp${vid}`).val();
  const vsellingPrice = $(`#v_seliing_price${vid}`).val();
  const vpurchasePrice = $(`#v_purchase_price${vid}`).val();
  const vstock = $(`#v_stock${vid}`).val();

  $.ajax({
    url: apiurl,
    type: "POST",
    data: {
      type: "updateVarient",
      vid: vid,
      vquantity: vquantity,
      vunit: vunit,
      vmrp: vmrp,
      vsellingPrice: vsellingPrice,
      vpurchasePrice: vpurchasePrice,
      vstock: vstock,
    },
    success: function (response) {
      if (response == "success") {
        successAlert("Variant successfully updated");
        $(`.variant-card-item[data-id="${vid}"] input`)
          .attr("readonly", true)
          .removeClass("editable");
        $(`.variant-card-item[data-id="${vid}"] .update`).hide();
        $(`.variant-card-item[data-id="${vid}"] .edit`).show();
      } else {
        errorAlert("Something went wrong");
      }
    },
    error: function () {
      errorAlert("Network error while updating variant.");
    },
  });
};

const deleteVarient = async (vid) => {
  if (!confirm("Are you sure you want to delete this variant?")) return;
  $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "deleteVarient", vid: vid },
    success: function (response) {
      if (response == "success") {
        successAlert("Variant successfully deleted");
        $(`.variant-card-item[data-id="${vid}"]`).slideUp(200, function () {
          $(this).remove();
        });
      } else {
        errorAlert("Something went wrong");
      }
    },
    error: function () {
      errorAlert("Network error while deleting variant.");
    },
  });
};

$(".wrapper-overlay").click(() => {
  $(".wrapper-overlay").removeClass("active");
  $(".model").removeClass("active");
  $(".img-model").removeClass("active");
  $(".v-model").removeClass("active");
  $("body").css("overflow", "auto");

  localStorage.removeItem("foraddproduct_p_id");
  localStorage.removeItem("forAddMoreVarient_p_id");
});

const addMoreImages = () => {
  let p_id = localStorage.getItem("foraddproduct_p_id");
  if (!p_id) {
    warningAlert("Product not selected.");
    return;
  }

  if (!Array.isArray(imageFiles2) || imageFiles2.length === 0) {
    warningAlert("Please choose at least one photo to add to the gallery.");
    return;
  }

  const formData = new FormData();
  formData.append("type", "addMoreImages");
  formData.append("p_id", p_id);
  formData.append("imageFiles", JSON.stringify(imageFiles2));

  $("#btn-add-to-gallery")
    .prop("disabled", true)
    .html('<i class="bi bi-hourglass-split"></i> Uploading...');

  $.ajax({
    url: apiurl,
    type: "POST",
    data: formData,
    contentType: false,
    processData: false,
    success: function (response) {
      successAlert("Photos successfully added to gallery");
      clearStagedGalleryImages();
      $("#btn-add-to-gallery").prop("disabled", false);
      seeImages(p_id);
    },
    error: function (xhr, status, error) {
      errorAlert("Error uploading photos: " + error);
      $("#btn-add-to-gallery").prop("disabled", false);
      updateGalleryStagedUI();
    },
  });
};

function updateGalleryStagedUI() {
  const count = Array.isArray(imageFiles2) ? imageFiles2.length : 0;
  $("#gallery-staged-count").text(count);
  if (count > 0) {
    $("#gallery-staged-wrap").slideDown(200);
    $("#btn-add-to-gallery")
      .addClass("ready")
      .html(
        `<i class="bi bi-cloud-upload-fill"></i> Upload ${count} Image${count > 1 ? "s" : ""} to Gallery`,
      );
  } else {
    $("#gallery-staged-wrap").slideUp(200);
    $("#btn-add-to-gallery")
      .removeClass("ready")
      .html(`<i class="bi bi-cloud-upload-fill"></i> Add to Gallery`);
  }
}

function clearStagedGalleryImages() {
  imageFiles2 = [];
  $("#add-multiple-image-preview").empty();
  $("#add-product-images").val("");
  updateGalleryStagedUI();
}

// Drag & Drop event bindings for Gallery Dropzone
$(document).on("dragover dragenter", "#gallery-dropzone-box", function (e) {
  e.preventDefault();
  e.stopPropagation();
  $(this).addClass("dragover");
});

$(document).on("dragleave dragend drop", "#gallery-dropzone-box", function (e) {
  e.preventDefault();
  e.stopPropagation();
  $(this).removeClass("dragover");
});

$(document).on("drop", "#gallery-dropzone-box", function (e) {
  e.preventDefault();
  e.stopPropagation();
  $(this).removeClass("dragover");
  const dt = e.originalEvent?.dataTransfer;
  if (dt && dt.files && dt.files.length) {
    const input = document.getElementById("add-product-images");
    if (input) {
      input.files = dt.files;
      $(input).trigger("change");
    }
  }
});

//  delete varient images

const deleteVarientImage = async (img_id, p_id) => {
  console.log(img_id);
  const result = await showConfirmationDialog("you want to delete");
  if (result) {
    $.ajax({
      url: apiurl,
      type: "POST",
      data: { type: "deleteVarientImage", img_id: img_id },
      success: function (response) {
        if (response != "error" && response != "null") {
          successAlert("Successfully Deleted");
          seeImages(p_id);
        } else {
          errorAlert("Something went wromg");
        }
      },
    });
  }
};

const deleteProduct = async (p_id) => {
  console.log(p_id);
  const result = await showConfirmationDialog("you want to delete");
  if (result) {
    $.ajax({
      url: apiurl,
      type: "POST",
      data: { type: "deleteProduct", p_id: p_id },
      success: function (response) {
        if (response != "error" && response != "null") {
          successAlert("Successfully Deleted");
          loadProduct();
        } else {
          errorAlert("Something went wromg");
        }
      },
    });
  }
};

const openCustomSelect = (p_id) => {
  console.log(p_id);

  if ($(`#csb${p_id}`).hasClass("open")) {
    $(`#csb${p_id}`).removeClass("open");
    // $(`#csb${p_id}`).addClass('csb');
  } else {
    $(".csb").removeClass("open");
    $(`#csb${p_id}`).addClass("csb");
    $(`#csb${p_id}`).addClass("open");
  }
};

const openCustomSelect2 = (p_id) => {
  console.log(p_id);

  if ($(`#csbb${p_id}`).hasClass("open")) {
    $(`#csbb${p_id}`).removeClass("open");
    // $(`#csb${p_id}`).addClass('csb');
  } else {
    $(".csbb").removeClass("open");
    $(`#csbb${p_id}`).addClass("csbb");
    $(`#csbb${p_id}`).addClass("open");
  }
};

const openCustomSelect3 = (p_id) => {
  console.log(p_id);

  if ($(`#nsbb${p_id}`).hasClass("open")) {
    $(`#nsbb${p_id}`).removeClass("open");
    // $(`#csb${p_id}`).addClass('csb');
  } else {
    $(".nsbb").removeClass("open");
    $(`#nsbb${p_id}`).addClass("csbb");
    $(`#nsbb${p_id}`).addClass("open");
  }
};

function handleCheckboxChange(checkbox, typeStatus, id) {
  const isChecked = checkbox.checked;
  console.log("type : ", typeStatus, id);
  Swal.fire({
    title: "Are you sure?",
    text: isChecked
      ? "You want to activate this "
      : "You want to deactivate this ",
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
          type: "updateProductTitle",
          typeStatus: typeStatus,
          id: id,
          statusText: statusText,
        },
        success: function (response) {
          if (response != "error") {
            let prod = productData.find((p) => String(p.p_id) === String(id));
            if (prod) {
              prod[typeStatus] = statusText;
            }
            Swal.fire({
              title: "Success!",
              text: isChecked
                ? ` activated successfully`
                : ` deactivated successfully`,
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

const closeProductModal = () => {
  $(".wrapper-overlay").removeClass("active");
  $(".model").removeClass("active");
  $("body").css("overflow", "auto");
};

let editProductCompressedData = null;

const previewEditImage = (input) => {
  if (input.files && input.files[0]) {
    if (typeof ImageCropperModal !== "undefined") {
      ImageCropperModal.open({
        file: input.files[0],
        targetRatio: 1,
        minKB: 20,
        maxKB: 50,
        title: "Crop Product Image (1:1 Ratio)",
        onSave: function (result) {
          editProductCompressedData = result;
          $("#edit-preview-img").attr("src", result.base64);
          $("#edit-product-crop-badge")
            .html(`✨ <b>1:1 Cropped:</b> ${result.sizeKB} KB`)
            .show();
        },
        onCancel: function () {
          if (!editProductCompressedData) {
            input.value = "";
            $("#edit-product-crop-badge").hide().text("");
          }
        },
      });
    } else {
      const reader = new FileReader();
      reader.onload = function (e) {
        $("#edit-preview-img").attr("src", e.target.result);
      };
      reader.readAsDataURL(input.files[0]);
    }
  }
};

const editProduct = async (itemOrId, pageNumber, pageSize) => {
  editProductCompressedData = null;
  let item = null;
  if (typeof itemOrId === "object" && itemOrId !== null) {
    item = itemOrId;
  } else {
    item = (Array.isArray(productData) ? productData : []).find(
      (p) => String(p.p_id) === String(itemOrId),
    );
  }

  if (
    !item &&
    typeof itemOrId === "string" &&
    itemOrId.trim().startsWith("{")
  ) {
    try {
      item = JSON.parse(itemOrId.replace(/`/g, "'"));
    } catch (e) {
      console.warn("Could not parse item string in editProduct:", e);
    }
  }

  // Direct fallback: Fetch product from server if not found in memory
  if (!item && itemOrId) {
    try {
      const pIdToFetch =
        typeof itemOrId === "object" && itemOrId.p_id
          ? itemOrId.p_id
          : itemOrId;
      const res = await $.ajax({
        url: apiurl,
        type: "POST",
        data: { type: "seeAllInfo", p_id: pIdToFetch },
      });
      if (res && res !== "error" && res !== "null") {
        const parsed = JSON.parse(res);
        if (Array.isArray(parsed) && parsed.length > 0) {
          item = parsed[0];
        }
      }
    } catch (e) {
      console.error("Error fetching product by p_id:", e);
    }
  }

  if (!item) {
    console.error("Product not found for edit:", itemOrId);
    if (typeof errorAlert === "function") {
      errorAlert("Product data not found!");
    } else {
      alert("Product data not found!");
    }
    return;
  }

  // Ensure categories are loaded
  if (!Array.isArray(categoryListData) || categoryListData.length === 0) {
    try {
      const catRes = await $.ajax({
        url: apiurl,
        type: "POST",
        data: { type: "loadCategory" },
      });
      if (catRes && catRes !== "error" && catRes !== "null") {
        categoryListData = JSON.parse(catRes);
      }
    } catch (e) {}
  }

  // Ensure subcategories are loaded
  if (!Array.isArray(subCategoryListData) || subCategoryListData.length === 0) {
    try {
      const subRes = await $.ajax({
        url: apiurl,
        type: "POST",
        data: { type: "loadAllSubCategoryList" },
      });
      if (subRes && subRes !== "error" && subRes !== "null") {
        subCategoryListData = JSON.parse(subRes);
      }
    } catch (e) {}
  }

  console.log("Editing product:", item);

  const categories = Array.isArray(categoryListData) ? categoryListData : [];
  let categoryList = `<option selected disabled hidden value="">Select Category</option>`;
  categories.forEach((category) => {
    const isSelected =
      String(category.id) === String(item.under_category) ? "selected" : "";
    categoryList += `
        <option value="${category.id}" ${isSelected}>${category.name}</option>
        `;
  });

  const allSubs = Array.isArray(subCategoryListData) ? subCategoryListData : [];
  let subcategoryList = ` <option selected disabled hidden value="">Select Sub-Category</option>`;
  let subcategoryFilterData = allSubs.filter(
    (sub) => String(sub.under_category) === String(item.under_category),
  );
  subcategoryFilterData.forEach((subcategory) => {
    const isSelected =
      String(subcategory.id) === String(item.under_subcategory)
        ? "selected"
        : "";
    subcategoryList += `
        <option value="${subcategory.id}" ${isSelected}>${subcategory.name}</option>
        `;
  });

  const brands = Array.isArray(brandListData) ? brandListData : [];
  let brandList =
    ' <option value="" selected disabled hidden>Select Brand</option>';
  brands.forEach((brand) => {
    const isSelected =
      String(brand.id) === String(item.brand_name) ? "selected" : "";
    brandList += `
        <option ${isSelected} value="${brand.id}">${brand.name}</option>
        `;
  });

  const units = [
    "gm",
    "kg",
    "ml",
    "liter",
    "packet",
    "bottle",
    "can",
    "jar",
    "tin",
    "sachet",
    "bar",
    "box",
    "tray",
    "pieces",
    "bunch",
    "dozen",
    "bundle",
    "pair",
    "piece",
    "set",
    "pack",
    "s",
    "m",
    "l",
    "xl",
    "xxl",
    "unit",
    "full plate",
    "half plate",
  ];

  let unitList =
    ' <option value="" selected disabled hidden>Select Unit</option>';
  units.forEach((unit) => {
    const isSelected = unit === item.unit ? "selected" : "";
    unitList += `
        <option ${isSelected} value="${unit}">${unit}</option>
        `;
  });

  const safeName = item.name ? String(item.name).replace(/"/g, "&quot;") : "";
  const safeMrp = item.mrp !== undefined && item.mrp !== null ? item.mrp : "";
  const safeSellingPrice =
    item.selling_price !== undefined && item.selling_price !== null
      ? item.selling_price
      : "";
  const safePurchasePrice =
    item.purchase_price !== undefined && item.purchase_price !== null
      ? item.purchase_price
      : "";
  const safeStock =
    item.stock !== undefined && item.stock !== null ? item.stock : "";
  const safeQuantity =
    item.quantity !== undefined && item.quantity !== null ? item.quantity : "";
  const safeReviewVal =
    item.review_val !== undefined && item.review_val !== null
      ? item.review_val
      : "5";
  const safeReviewNop =
    item.review_nop !== undefined && item.review_nop !== null
      ? item.review_nop
      : "1";
  const safeSkuNumber =
    item.sku_number !== undefined && item.sku_number !== null
      ? String(item.sku_number).replace(/"/g, "&quot;")
      : "";
  const imageSrc = item.image_path ? imgurl + item.image_path : "";

  $(".model-result").html(`
        <input type="hidden" id="pageNumber" value="${pageNumber}">
        <input type="hidden" id="edit_brand_name" name="brand-name" value="${item.brand_id || ""}">
        <input type="hidden" id="edit-review" value="${safeReviewVal || "5"}">
        <input type="hidden" id="edit-review-nop" value="${safeReviewNop || "0"}">
        <input type="hidden" id="edit-sku-number" value="${safeSkuNumber || ""}">

        <div class="edit-modal-header">
            <div class="flex align-center gap-10">
                <div class="edit-modal-icon">
                    <i class="bi bi-pencil-square"></i>
                </div>
                <div>
                    <h3 class="edit-modal-title">Edit Product</h3>
                    <p class="edit-modal-subtitle">Update product details, pricing, stock and image</p>
                </div>
            </div>
            <button type="button" class="edit-modal-close" onclick="closeProductModal()" title="Close">
                <i class="bi bi-x-lg"></i>
            </button>
        </div>

        <div class="edit-modal-body">
            <!-- Row 1: Category, Sub-Category, Product Name -->
            <div class="edit-row prod-3col-grid">
                <div class="form-group">
                    <label for="edit-category">Category <span class="req" style="color: #ef4444">*</span></label>
                    <select id="edit-category" name="category" required onchange="handleCategoryList2()">
                        ${categoryList}
                    </select>
                </div>
                <div class="form-group">
                    <label for="edit-sub-category">Sub-Category</label>
                    <select id="edit-sub-category" name="sub-category">
                        ${subcategoryList}
                    </select>
                </div>
                <div class="form-group">
                    <label for="edit-product-name">Product Name <span class="req" style="color: #ef4444">*</span></label>
                    <input type="text" id="edit-product-name" name="product-name" placeholder="Product Name" value="${safeName}" required>
                </div>
            </div>

            <!-- Row 2: MRP, Selling Price, Purchase Price -->
            <div class="edit-row prod-3col-grid">
                <div class="form-group">
                    <label for="edit-mrp">MRP <span class="req" style="color: #ef4444">*</span></label>
                    <input type="number" step="0.01" id="edit-mrp" name="mrp" placeholder="MRP" value="${safeMrp}" required>
                </div>
                <div class="form-group">
                    <label for="edit-selling-price">Selling Price <span class="req" style="color: #ef4444">*</span></label>
                    <input type="number" step="0.01" id="edit-selling-price" name="selling-price" placeholder="Selling Price" value="${safeSellingPrice}" required>
                </div>
                <div class="form-group">
                    <label for="edit-purchase-price">Purchase Price (Cost) <span class="req" style="color: #ef4444">*</span></label>
                    <input type="number" step="0.01" id="edit-purchase-price" name="purchase-price" placeholder="Purchase Price" value="${safePurchasePrice}" required>
                </div>
            </div>

            <!-- Row 3: Quantity, Unit, Stock -->
            <div class="edit-row prod-3col-grid">
                <div class="form-group">
                    <label for="edit-quantity">Quantity Value <span class="req" style="color: #ef4444">*</span></label>
                    <input type="number" step="0.01" id="edit-quantity" name="quantity" placeholder="e.g. 500, 1" value="${safeQuantity}" required>
                </div>
                <div class="form-group">
                    <label for="edit-unit">Select Unit <span class="req" style="color: #ef4444">*</span></label>
                    <select id="edit-unit" name="unit" required>
                        ${unitList}
                    </select>
                </div>
                <div class="form-group">
                    <label for="edit-stock">Stock Limit <span class="req" style="color: #ef4444">*</span></label>
                    <input type="number" step="0.01" id="edit-stock" name="stock" placeholder="Stock" value="${safeStock}" required>
                </div>
            </div>

            <!-- Row 4: Image & Preview -->
            <div class="edit-image-row">
                <div class="form-group" style="flex: 1;">
                    <label for="edit-product-image">Product Image <span class="hint">(Ratio 1:1, Square)</span></label>
                    <input type="file" id="edit-product-image" accept="image/*" onchange="previewEditImage(this)">
                    <div id="edit-product-crop-badge" style="font-size: 12px; color: #16A34A; font-weight: 700; margin-top: 4px; display: none;"></div>
                </div>
                <div class="edit-preview-box">
                    <img id="edit-preview-img" src="${imageSrc}" alt="Preview">
                </div>
            </div>
        </div>

        <!-- Footer Actions -->
        <div class="edit-modal-footer">
            <button type="button" class="prod-btn-cancel" onclick="closeProductModal()">Cancel</button>
            <button type="button" class="prod-btn-save" onclick="updateProduct(${item.p_id})">
                <i class="bi bi-check2"></i> Update Product
            </button>
        </div>
    `);

  $(".wrapper-overlay").addClass("active");
  $(".model").addClass("active");
  $("body").css("overflow", "hidden");
};

const handleCategoryList2 = () => {
  let categoryid = $("#edit-category").val();

  $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "loadSubCategoryList", categoryid: categoryid },
    success: function (response) {
      console.log(response);
      if (response && response !== "error" && response !== "null") {
        try {
          let data = JSON.parse(response);
          let subCategoryList =
            ' <option value="" selected disabled hidden>Select Sub Category</option>';
          if (Array.isArray(data)) {
            data.forEach((item, index) => {
              subCategoryList += `
                            <option value="${item.id}">${item.name}</option>
                            `;
            });
          }
          $("#edit-sub-category").html(subCategoryList);
          $("#edit-sub-category").prop("required", true);
        } catch (e) {
          $("#edit-sub-category").html(
            `<option value="" selected disabled hidden>no data found</option>`,
          );
          $("#edit-sub-category").prop("required", false);
        }
      } else {
        $("#edit-sub-category").html(`
                    <option value="" selected disabled hidden>no data found</option>
                    `);
        $("#edit-sub-category").prop("required", false);
      }
    },
  });
};

const validateInput2 = (input) => {
  if (input.value > 5) {
    input.value = 5;
  }

  // Ensure value is a single digit
  if (input.value.length > 1) {
    input.value = input.value.slice(0, 1);
  }
};

//  update product data

function updateProduct(p_id) {
  // Collect form data
  const pageNumber = $("#pageNumber").val();
  const category = $("#edit-category").val();
  const subCategory = $("#edit-sub-category").val() || "";
  const brandName = $("#edit_brand_name").val() || "";
  const productName = $("#edit-product-name").val()?.trim() || "";
  const mrp = $("#edit-mrp").val();
  const sellingPrice = $("#edit-selling-price").val();
  const purchasePrice = $("#edit-purchase-price").val();
  const stock = $("#edit-stock").val();
  const quantity = $("#edit-quantity").val();
  const unit = $("#edit-unit").val();
  const review = $("#edit-review").val() || "5";
  const reviewNop = $("#edit-review-nop").val() || "0";
  const skuNumber = $("#edit-sku-number").val() || "";
  const file = $("#edit-product-image")[0]?.files[0];

  // Validate required visible fields
  if (
    !productName ||
    !mrp ||
    !sellingPrice ||
    !category ||
    !purchasePrice ||
    !stock ||
    !quantity ||
    !unit
  ) {
    warningAlert("Please fill out all required fields.");
    return;
  }

  let singleImageName = "";
  let imageExtension = "";

  if (editProductCompressedData) {
    singleImageName = editProductCompressedData.base64;
    imageExtension = editProductCompressedData.extension || "jpg";
    sendUpdateRequest();
  } else if (file) {
    const reader = new FileReader();
    reader.onload = function (e) {
      singleImageName = e.target.result;
      imageExtension = file.name.split(".").pop().toLowerCase();
      sendUpdateRequest();
    };
    reader.readAsDataURL(file);
  } else {
    sendUpdateRequest();
  }

  function sendUpdateRequest() {
    // Prepare FormData object
    const formData = new FormData();
    formData.append("type", "updateProduct");
    formData.append("p_id", p_id);
    formData.append("category", category);
    formData.append("subCategory", subCategory);
    formData.append("brandName", brandName);
    formData.append("productName", productName);
    formData.append("mrp", mrp);
    formData.append("sellingPrice", sellingPrice);
    formData.append("purchasePrice", purchasePrice);
    formData.append("stock", stock);
    formData.append("quantity", quantity);
    formData.append("unit", unit);
    formData.append("review", review);
    formData.append("reviewNop", reviewNop);
    formData.append("skuNumber", skuNumber);

    if (singleImageName) {
      formData.append("base64Image", singleImageName);
      formData.append("fileExtension", imageExtension);
    }

    $.ajax({
      url: apiurl,
      type: "POST",
      data: formData,
      contentType: false,
      processData: false,
      success: function (response) {
        if (response !== "error") {
          successAlert("Successfully updated");
          $(".wrapper-overlay").removeClass("active");
          $(".model").removeClass("active");
          $("body").css("overflow", "auto");
          loadProduct(pageNumber, 10);
        } else {
          errorAlert("Error updating product");
        }
      },
      error: function (xhr, status, error) {
        errorAlert("Error submitting data: " + error);
      },
    });
  }
}

// Prevent accidental data loss if admin is filling product form and page reloads/closes
window.addEventListener("beforeunload", function (e) {
  const prodName = ($("#product-name").val() || "").trim();
  const mrp = ($("#mrp").val() || "").trim();
  if (prodName || mrp) {
    e.preventDefault();
    e.returnValue = "";
    return "";
  }
});

// ========================================================
// Storefront Product Display Mode (Single Title vs Category Shelves)
// ========================================================
let currentStorefrontMode = "category_wise";

function handleDisplayModeChange(mode) {
  currentStorefrontMode =
    mode === "single_title" ? "single_title" : "category_wise";

  if (currentStorefrontMode === "single_title") {
    $("#btn-mode-single").addClass("active");
    $("#btn-mode-category").removeClass("active");
    $("#storefront-single-title-box").stop(true, true).slideDown(200);
    setTimeout(function () {
      $("#storefront_single_title_input").focus();
    }, 220);
  } else {
    $("#btn-mode-category").addClass("active");
    $("#btn-mode-single").removeClass("active");
    $("#storefront-single-title-box").stop(true, true).slideUp(200);
  }
}

function loadStorefrontDisplaySettings() {
  // 1. Instant load from localStorage for speed
  try {
    const cached = localStorage.getItem("mtn_storefront_display_settings");
    if (cached) {
      const data = JSON.parse(cached);
      if (data && data.display_mode) {
        $("#storefront_single_title_input").val(
          data.single_title || "All Fresh Products",
        );
        handleDisplayModeChange(data.display_mode);
      }
    }
  } catch (e) {}

  // 2. Fetch from backend API safely
  $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "get_storefront_display_settings" },
    success: function (raw) {
      let res = null;
      try {
        res = typeof raw === "object" ? raw : JSON.parse(raw);
      } catch (e) {
        return;
      }
      if (res && res.status === "success" && res.data) {
        const mode = res.data.display_mode || "category_wise";
        const title = res.data.single_title || "All Fresh Products";
        $("#storefront_single_title_input").val(title);
        handleDisplayModeChange(mode);
        try {
          localStorage.setItem(
            "mtn_storefront_display_settings",
            JSON.stringify({ display_mode: mode, single_title: title }),
          );
        } catch (e) {}
      }
    },
    error: function () {
      console.warn("Could not load storefront display settings from API");
    },
  });
}

function saveStorefrontDisplaySettings() {
  const mode = currentStorefrontMode;
  let title = ($("#storefront_single_title_input").val() || "").trim();
  if (!title) {
    title = "All Fresh Products";
    $("#storefront_single_title_input").val(title);
  }

  const $btn = $("#btn-save-storefront-mode");
  const originalHtml = $btn.html();
  $btn
    .prop("disabled", true)
    .html('<i class="bi bi-arrow-repeat spin"></i> Saving...');

  // Always save locally immediately so web-store gets the instant update
  try {
    localStorage.setItem(
      "mtn_storefront_display_settings",
      JSON.stringify({ display_mode: mode, single_title: title }),
    );
  } catch (e) {}

  const modeLabel =
    mode === "single_title"
      ? `Single Title Grid ("${title}")`
      : "Category Shelves";

  $.ajax({
    url: apiurl,
    type: "POST",
    data: {
      type: "update_storefront_display_settings",
      display_mode: mode,
      single_title: title,
    },
    success: function (rawResponse) {
      $btn.prop("disabled", false).html(originalHtml);

      let res = null;
      try {
        res =
          typeof rawResponse === "object"
            ? rawResponse
            : rawResponse && rawResponse.trim()
              ? JSON.parse(rawResponse)
              : null;
      } catch (err) {
        res = null;
      }

      if (res && res.status === "error") {
        if (typeof errorAlert === "function") {
          errorAlert(res.message || "Failed to update display settings");
        } else {
          alert("Error: " + (res.message || "Failed to update"));
        }
        return;
      }

      if (typeof successAlert === "function") {
        successAlert("Layout saved! Active layout: " + modeLabel);
      } else if (typeof Swal !== "undefined") {
        Swal.fire({
          icon: "success",
          title: "Saved!",
          text: "Layout saved! Active layout: " + modeLabel,
          timer: 2000,
          showConfirmButton: false,
        });
      } else {
        alert("Layout saved! Active layout: " + modeLabel);
      }
      handleDisplayModeChange(mode);
    },
    error: function () {
      $btn.prop("disabled", false).html(originalHtml);
      // Saved in localStorage fallback so the web-store works seamlessly!
      if (typeof successAlert === "function") {
        successAlert("Layout saved! Active layout: " + modeLabel);
      } else {
        alert("Layout saved! Active layout: " + modeLabel);
      }
      handleDisplayModeChange(mode);
    },
  });
}
