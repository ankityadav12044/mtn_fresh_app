let categoryData = [];

const loadCategory = () => {
  $.ajax({
    url: apiurl,
    type: "POST",
    data: { type: "loadCategory" },
    success: function (response) {
      if (response != null && response != "error") {
        let data = JSON.parse(response);
        categoryData = data;

        // Check if backend already provided product_count
        let hasBackendCounts = data.some(
          (c) => c.product_count !== undefined && c.product_count !== null,
        );

        if (hasBackendCounts) {
          renderCategory(data);
        } else {
          // Smart Fallback: compute live counts from loadProduct so it works immediately even before backend deploy!
          $.ajax({
            url: apiurl,
            type: "POST",
            data: { type: "loadProduct" },
            success: function (pResp) {
              try {
                let pData =
                  typeof pResp === "object" ? pResp : JSON.parse(pResp);
                let pCounts = {};
                if (Array.isArray(pData)) {
                  pData.forEach((p) => {
                    let cId = String(p.under_category || "").trim();
                    pCounts[cId] = (pCounts[cId] || 0) + 1;
                  });
                }
                data.forEach((c) => {
                  c.product_count = pCounts[String(c.id)] || 0;
                });
              } catch (e) {
                console.warn("Fallback count parse error:", e);
              }
              categoryData = data;
              renderCategory(data);
            },
            error: function () {
              renderCategory(data);
            },
          });
        }
      }
    },
  });
};

const renderCategory = (data) => {
  const list = Array.isArray(data) ? data : [];
  $("#totalData").html(list.length);

  let html = `
    <thead>
            <tr>
                <th>SL</th>
                <th>Category Image</th>
                <th>Name</th>
                <th>Products</th>
                <th>Status</th>
                <th>Action</th>
            </tr>
        </thead>
    <tbody>
    `;
  list.forEach((category, index) => {
    let items = JSON.stringify(category).replace(/'/g, "`");
    let pCount = parseInt(category.product_count || 0);

    let productBadge =
      pCount > 0
        ? `<a href="product.html?category=${category.id}" title="Click to view products in this category" style="text-decoration:none;">
                 <span class="cat-prod-badge has-items" style="background:#ecfdf5; color:#047857; border:1px solid #a7f3d0; padding:4px 10px; border-radius:12px; font-size:12px; font-weight:700; display:inline-flex; align-items:center; gap:5px; cursor:pointer;">
                   <i class="bi bi-box-seam"></i> ${pCount} ${pCount === 1 ? "Product" : "Products"}
                 </span>
               </a>`
        : `<span class="cat-prod-badge empty" style="background:#f1f5f9; color:#64748b; border:1px solid #e2e8f0; padding:4px 10px; border-radius:12px; font-size:12px; font-weight:600; display:inline-flex; align-items:center; gap:5px;">
                 <i class="bi bi-inbox"></i> 0 Products
               </span>`;

    html += `
        <tr>
             <td class="sl">${index + 1}</td>
             <td><img src="${imgurl + category.image_path}" alt="${category.name}"></td>
             <td><strong>${category.name}</strong></td>
             <td>${productBadge}</td>
             <td>
                 <label class="switch">
                     <input type="checkbox" ${category.status == "true" ? "checked" : ""}
                     onclick="handleCheckboxChange(this,'status','${category.id}')">
                     <span class="slider"></span>
                 </label>
             </td>
            
             <td>
                 <div class="category-actions" style="display:flex; align-items:center; gap:6px;">
                     <button class="edit flex" onclick='editCategory(${items})' title="Edit Category"><i class="bi bi-pencil"></i></button>
                     <button class="shift-btn flex" data-id="${category.id}" title="Shift Products" style="background:#eff6ff; color:#2563eb; border:1px solid #bfdbfe; border-radius:5px; padding:6px 9px; cursor:pointer;"><i class="bi bi-arrow-left-right"></i></button>
                     <button class="delete-btn flex" data-id="${category.id}" title="${pCount > 0 ? "Cannot delete (Has " + pCount + " products)" : "Delete Category"}" style="background:${pCount > 0 ? "#f8fafc" : "#fef2f2"}; color:${pCount > 0 ? "#94a3b8" : "#ef4444"}; border:1px solid ${pCount > 0 ? "#e2e8f0" : "#fecaca"}; border-radius:5px; padding:6px 9px; cursor:${pCount > 0 ? "not-allowed" : "pointer"};"><i class="bi bi-trash3"></i></button>
                 </div>
             </td>
         </tr>
         `;
  });
  html += `</tbody>`;
  $("#result").html(html);
};

const searchCategory = () => {
  let searchText = ($("#search-input").val() || "").trim().toLowerCase();
  let filteredData = categoryData.filter(
    (item) => item.name && item.name.toLowerCase().includes(searchText),
  );
  renderCategory(filteredData);
};

$(document).on("keyup", "#search-input", function () {
  searchCategory();
});

$(document).on("click", "#search-button", function () {
  searchCategory();
});

function handleCheckboxChange(checkbox, typeStatus, id) {
  const isChecked = checkbox.checked;
  console.log("type : ", typeStatus, id);
  Swal.fire({
    title: "Are you sure?",
    text: isChecked
      ? "You want to activate this category"
      : "You want to deactivate this category",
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
          type: "updateCategory",
          typeStatus: typeStatus,
          id: id,
          statusText: statusText,
        },
        success: function (response) {
          if (response != "error") {
            Swal.fire({
              title: "Success!",
              text: isChecked
                ? `Category  activated successfully`
                : `Category  deactivated successfully`,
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

let categoryEditCompressedData = null;

const editCategory = async (item) => {
  categoryEditCompressedData = null;
  $("#category-edit-crop-badge").hide().text("");
  $("#imageUpload").val("");

  item = JSON.stringify(item).replace(/`/g, "'");
  item = JSON.parse(item);

  $("#cat_id").val(item.id);
  document.getElementById("categoryName").value = item.name;
  document.getElementById("imagePreview").src = imgurl + item.image_path;
  $(".edit-modal").addClass("active");
  $(".wrapper-overlay").addClass("active");
  $("body").css("overflow", "hidden");
};

function closeModal() {
  categoryEditCompressedData = null;
  $("#category-edit-crop-badge").hide().text("");
  $("#imageUpload").val("");
  $(".edit-modal").removeClass("active");
  $(".wrapper-overlay").removeClass("active");
  $("body").css("overflow", "auto");
}

function previewImage(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (typeof ImageCropperModal !== "undefined") {
    ImageCropperModal.open({
      file: file,
      targetRatio: 1,
      minKB: 20,
      maxKB: 50,
      title: "Crop Category Image (1:1 Ratio)",
      onSave: function (result) {
        categoryEditCompressedData = result;
        document.getElementById("imagePreview").src = result.base64;
        $("#category-edit-crop-badge")
          .html(`✨ <b>1:1 Cropped:</b> ${result.sizeKB} KB`)
          .show();
        document.getElementById("imageError").style.display = "none";
      },
      onCancel: function () {
        if (!categoryEditCompressedData) {
          event.target.value = "";
          $("#category-edit-crop-badge").hide().text("");
        }
      },
    });
  } else {
    // Fallback
    const reader = new FileReader();
    reader.onload = function () {
      document.getElementById("imagePreview").src = reader.result;
    };
    reader.readAsDataURL(file);
  }
}

const saveChanges = () => {
  const cat_id = $("#cat_id").val();
  const name = document.getElementById("categoryName").value;

  if (!name || name.trim() === "") {
    warningAlert("Enter valid name");
    return;
  }

  if (categoryEditCompressedData) {
    const base64Image = categoryEditCompressedData.base64;
    const fileExtension = categoryEditCompressedData.extension || "jpg";
    $.ajax({
      url: apiurl,
      type: "POST",
      data: {
        type: "editCategoryWithImage",
        cat_id: cat_id,
        categoryName: name,
        categoryImage: base64Image,
        imageExtension: fileExtension,
      },
      success: function (response) {
        if (response == "success") {
          successAlert("Successfully updated");
          loadCategory();
        } else {
          errorAlert("something went wrong");
        }
      },
      error: function () {
        alert("Error submitting data.");
      },
    });
  } else {
    $.ajax({
      url: apiurl,
      type: "POST",
      data: { type: "editCategoryName", cat_id: cat_id, categoryName: name },
      success: function (response) {
        if (response == "success") {
          successAlert("Successfully updated");
          loadCategory();
        } else {
          errorAlert("something went wrong");
        }
      },
      error: function () {
        alert("Error submitting data.");
      },
    });
  }

  closeModal();
};

// ==========================================
// Category Delete & Shift Functionality
// ==========================================

const confirmDeleteCategory = (id, name, count) => {
  let cat = categoryData.find((c) => String(c.id) === String(id));
  if (cat) {
    name = cat.name || name || "Category";
    count = parseInt(
      cat.product_count !== undefined ? cat.product_count : count || 0,
    );
  }

  if (count > 0) {
    Swal.fire({
      icon: "warning",
      title: "Cannot Delete Category",
      html: `Category <b>"${name}"</b> contains <b>${count} products</b>.<br><br>Please use the <b>Shift Products</b> button (<i class="bi bi-arrow-left-right" style="color:#2563eb;"></i>) to move products first, or simply <b>deactivate</b> the category using the toggle switch.`,
      confirmButtonColor: "#059669",
    });
    return;
  }

  Swal.fire({
    title: "Delete Category?",
    html: `Are you sure you want to permanently delete <b>"${name}"</b>?<br><span style="font-size:12px; color:#64748b;">This action cannot be undone.</span>`,
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#ef4444",
    cancelButtonColor: "#64748b",
    confirmButtonText: "Yes, delete it",
  }).then((result) => {
    if (result.isConfirmed) {
      $.ajax({
        url: apiurl,
        type: "POST",
        data: { type: "deleteCategory", id: id },
        success: function (response) {
          if (!response || String(response).trim() === "") {
            Swal.fire({
              icon: "warning",
              title: "Backend Push Required",
              text: "Server did not respond. Please push your local commits to GitHub so the server receives deleteCategory API.",
            });
            return;
          }
          let res;
          try {
            res =
              typeof response === "object" ? response : JSON.parse(response);
          } catch (e) {
            res = { status: response === "success" ? "success" : "error" };
          }

          if (res.status === "success") {
            Swal.fire({
              icon: "success",
              title: "Deleted!",
              text: "Category deleted successfully.",
              timer: 1500,
              showConfirmButton: false,
            });
            loadCategory();
          } else {
            Swal.fire({
              icon: "error",
              title: "Delete Failed",
              text: res.message || "Could not delete category.",
            });
          }
        },
        error: function () {
          Swal.fire({
            icon: "error",
            title: "Error",
            text: "Failed to communicate with server.",
          });
        },
      });
    }
  });
};

const openShiftModal = (fromId, fromName, count) => {
  let cat = categoryData.find((c) => String(c.id) === String(fromId));
  if (cat) {
    fromName = cat.name || fromName || "";
    count = parseInt(
      cat.product_count !== undefined ? cat.product_count : count || 0,
    );
  }

  $("#shift-from-cat-id").val(fromId);
  $("#shift-from-cat-name").text(fromName || "Category");
  $("#shift-from-cat-count").text(count || 0);
  $("#shift-new-cat-group").hide();
  $("#shift-new-cat-name").val("");

  // Populate dropdown with all other categories
  let options =
    '<option value="" disabled selected>-- Select Destination Category --</option>';
  let otherCats = categoryData.filter((c) => String(c.id) !== String(fromId));

  otherCats.forEach((c) => {
    let cnt =
      c.product_count !== undefined ? ` (${c.product_count} items)` : "";
    options += `<option value="${c.id}">${c.name}${cnt}</option>`;
  });

  options +=
    '<option value="new" style="font-weight:700; color:#059669;">➕ + Create New Category...</option>';

  $("#shift-to-cat-select").html(options);

  $(".shift-modal").addClass("active");
  $(".wrapper-overlay").addClass("active");
  $("body").css("overflow", "hidden");
};

const closeShiftModal = () => {
  $(".shift-modal").removeClass("active");
  $(".wrapper-overlay").removeClass("active");
  $("body").css("overflow", "auto");
};

const handleShiftSelectChange = (val) => {
  if (val === "new") {
    $("#shift-new-cat-group").slideDown(200);
    $("#shift-new-cat-name").focus();
  } else {
    $("#shift-new-cat-group").slideUp(200);
  }
};

const submitShiftProducts = () => {
  let fromId = $("#shift-from-cat-id").val();
  let toId = $("#shift-to-cat-select").val();
  let newCatName = $("#shift-new-cat-name").val().trim();

  if (!toId) {
    Swal.fire({
      icon: "warning",
      title: "Destination Required",
      text: "Please select a destination category.",
    });
    return;
  }

  if (toId === "new" && !newCatName) {
    Swal.fire({
      icon: "warning",
      title: "Name Required",
      text: "Please enter a name for the new category.",
    });
    return;
  }

  $("#btn-submit-shift")
    .prop("disabled", true)
    .html('<i class="bi bi-hourglass-split"></i> Shifting...');

  $.ajax({
    url: apiurl,
    type: "POST",
    data: {
      type: "shiftCategoryProducts",
      fromCatId: fromId,
      toCatId: toId,
      newCatName: newCatName,
    },
    success: function (response) {
      $("#btn-submit-shift")
        .prop("disabled", false)
        .html('<i class="bi bi-arrow-right-circle"></i> Shift Products');
      if (!response || String(response).trim() === "") {
        Swal.fire({
          icon: "warning",
          title: "Backend Push Required",
          text: "Server did not respond. Please push your local commits to GitHub so the server receives shiftCategoryProducts API.",
        });
        return;
      }
      let res;
      try {
        res = typeof response === "object" ? response : JSON.parse(response);
      } catch (e) {
        res = { status: response === "success" ? "success" : "error" };
      }

      if (res.status === "success") {
        closeShiftModal();
        Swal.fire({
          icon: "success",
          title: "Products Shifted!",
          text:
            res.message ||
            "All products successfully moved to the new category.",
          confirmButtonColor: "#059669",
        });
        loadCategory();
      } else {
        Swal.fire({
          icon: "error",
          title: "Shift Failed",
          text: res.message || "Could not shift products.",
        });
      }
    },
    error: function () {
      $("#btn-submit-shift")
        .prop("disabled", false)
        .html('<i class="bi bi-arrow-right-circle"></i> Shift Products');
      Swal.fire({
        icon: "error",
        title: "Error",
        text: "Failed to communicate with server.",
      });
    },
  });
};

// Delegated click handlers (immune to any inline string quotes)
$(document).on("click", ".shift-btn", function (e) {
  e.preventDefault();
  let catId = $(this).attr("data-id");
  openShiftModal(catId);
});

$(document).on("click", ".delete-btn", function (e) {
  e.preventDefault();
  let catId = $(this).attr("data-id");
  confirmDeleteCategory(catId);
});

$(document).on("click", ".wrapper-overlay", function () {
  if ($(".shift-modal").hasClass("active")) {
    closeShiftModal();
  }
});

// Toggle Add Category Form Card
function toggleCategoryForm(forceOpen = null) {
  const formCard = $("#cat-form-card");
  const toggleBtn = $("#btn-toggle-add-category");
  const toggleIcon = $("#btn-cat-toggle-icon");
  const toggleText = $("#btn-cat-toggle-text");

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
    toggleText.text("Add New Category");
  }
}
window.toggleCategoryForm = toggleCategoryForm;

// Toggle Add Category Form Card
function toggleCategoryForm(forceOpen = null) {
    const formCard = $("#cat-form-card");
    const toggleBtn = $("#btn-toggle-add-category");
    const toggleIcon = $("#btn-cat-toggle-icon");
    const toggleText = $("#btn-cat-toggle-text");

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
        toggleText.text("Add New Category");
    }
}
window.toggleCategoryForm = toggleCategoryForm;

// Expose globally
window.openShiftModal = openShiftModal;
window.closeShiftModal = closeShiftModal;
window.confirmDeleteCategory = confirmDeleteCategory;
window.handleShiftSelectChange = handleShiftSelectChange;
window.submitShiftProducts = submitShiftProducts;
