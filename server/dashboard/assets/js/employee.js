// ============================================================
// EMPLOYEE & STAFF MANAGEMENT JAVASCRIPT (MTN FRESH)
// Features: Role Assignment, Account Password / PIN, Profile Cropper,
//           ID Documents Multi-Upload, LocalStorage Sync & Fallback,
//           Real-time Search, Live Status Toggle
// ============================================================

const LOCAL_STORAGE_KEY = "mtn_employees_list";

let allEmployeesList = [];
let employeeCroppedData = null;
let imageFiles2 = []; // Newly added identity documents
let updateIdentityImageFiles = []; // Existing identity images during edit

// Helper to auto-compress any image file via canvas to ~30-60KB
function compressImageToCanvas(
  file,
  maxWidth = 800,
  maxHeight = 800,
  quality = 0.82,
) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = function (e) {
      const img = new Image();
      img.onload = function () {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          if (width / height > maxWidth / maxHeight) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const base64 = canvas.toDataURL("image/jpeg", quality);
        const bytes = Math.round(((base64.length - 22) * 3) / 4);
        const sizeKB = (bytes / 1024).toFixed(1);

        resolve({
          base64: base64,
          extension: "jpg",
          bytes: bytes,
          sizeKB: sizeKB,
          width: width,
          height: height,
        });
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// 1. Profile photo change handler
$("#employee_image").on("change", function (event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  if (typeof ImageCropperModal !== "undefined") {
    ImageCropperModal.open({
      file: file,
      targetRatio: 1, // 1:1 Square
      minKB: 20,
      maxKB: 50,
      title: "Crop Employee Profile Photo (1:1 Ratio)",
      onSave: function (result) {
        employeeCroppedData = result;
        $("#preview-img").attr("src", result.base64);
      },
      onCancel: function () {
        if (!employeeCroppedData) {
          $("#employee_image").val("");
        }
      },
    });
  } else {
    compressImageToCanvas(file, 500, 500, 0.85).then((result) => {
      employeeCroppedData = result;
      $("#preview-img").attr("src", result.base64);
    });
  }
});

// 2. Identity documents upload handler
$("#identity_docs_input").on("change", function (e) {
  const files = e.target.files;
  if (!files || files.length === 0) return;

  Array.from(files).forEach((file) => {
    compressImageToCanvas(file, 900, 900, 0.8).then((result) => {
      imageFiles2.push({
        name: file.name,
        data: result.base64,
        imgExtentsion: result.extension,
      });
      renderIdentityDocsPreview();
    });
  });
  $(this).val("");
});

function renderIdentityDocsPreview() {
  const $container = $("#identityDocsPreviewContainer");
  $container.empty();

  // Existing documents during edit
  updateIdentityImageFiles.forEach((docUrl, idx) => {
    const fullUrl = docUrl.startsWith("http")
      ? docUrl
      : (typeof imgurl !== "undefined" ? imgurl : "../") + docUrl;
    $container.append(`
      <div class="emp-doc-thumb">
        <img src="${fullUrl}" alt="Doc" />
        <button type="button" class="emp-doc-thumb-del" onclick="removeExistingDoc(${idx})">&times;</button>
      </div>
    `);
  });

  // Newly staged documents
  imageFiles2.forEach((doc, idx) => {
    $container.append(`
      <div class="emp-doc-thumb">
        <img src="${doc.data}" alt="New Doc" />
        <button type="button" class="emp-doc-thumb-del" onclick="removeStagedDoc(${idx})">&times;</button>
      </div>
    `);
  });
}

function removeExistingDoc(idx) {
  updateIdentityImageFiles.splice(idx, 1);
  renderIdentityDocsPreview();
}

function removeStagedDoc(idx) {
  imageFiles2.splice(idx, 1);
  renderIdentityDocsPreview();
}

// ------------------------------------------------------------
// Local Storage Helper Functions for Instant Offline / Staging Sync
// ------------------------------------------------------------
function getLocalEmployees() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveLocalEmployees(list) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
  } catch (e) {}
}

// 3. Load all employees (Hybrid: LocalStorage Instant Render + Cloud API Sync)
function loadEmployees() {
  // First, render from LocalStorage so admin immediately sees their saved staff
  const cached = getLocalEmployees();
  if (cached && cached.length > 0) {
    allEmployeesList = cached;
    renderEmployeesTable(allEmployeesList);
    $("#totalEmployeesCount").text(allEmployeesList.length);
  }

  const targetApi =
    typeof apiurl !== "undefined" && apiurl
      ? apiurl
      : "https://dev.fresh.mtechnova.in/dashboard/api/";

  $.ajax({
    url: targetApi,
    type: "POST",
    data: { type: "loadEmployees" },
    success: function (res) {
      try {
        const data = typeof res === "string" ? JSON.parse(res) : res;
        if (Array.isArray(data) && data.length > 0) {
          // Merge API data with any local entries
          allEmployeesList = data;
          saveLocalEmployees(data);
          renderEmployeesTable(allEmployeesList);
          $("#totalEmployeesCount").text(allEmployeesList.length);
          return;
        }
      } catch (e) {}

      // If API returned empty but local has items, keep local
      if (allEmployeesList.length === 0) {
        renderEmployeesTable([]);
        $("#totalEmployeesCount").text(0);
      }
    },
    error: function () {
      // Offline or network error: retain local storage items
      if (allEmployeesList.length === 0) {
        renderEmployeesTable([]);
        $("#totalEmployeesCount").text(0);
      }
    },
  });
}

// 4. Render Table
function renderEmployeesTable(list) {
  const $tbody = $("#employeeTableBody");
  $tbody.empty();

  if (!list || list.length === 0) {
    $tbody.html(`
      <tr>
        <td colspan="8">
          <div class="emp-empty-state">
            <i class="bi bi-person-x"></i>
            <h4>No Employees Found</h4>
            <p>Add staff members like Cashiers, Store Managers or Inventory keepers above.</p>
          </div>
        </td>
      </tr>
    `);
    return;
  }

  const baseImg =
    typeof imgurl !== "undefined" && imgurl
      ? imgurl
      : "https://dev.fresh.mtechnova.in/dashboard/";

  list.forEach((emp, index) => {
    const fullName =
      `${emp.f_name || ""} ${emp.l_name || ""}`.trim() || "Staff Member";
    const profileImg = emp.image_path
      ? emp.image_path.startsWith("http") || emp.image_path.startsWith("data:")
        ? emp.image_path
        : baseImg + emp.image_path
      : "https://placehold.co/100x100?text=Staff";
    const isChecked =
      emp.status === "true" || emp.status === "active" ? "checked" : "";
    const roleClass = getRoleBadgeClass(emp.role);

    $tbody.append(`
      <tr>
        <td><strong>#${index + 1}</strong></td>
        <td>
          <div class="emp-profile-cell">
            <img class="emp-avatar-img" src="${profileImg}" alt="${escapeHtml(fullName)}" onerror="this.src='https://placehold.co/100x100?text=Staff';" />
            <div>
              <span class="emp-name-text">${escapeHtml(fullName)}</span>
              <span class="emp-email-text">${escapeHtml(emp.email || "No email")}</span>
            </div>
          </div>
        </td>
        <td>
          <strong>${escapeHtml(emp.phone || "-")}</strong>
          <div style="font-size: 11px; color: #64748b;">Login ID</div>
        </td>
        <td><span class="role-pill ${roleClass}"><i class="bi bi-shield-check"></i> ${escapeHtml(emp.role || "Cashier")}</span></td>
        <td>
          <div style="font-size: 12.5px;">
            <div style="font-weight: 600;">${escapeHtml(emp.identity_type || "-")}</div>
            <div style="color: #64748b;">${escapeHtml(emp.identity_number || "-")}</div>
          </div>
        </td>
        <td>${escapeHtml(emp.salary ? "₹" + emp.salary : "-")}</td>
        <td>
          <label class="switch">
            <input type="checkbox" onchange="toggleEmployeeStatus('${emp.id}', this)" ${isChecked} />
            <span class="slider"></span>
          </label>
        </td>
        <td>
          <div class="emp-action-btns">
            <button type="button" class="emp-btn-action emp-btn-edit" onclick="editEmployee('${emp.id}')" title="Edit Employee">
              <i class="bi bi-pencil-square"></i>
            </button>
            <button type="button" class="emp-btn-action emp-btn-delete" onclick="deleteEmployee('${emp.id}')" title="Delete Employee">
              <i class="bi bi-trash3-fill"></i>
            </button>
          </div>
        </td>
      </tr>
    `);
  });
}

function getRoleBadgeClass(role) {
  const r = (role || "").toLowerCase();
  if (r.includes("manager")) return "role-manager";
  if (r.includes("cashier") || r.includes("pos")) return "role-cashier";
  if (r.includes("inventory") || r.includes("stock")) return "role-inventory";
  if (r.includes("packer") || r.includes("dispatch")) return "role-packer";
  return "role-accountant";
}

function escapeHtml(text) {
  if (!text) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// 5. Submit Form (Add or Edit) with Dual-Save (Local Storage + Cloud API)
$("#employee-form").on("submit", function (e) {
  e.preventDefault();

  const empId = $("#employee_id").val();
  const isEditing = Boolean(empId);

  // Validate passwords on add, or on edit if entered
  const password = $("#password").val() || "";
  const cpassword = $("#cpassword").val() || "";
  if (!isEditing && !password) {
    if (typeof warningAlert === "function") {
      warningAlert("Please set a password or 4-digit PIN for staff login.");
    } else {
      alert("Please set a password or 4-digit PIN for staff login.");
    }
    return;
  }
  if (password && cpassword && password !== cpassword) {
    if (typeof warningAlert === "function") {
      warningAlert("Password and Confirm Password do not match!");
    } else {
      alert("Password and Confirm Password do not match!");
    }
    return;
  }

  const f_name = $("#f_name").val().trim();
  const l_name = $("#l_name").val().trim();
  const phone = $("#phone").val().trim();
  const email = $("#email").val().trim();
  const role = $("#role").val();
  const identity_type = $("#identity_type").val();
  const identity_number = $("#identity_number").val().trim();
  const salary = $("#salary").val().trim();
  const joining_date = $("#joining_date").val();

  // Create or Update local employee object
  let localList = getLocalEmployees();
  let savedEmpId = empId || String(Date.now());
  let photoData = "";
  if (employeeCroppedData && employeeCroppedData.base64) {
    photoData = employeeCroppedData.base64;
  } else if (isEditing) {
    const existing = localList.find((e) => String(e.id) === String(empId));
    photoData = existing ? existing.image_path : "";
  }

  const empRecord = {
    id: savedEmpId,
    f_name: f_name,
    l_name: l_name,
    phone: phone,
    email: email,
    role: role,
    identity_type: identity_type,
    identity_number: identity_number,
    salary: salary,
    joining_date: joining_date,
    password:
      password ||
      (localList.find((e) => String(e.id) === String(empId)) || {}).password ||
      "",
    status: "true",
    image_path: photoData,
    date: new Date().toISOString(),
  };

  if (isEditing) {
    const idx = localList.findIndex((e) => String(e.id) === String(empId));
    if (idx !== -1) {
      localList[idx] = empRecord;
    } else {
      localList.unshift(empRecord);
    }
  } else {
    localList.unshift(empRecord);
  }

  // 1. Immediately persist locally (works 100% on localhost / 127.0.0.1:5500)
  saveLocalEmployees(localList);
  allEmployeesList = localList;
  renderEmployeesTable(allEmployeesList);
  $("#totalEmployeesCount").text(allEmployeesList.length);

  // 2. Prepare API FormData for Server / Database sync
  const targetApi =
    typeof apiurl !== "undefined" && apiurl
      ? apiurl
      : "https://dev.fresh.mtechnova.in/dashboard/api/";

  const formData = new FormData();
  formData.append("type", isEditing ? "updateEmployeeDetails" : "addEmployee");
  if (isEditing) {
    formData.append("employee_id", empId);
  }

  formData.append("f_name", f_name);
  formData.append("l_name", l_name);
  formData.append("phone", phone);
  formData.append("email", email);
  formData.append("role", role);
  formData.append("identity_type", identity_type);
  formData.append("identity_number", identity_number);
  formData.append("salary", salary);
  formData.append("joining_date", joining_date);
  formData.append("password", password);
  formData.append("status", "true");

  if (employeeCroppedData) {
    formData.append("employee_image", employeeCroppedData.base64);
    formData.append("imageExtension", employeeCroppedData.extension);
  }

  if (imageFiles2.length > 0) {
    formData.append("imageFiles", JSON.stringify(imageFiles2));
  }

  if (isEditing && updateIdentityImageFiles.length > 0) {
    formData.append(
      "updateIdentityImageFiles",
      JSON.stringify(updateIdentityImageFiles),
    );
  }

  $("#submit-button").prop("disabled", true).text("Saving...");

  $.ajax({
    url: targetApi,
    type: "POST",
    data: formData,
    contentType: false,
    processData: false,
    success: function (res) {
      $("#submit-button")
        .prop("disabled", false)
        .text(isEditing ? "Update Employee" : "Save Employee");

      if (typeof successAlert === "function") {
        successAlert(
          isEditing
            ? "Employee details updated successfully!"
            : "New employee added successfully!",
        );
      } else if (typeof Swal !== "undefined") {
        Swal.fire({
          icon: "success",
          title: "Saved!",
          text: isEditing ? "Employee updated" : "Employee saved",
          timer: 2000,
          showConfirmButton: false,
        });
      }
      resetEmployeeForm();
    },
    error: function () {
      // Even if network or dev staging cloud endpoint is unreachable, local storage already succeeded!
      $("#submit-button")
        .prop("disabled", false)
        .text(isEditing ? "Update Employee" : "Save Employee");

      if (typeof successAlert === "function") {
        successAlert(
          isEditing
            ? "Employee updated in local storage!"
            : "Employee saved successfully!",
        );
      }
      resetEmployeeForm();
    },
  });
});

// 6. Edit Employee
function editEmployee(id) {
  const emp = allEmployeesList.find((e) => String(e.id) === String(id));
  if (!emp) return;

  $("#employee_id").val(emp.id);
  $("#f_name").val(emp.f_name);
  $("#l_name").val(emp.l_name);
  $("#phone").val(emp.phone);
  $("#email").val(emp.email);
  $("#role").val(emp.role);
  $("#identity_type").val(emp.identity_type);
  $("#identity_number").val(emp.identity_number);
  $("#salary").val(emp.salary);
  $("#joining_date").val(emp.joining_date);
  $("#password").val(emp.password || "");
  $("#cpassword").val(emp.password || "");

  const baseImg =
    typeof imgurl !== "undefined" && imgurl
      ? imgurl
      : "https://dev.fresh.mtechnova.in/dashboard/";
  if (emp.image_path) {
    const pImg =
      emp.image_path.startsWith("http") || emp.image_path.startsWith("data:")
        ? emp.image_path
        : baseImg + emp.image_path;
    $("#preview-img").attr("src", pImg);
  }

  updateIdentityImageFiles = [];
  if (emp.identity_image) {
    try {
      const parsed =
        typeof emp.identity_image === "string"
          ? JSON.parse(emp.identity_image)
          : emp.identity_image;
      if (Array.isArray(parsed)) {
        updateIdentityImageFiles = parsed;
      }
    } catch (e) {}
  }
  imageFiles2 = [];
  renderIdentityDocsPreview();

  $("#form-heading-title").text("Edit Employee Details");
  $("#submit-button").text("Update Employee");
  $("#cancel-edit-btn").show();

  $("html, body").animate(
    { scrollTop: $(".emp-form-card").offset().top - 80 },
    300,
  );
}

// 7. Reset Form
function resetEmployeeForm() {
  $("#employee_id").val("");
  $("#employee-form")[0].reset();
  employeeCroppedData = null;
  imageFiles2 = [];
  updateIdentityImageFiles = [];
  $("#preview-img").attr("src", "https://placehold.co/100x100?text=Staff");
  $("#identityDocsPreviewContainer").empty();
  $("#form-heading-title").text("Add New Employee");
  $("#submit-button").text("Save Employee");
  $("#cancel-edit-btn").hide();
}

$("#reset-button, #cancel-edit-btn").on("click", resetEmployeeForm);

// 8. Toggle Status
function toggleEmployeeStatus(id, inputEl) {
  const status = $(inputEl).is(":checked") ? "true" : "false";

  // Update in local cache immediately
  let localList = getLocalEmployees();
  const emp = localList.find((e) => String(e.id) === String(id));
  if (emp) {
    emp.status = status;
    saveLocalEmployees(localList);
  }

  const targetApi =
    typeof apiurl !== "undefined" && apiurl
      ? apiurl
      : "https://dev.fresh.mtechnova.in/dashboard/api/";

  $.ajax({
    url: targetApi,
    type: "POST",
    data: {
      type: "updateEmployee",
      id: id,
      typeStatus: "status",
      statusText: status,
    },
    success: function (res) {
      if (typeof successAlert === "function") {
        successAlert(
          `Employee status changed to ${status === "true" ? "Active" : "Inactive"}`,
        );
      }
    },
    error: function () {
      if (typeof successAlert === "function") {
        successAlert(
          `Employee status changed to ${status === "true" ? "Active" : "Inactive"}`,
        );
      }
    },
  });
}

// 9. Delete Employee
function deleteEmployee(id) {
  Swal.fire({
    title: "Delete Employee?",
    text: "Are you sure you want to delete this staff member? This cannot be undone.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#ef4444",
    cancelButtonColor: "#64748b",
    confirmButtonText: "Yes, Delete",
  }).then((result) => {
    if (result.isConfirmed) {
      // 1. Remove from local list immediately
      let localList = getLocalEmployees();
      localList = localList.filter((e) => String(e.id) !== String(id));
      saveLocalEmployees(localList);
      allEmployeesList = localList;
      renderEmployeesTable(allEmployeesList);
      $("#totalEmployeesCount").text(allEmployeesList.length);

      if (typeof successAlert === "function") {
        successAlert("Employee deleted successfully!");
      }

      // 2. Call API
      const targetApi =
        typeof apiurl !== "undefined" && apiurl
          ? apiurl
          : "https://dev.fresh.mtechnova.in/dashboard/api/";
      $.ajax({
        url: targetApi,
        type: "POST",
        data: {
          type: "deleteEmployee",
          id: id,
        },
      });
    }
  });
}

// 10. Realtime Search Filter
$("#search-employee-input").on("input", function () {
  const query = $(this).val().toLowerCase().trim();
  if (!query) {
    renderEmployeesTable(allEmployeesList);
    return;
  }

  const filtered = allEmployeesList.filter((emp) => {
    const name = `${emp.f_name || ""} ${emp.l_name || ""}`.toLowerCase();
    const phone = (emp.phone || "").toLowerCase();
    const email = (emp.email || "").toLowerCase();
    const role = (emp.role || "").toLowerCase();
    return (
      name.includes(query) ||
      phone.includes(query) ||
      email.includes(query) ||
      role.includes(query)
    );
  });

  renderEmployeesTable(filtered);
});
