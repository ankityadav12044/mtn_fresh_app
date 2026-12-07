// ============================================================
// DELIVERY MAN MANAGEMENT JAVASCRIPT (MTN FRESH)
// Features: 1:1 Image Cropper Modal (20-50KB), Auto Document
//           Compressor, Real-Time Search, Live Status Toggle
// ============================================================

let allDeliveryManList = [];
let deliverymanCroppedData = null;
let imageFiles2 = []; // Newly added identity images
let updateIdentityImageFiles = []; // Existing identity images during edit

// Helper to auto-compress any image file via HTML5 canvas to ~30-60KB
function compressImageToCanvas(file, maxWidth = 1000, maxHeight = 1000, quality = 0.82) {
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

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, width, height);
                ctx.drawImage(img, 0, 0, width, height);

                const base64 = canvas.toDataURL('image/jpeg', quality);
                const bytes = Math.round((base64.length - 22) * 3 / 4);
                const sizeKB = (bytes / 1024).toFixed(1);

                resolve({
                    base64: base64,
                    extension: 'jpg',
                    bytes: bytes,
                    sizeKB: sizeKB,
                    width: width,
                    height: height
                });
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    });
}

// ------------------------------------------------------------
// 1. DELIVERY MAN PROFILE PHOTO UPLOAD WITH CROPPER & COMPRESSOR
// ------------------------------------------------------------
$('#deliveryman_image').on('change', function (event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    if (typeof ImageCropperModal !== 'undefined') {
        ImageCropperModal.open({
            file: file,
            targetRatio: 1, // 1:1 Square
            minKB: 20,
            maxKB: 50,
            title: "Crop Delivery Man Profile Photo (1:1 Ratio)",
            onSave: function (result) {
                deliverymanCroppedData = result;
                $('#preview-img').attr('src', result.base64);
                $('#dm-crop-badge').html(`✨ <b>1:1 Cropped:</b> ${result.sizeKB} KB`).show();
            },
            onCancel: function () {
                if (!deliverymanCroppedData) {
                    $('#deliveryman_image').val('');
                    $('#dm-crop-badge').hide().text('');
                }
            }
        });
    } else {
        // Fallback compressor
        compressImageToCanvas(file, 600, 600, 0.85).then((result) => {
            deliverymanCroppedData = result;
            $('#preview-img').attr('src', result.base64);
            $('#dm-crop-badge').html(`✨ <b>Auto-Compressed:</b> ${result.sizeKB} KB`).show();
        });
    }
});

// ------------------------------------------------------------
// 2. IDENTITY DOCUMENTS MULTI-UPLOAD WITH AUTO-COMPRESSION
// ------------------------------------------------------------
const fileInput2 = document.getElementById('indentityImage');
const imagePreviewContainer2 = document.getElementById('identityImagePreview');

if (fileInput2) {
    fileInput2.addEventListener('change', async (event) => {
        const files = Array.from(event.target.files || []);
        if (files.length === 0) return;

        for (const file of files) {
            // Auto-compress large phone camera photos to ~40KB so upload never fails
            const compressed = await compressImageToCanvas(file, 1000, 1000, 0.82);
            const base64 = compressed.base64;

            // Add file data to imageFiles2 array
            imageFiles2.push({
                name: file.name,
                data: base64,
                imgExtentsion: 'jpg'
            });

            const imageElement = document.createElement('div');
            imageElement.classList.add('mip');
            imageElement.innerHTML = `
                <div class="identityimg">
                    <img src="${base64}" alt="Document Preview">
                    <button type="button" class="delete-icon" title="Remove Document"><i class="bi bi-trash3"></i></button>
                    <span class="dm-id-doc-badge">${compressed.sizeKB} KB</span>
                </div>
            `;

            imagePreviewContainer2.appendChild(imageElement);

            const deleteButton = imageElement.querySelector('.delete-icon');
            deleteButton.addEventListener('click', () => {
                imageElement.remove();
                imageFiles2 = imageFiles2.filter((img) => img.data !== base64);
            });
        }

        fileInput2.value = '';
    });
}

// ------------------------------------------------------------
// 3. ADD NEW DELIVERY MAN SUBMIT
// ------------------------------------------------------------
$('#add-deliveryman-form').on('submit', function (e) {
    e.preventDefault();

    const full_name = $('#full_name').val().trim();
    const last_name = $('#last_name').val().trim();
    const identity_type = $('#identity_type').val();
    const identity_number = $('#identity_number').val().trim();
    const email = $('#email').val().trim();
    const mobile = $('#mobile').val().trim();
    const password = $('#password').val().trim();
    const cpassword = $('#cpassword').val().trim();

    // Validate required fields
    if (!full_name || !last_name || !identity_type || identity_type === '0' || !identity_number || !email || !password || !cpassword) {
        errorAlert('Please fill out all required fields.');
        return;
    }

    if (password !== cpassword) {
        errorAlert('Passwords do not match.');
        return;
    }

    if (!deliverymanCroppedData && !$('#deliveryman_image')[0].files[0]) {
        errorAlert('Please select and crop a profile image (1:1 ratio).');
        return;
    }

    const formData = new FormData();
    formData.append('type', 'addDeliveryMan');
    formData.append('full_name', full_name);
    formData.append('last_name', last_name);
    formData.append('identity_type', identity_type);
    formData.append('identity_number', identity_number);
    formData.append('email', email);
    formData.append('mobile', mobile);
    formData.append('password', password);
    formData.append('cpassword', cpassword);
    formData.append('device_id', '');
    formData.append('imageFiles', JSON.stringify(imageFiles2));

    if (deliverymanCroppedData) {
        formData.append('deliveryman_image', deliverymanCroppedData.base64);
        formData.append('imageExtension', deliverymanCroppedData.extension || 'jpg');
    }

    $("#submit-button").prop("disabled", true).html('<i class="bi bi-hourglass-split"></i> Saving...');

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: formData,
        contentType: false,
        processData: false,
        success: function (response) {
            $("#submit-button").prop("disabled", false).html('Submit');
            const cleanResp = (response || '').trim();
            if (cleanResp === 'success') {
                successAlert('Delivery Man added successfully!');
                resetDeliveryManForm();
                loadDeliveryMan();
            } else {
                console.error('Server response:', response);
                errorAlert('Something went wrong: ' + (cleanResp.length > 100 ? cleanResp.substring(0, 100) + '...' : cleanResp));
            }
        },
        error: function () {
            $("#submit-button").prop("disabled", false).html('Submit');
            errorAlert('Error submitting data. Please check network connection.');
        }
    });
});

// ------------------------------------------------------------
// 4. LOAD & RENDER DELIVERY MAN LIST
// ------------------------------------------------------------
const loadDeliveryMan = async () => {
    try {
        const myFormData = new FormData();
        myFormData.append('type', 'loadDeliveryMan');
        const response = await fetch(apiurl, {
            method: 'POST',
            body: myFormData
        });
        const data = await response.json();

        if (data == null || data === 'error' || !Array.isArray(data)) {
            allDeliveryManList = [];
            renderDeliveryManTable([]);
            return;
        }

        allDeliveryManList = data;
        renderDeliveryManTable(allDeliveryManList);
    } catch (err) {
        console.error('Error loading delivery men:', err);
        $("#result").html('<tbody><tr><td colspan="6" style="text-align:center; padding:30px; color:#ef4444;">Failed to load delivery men data.</td></tr></tbody>');
    }
};

const renderDeliveryManTable = (data) => {
    $("#totalData").text(data.length);

    if (data.length === 0) {
        $("#result").html(`
            <thead>
                <tr>
                    <th>SN</th>
                    <th>Delivery Man</th>
                    <th>Contact Info</th>
                    <th>Identity Proof</th>
                    <th>Status</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td colspan="6" style="text-align:center; padding: 40px; color: #94a3b8;">
                        <i class="bi bi-person-x" style="font-size: 36px; display:block; margin-bottom: 8px;"></i>
                        No delivery personnel found.
                    </td>
                </tr>
            </tbody>
        `);
        return;
    }

    let html = `
    <thead>
        <tr>
            <th>SN</th>
            <th>Delivery Man</th>
            <th>Contact Info</th>
            <th>Identity Proof</th>
            <th>Status</th>
            <th>Action</th>
        </tr>
    </thead>
    <tbody>
    `;

    data.forEach((item, index) => {
        const itemJSON = JSON.stringify(item).replace(/'/g, "&apos;");
        const imgSrc = item.image_path ? (imgurl + item.image_path) : 'https://placehold.co/500x500';

        html += `
        <tr>
            <td class="sl">${index + 1}</td>
            <td>
                <div class="dm-profile-cell">
                    <img class="deliverymanimg" src="${imgSrc}" alt="${item.first_name || 'Delivery Man'}" onerror="this.src='https://placehold.co/500x500'">
                    <div class="dm-profile-meta">
                        <span class="dm-profile-name">${item.first_name || ''} ${item.last_name || ''}</span>
                        <span class="dm-profile-id">ID: #${item.id}</span>
                    </div>
                </div>
            </td>
            <td>
                <div class="dm-contact-cell">
                    <a href="mailto:${item.email}" class="dm-contact-link"><i class="bi bi-envelope-fill"></i> ${item.email || 'N/A'}</a>
                    <a href="tel:${item.mobile_number}" class="dm-contact-link"><i class="bi bi-telephone-fill"></i> ${item.mobile_number || 'N/A'}</a>
                </div>
            </td>
            <td>
                <div class="dm-id-cell">
                    <span class="dm-id-pill">${item.identity_type || 'ID Document'}</span>
                    <span class="dm-id-num">${item.identity_number || '—'}</span>
                </div>
            </td>
            <td>
                <label class="switch" title="Toggle Active / Inactive Status">
                    <input type="checkbox" ${item.status === 'true' ? "checked" : ""}
                    onchange="handleCheckboxChange(this, 'status', '${item.id}')">
                    <span class="slider"></span>
                </label>
            </td>
            <td>
                <div class="dm-action-group">
                    <button type="button" class="dm-row-btn edit" title="Edit Delivery Man" onclick='editDeliveryMan(${itemJSON})'>
                        <i class="bi bi-pencil-square"></i>
                    </button>
                    <button type="button" class="dm-row-btn delete" title="Delete Delivery Man" onclick='deleteDeliveryMan(${itemJSON})'>
                        <i class="bi bi-trash3"></i>
                    </button>
                </div>
            </td>
        </tr>
        `;
    });

    html += `</tbody>`;
    $("#result").html(html);
};

// ------------------------------------------------------------
// 5. REAL-TIME SEARCH FILTER
// ------------------------------------------------------------
function filterDeliveryManTable() {
    const query = ($('#search-input').val() || '').trim().toLowerCase();
    if (!query) {
        renderDeliveryManTable(allDeliveryManList);
        return;
    }

    const filtered = allDeliveryManList.filter((dm) => {
        const fullName = `${dm.first_name || ''} ${dm.last_name || ''}`.toLowerCase();
        const email = (dm.email || '').toLowerCase();
        const mobile = (dm.mobile_number || '').toLowerCase();
        const idType = (dm.identity_type || '').toLowerCase();
        const idNum = (dm.identity_number || '').toLowerCase();

        return fullName.includes(query) ||
               email.includes(query) ||
               mobile.includes(query) ||
               idType.includes(query) ||
               idNum.includes(query);
    });

    renderDeliveryManTable(filtered);
}

$('#search-input').on('keyup input', filterDeliveryManTable);
$('#search-button').on('click', filterDeliveryManTable);

// ------------------------------------------------------------
// 6. TOGGLE STATUS (ACTIVE / INACTIVE)
// ------------------------------------------------------------
function handleCheckboxChange(checkbox, typeStatus, id) {
    const isChecked = checkbox.checked;
    Swal.fire({
        title: 'Change Status?',
        text: isChecked
            ? "Are you sure you want to activate this delivery man?"
            : "Are you sure you want to deactivate this delivery man?",
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#005555',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Yes, proceed',
        cancelButtonText: 'Cancel'
    }).then((result) => {
        if (result.isConfirmed) {
            const statusText = isChecked ? "true" : "false";
            $.ajax({
                url: apiurl,
                type: 'POST',
                data: {
                    type: 'updateDeliveryMan',
                    typeStatus: typeStatus,
                    id: id,
                    statusText: statusText
                },
                success: function (response) {
                    if (response !== 'error') {
                        // Update in local array
                        const found = allDeliveryManList.find(dm => String(dm.id) === String(id));
                        if (found) found.status = statusText;

                        Swal.fire({
                            title: 'Status Updated!',
                            text: isChecked
                                ? "Delivery man has been activated successfully."
                                : "Delivery man has been deactivated.",
                            icon: 'success',
                            timer: 1500,
                            showConfirmButton: false
                        });
                    } else {
                        checkbox.checked = !isChecked;
                        errorAlert('Failed to update status.');
                    }
                },
                error: function () {
                    checkbox.checked = !isChecked;
                    errorAlert('Error updating status.');
                }
            });
        } else {
            checkbox.checked = !isChecked;
        }
    });
}

// ------------------------------------------------------------
// 7. EDIT DELIVERY MAN
// ------------------------------------------------------------
const editDeliveryMan = (data) => {
    $('#full_name').val(data.first_name || '');
    $('#last_name').val(data.last_name || '');
    $('#identity_type').val(data.identity_type || '');
    $('#identity_number').val(data.identity_number || '');
    $('#email').val(data.email || '');
    $('#mobile').val(data.mobile_number || '');
    $('#password').val(data.password || '');
    $('#cpassword').val(data.confirm_password || data.password || '');

    const previewSrc = data.image_path ? (imgurl + data.image_path) : 'https://placehold.co/500x500';
    $('#preview-img').attr('src', previewSrc);
    $('#dm-crop-badge').html(`🖼️ <b>Current Image Loaded</b>`).show();
    $('#deliveryman_id').val(data.id);
    deliverymanCroppedData = null; // Unchanged unless user picks a new photo

    $('#form-heading-title').text(`Edit Delivery Man - ${data.first_name} ${data.last_name}`);

    // Parse existing identity images
    imageFiles2 = [];
    updateIdentityImageFiles = [];
    imagePreviewContainer2.innerHTML = '';

    try {
        let multipleImage = data.identity_image;
        if (typeof multipleImage === 'string' && multipleImage.trim() !== '') {
            multipleImage = JSON.parse(multipleImage);
        }
        if (Array.isArray(multipleImage)) {
            updateIdentityImageFiles = [...multipleImage];

            multipleImage.forEach((item) => {
                const imageElement = document.createElement('div');
                imageElement.classList.add('mip');
                imageElement.innerHTML = `
                    <div class="identityimg">
                        <img src="${imgurl + item}" alt="Existing Document">
                        <button type="button" class="delete-icon" title="Remove Document"><i class="bi bi-trash3"></i></button>
                    </div>
                `;

                imagePreviewContainer2.appendChild(imageElement);

                const deleteButton = imageElement.querySelector('.delete-icon');
                deleteButton.addEventListener('click', () => {
                    imageElement.remove();
                    updateIdentityImageFiles = updateIdentityImageFiles.filter((img) => img !== item);
                });
            });
        }
    } catch (e) {
        console.error('Error parsing identity images:', e);
    }

    document.getElementById('add-deliveryman-form').scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    $("#submit-button").hide();
    $("#update-button").show();
};

// ------------------------------------------------------------
// 8. UPDATE DELIVERY MAN DETAILS
// ------------------------------------------------------------
const updateDeliveryMan = async () => {
    const deliveryman_id = $('#deliveryman_id').val();
    const full_name = $('#full_name').val().trim();
    const last_name = $('#last_name').val().trim();
    const identity_type = $('#identity_type').val();
    const identity_number = $('#identity_number').val().trim();
    const email = $('#email').val().trim();
    const mobile = $('#mobile').val().trim();
    const password = $('#password').val().trim();
    const cpassword = $('#cpassword').val().trim();

    if (!full_name || !last_name || !identity_type || identity_type === '0' || !identity_number || !email || !password || !cpassword) {
        errorAlert('Please fill out all required fields.');
        return;
    }

    if (password !== cpassword) {
        errorAlert('Passwords do not match.');
        return;
    }

    const formData = new FormData();
    formData.append('type', 'updateDeliveryManDetails');
    formData.append('deliveryman_id', deliveryman_id);
    formData.append('full_name', full_name);
    formData.append('last_name', last_name);
    formData.append('identity_type', identity_type);
    formData.append('identity_number', identity_number);
    formData.append('email', email);
    formData.append('mobile', mobile);
    formData.append('password', password);
    formData.append('cpassword', cpassword);
    formData.append('imageFiles', JSON.stringify(imageFiles2));
    formData.append('updateIdentityImageFiles', JSON.stringify(updateIdentityImageFiles));

    // If new cropped image is chosen
    if (deliverymanCroppedData) {
        formData.append('deliveryman_image', deliverymanCroppedData.base64);
        formData.append('imageExtension', deliverymanCroppedData.extension || 'jpg');
    }

    $("#update-button").prop("disabled", true).html('<i class="bi bi-hourglass-split"></i> Updating...');

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: formData,
        contentType: false,
        processData: false,
        success: function (response) {
            $("#update-button").prop("disabled", false).html('Update');
            if (response === 'success' || response.trim() === 'success') {
                successAlert('Delivery Man details updated successfully!');
                resetDeliveryManForm();
                loadDeliveryMan();
            } else {
                errorAlert('Something went wrong during update.');
            }
        },
        error: function () {
            $("#update-button").prop("disabled", false).html('Update');
            errorAlert('Error updating delivery man data.');
        }
    });
};

// ------------------------------------------------------------
// 9. FORM RESET
// ------------------------------------------------------------
function resetDeliveryManForm() {
    $('#add-deliveryman-form')[0].reset();
    $('#preview-img').attr('src', 'https://placehold.co/500x500');
    $('#dm-crop-badge').hide().text('');
    $('#deliveryman_id').val('');
    $('#form-heading-title').text('Add New Delivery Man');
    deliverymanCroppedData = null;
    imageFiles2 = [];
    updateIdentityImageFiles = [];
    if (imagePreviewContainer2) {
        imagePreviewContainer2.innerHTML = '';
    }
    $("#submit-button").show();
    $("#update-button").hide();
}

$("#reset-button").on('click', resetDeliveryManForm);

// ------------------------------------------------------------
// 10. DELETE DELIVERY MAN
// ------------------------------------------------------------
const deleteDeliveryMan = async (item) => {
    Swal.fire({
        title: 'Delete Delivery Man?',
        text: `Are you sure you want to delete ${item.first_name || ''} ${item.last_name || ''}? This action cannot be undone.`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#dc2626',
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Yes, delete',
        cancelButtonText: 'Cancel'
    }).then((result) => {
        if (result.isConfirmed) {
            $.ajax({
                url: apiurl,
                type: 'POST',
                data: { type: 'deleteDeliveryMan', id: item.id },
                success: function (response) {
                    if (response !== 'error' && response !== 'null') {
                        successAlert('Delivery Man deleted successfully.');
                        loadDeliveryMan();
                    } else {
                        errorAlert('Failed to delete delivery man.');
                    }
                },
                error: function () {
                    errorAlert('Network error while deleting.');
                }
            });
        }
    });
};
