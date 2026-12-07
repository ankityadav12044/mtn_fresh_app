// ==========================================================================
// Other Setup - MTN Fresh Dashboard Management
// ==========================================================================

// Global active tab state
let currentActiveOtherTab = 'deliveryCharge';

/**
 * Switch active setup tab and render its form + table
 * Strictly NO horizontal scrolling - multi-pill responsive wrap
 */
const switchOtherTab = (tabKey, btn) => {
    if (tabKey === 'changePassword') {
        openModal();
        return;
    }

    currentActiveOtherTab = tabKey;
    $(".other-pill-btn").removeClass("active");
    if (btn) {
        $(btn).addClass("active");
    } else {
        $(`.other-pill-btn[data-tab="${tabKey}"]`).addClass("active");
    }

    switch (tabKey) {
        case 'deliveryCharge':
            delChargeForm();
            break;
        case 'minOrderValue':
            minOrderValueForm();
            break;
        case 'handlingCharge':
            handlingChargeForm();
            break;
        case 'giftProduct':
            addGiftProductForm();
            break;
        case 'deliverySlots':
            handleDeliverySlotSettings();
            break;
        case 'timeSlot':
            handleTimeSlot();
            break;
        case 'billingDetails':
            setBillingDetailsForm();
            break;
        case 'brandsOfTheDay':
            setBrandsOfTheForm();
            break;
        default:
            delChargeForm();
            break;
    }
};

// --------------------------------------------------------------------------
// 1. Delivery Charge Settings
// --------------------------------------------------------------------------
const delChargeForm = () => {
    $(".left-section").html(`
        <div class="del-charge-field">
            <div>
                <h4><i class="bi bi-truck"></i> Set Delivery Charge for your store</h4>
            </div>
            <div class="input-field">
                <label for="deliveryCharge">Enter Delivery Charge (₹)</label>
                <input type="number" id="deliveryCharge" class="input-box" placeholder="e.g. 30">
            </div>
            <div class="input-field">
                <label for="minAmount">Enter Minimum Order Amount (₹)</label>
                <input type="number" id="minAmount" class="input-box" placeholder="e.g. 299">
            </div>
            <button class="set-btn" id="setCharge" onclick="setDelvieryCharge()"><i class="bi bi-plus-circle"></i> Set Charge</button>
        </div>
    `);
    $(".otherResultHeader").html(`Delivery Fees List`);
    loadDeliveryCharge();
};

const setDelvieryCharge = () => {
    let deliveryCharge = $("#deliveryCharge").val();
    let minAmount = $("#minAmount").val();

    if (!deliveryCharge || !minAmount) {
        warningAlert("Please enter both delivery charge and minimum amount");
        return;
    }

    $.ajax({
        url: apiurl,
        type: "POST",
        data: { type: 'setDelvieryCharge', deliveryCharge: deliveryCharge, minAmount: minAmount },
        success: function (response) {
            if (response == 'success') {
                successAlert("Delivery Charge Set Successfully");
                loadDeliveryCharge();
                $("#deliveryCharge").val('');
                $("#minAmount").val('');
            } else {
                errorAlert("Something went wrong");
            }
        }
    });
};

const loadDeliveryCharge = () => {
    $.ajax({
        url: apiurl,
        type: "POST",
        data: { type: 'loadDeliveryCharge' },
        success: function (response) {
            if (response != null && response != 'error') {
                let data = JSON.parse(response);
                data = data.sort((a, b) => a.amount - b.amount);
                let html = `
                    <thead>
                        <tr>
                            <th class="sl">SL</th>
                            <th>Delivery Charge</th>
                            <th>Minimum Amount</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                `;
                data.forEach((item, index) => {
                    let items = JSON.stringify(item);
                    html += `
                        <tr>
                            <td class="sl">${index + 1}</td>
                            <td><strong>₹ ${item.amount}</strong></td>
                            <td>₹ ${item.min_amount}</td>
                            <td>
                                <button class="delete flex" onclick='deleteDelCharge(${items})'><i class="bi bi-trash3"></i> Delete</button>
                            </td>
                        </tr>
                    `;
                });
                html += `</tbody>`;
                $("#otherResult").html(html);
            } else {
                $("#otherResult").html(`<tbody><tr><td colspan="4" style="text-align: center; color: #64748b; padding: 20px;">No delivery charge rules found</td></tr></tbody>`);
            }
        }
    });
};

const deleteDelCharge = async (item) => {
    const result = await showConfirmationDialog('Are you sure you want to delete this delivery fee rule?');
    if (result) {
        $.ajax({
            url: apiurl,
            type: 'POST',
            data: { type: 'deleteDelCharge', id: item.id },
            success: function (response) {
                if (response != 'error' && response != 'null') {
                    successAlert('Successfully Deleted');
                    loadDeliveryCharge();
                } else {
                    errorAlert('Something went wrong');
                }
            }
        });
    }
};

// --------------------------------------------------------------------------
// 2. Minimum Order Value Settings
// --------------------------------------------------------------------------
const minOrderValueForm = () => {
    $(".left-section").html(`
        <div class="del-charge-field">
            <div>
                <h4><i class="bi bi-bag-check"></i> Set Minimum Order Value for your store</h4>
            </div>
            <div class="input-field">
                <label for="minOrderValue">Enter Minimum Order Value (₹)</label>
                <input type="number" id="minOrderValue" class="input-box" placeholder="e.g. 199">
            </div>
            <button class="set-btn" id="setCharge" onclick="setMinOrderValue()"><i class="bi bi-check2"></i> Set Value</button>
        </div>
    `);
    $(".otherResultHeader").html(`Minimum Order Value Rules`);
    loadMinOrderValue();
};

const loadMinOrderValue = () => {
    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'loadMinOrderValue' },
        success: function (response) {
            if (response != null && response != 'error') {
                const isFm = typeof window.isFruitMandiClient === 'function' && window.isFruitMandiClient();
                let data = JSON.parse(response);
                data = data.sort((a, b) =>
                    isFm
                        ? Number(a.min_amount ?? a.amount ?? 0) - Number(b.min_amount ?? b.amount ?? 0)
                        : a.amount - b.amount
                );
                let html = `
                    <thead>
                        <tr>
                            <th class="sl">SL</th>
                            <th>Minimum Order Value</th>
                        </tr>
                    </thead>
                    <tbody>
                `;
                data.forEach((item, index) => {
                    const displayAmount = isFm ? (item.min_amount ?? item.amount ?? 0) : item.amount;
                    html += `
                        <tr>
                            <td class="sl">${index + 1}</td>
                            <td><strong>₹ ${displayAmount}</strong></td>
                        </tr>
                    `;
                });
                html += `</tbody>`;
                $("#otherResult").html(html);
            } else {
                $("#otherResult").html(`<tbody><tr><td colspan="2" style="text-align: center; color: #64748b; padding: 20px;">No minimum order value set</td></tr></tbody>`);
            }
        }
    });
};

const setMinOrderValue = () => {
    let minOrderValue = $("#minOrderValue").val();
    if (!minOrderValue) {
        warningAlert("Please enter a valid minimum order value");
        return;
    }

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'setMinOrderValue', minOrderValue: minOrderValue },
        success: function (response) {
            if (response == 'success') {
                successAlert('Successfully updated minimum order value');
                $("#minOrderValue").val('');
                loadMinOrderValue();
            } else {
                errorAlert('Failed to update minimum order value');
            }
        }
    });
};

// --------------------------------------------------------------------------
// 3. Handling / Bag Charge Settings
// --------------------------------------------------------------------------
const handlingChargeForm = () => {
    $(".left-section").html(`
        <div class="del-charge-field">
            <div>
                <h4><i class="bi bi-handbag"></i> Set Handling / Bag Charge for your store</h4>
            </div>
            <div class="input-field">
                <label for="handlingCharge">Enter Handling / Bag Charge (₹)</label>
                <input type="number" id="handlingCharge" class="input-box" placeholder="e.g. 5">
            </div>
            <button class="set-btn" id="setCharge" onclick="setHandlingCharge()"><i class="bi bi-check2"></i> Set Charge</button>
        </div>
    `);
    $(".otherResultHeader").html(`Current Handling Charges`);
    loadHandlingCharge();
};

const setHandlingCharge = () => {
    let handlingCharge = $("#handlingCharge").val();
    if (!handlingCharge) {
        warningAlert("Please enter handling charge");
        return;
    }

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'setHandlingCharge', handlingCharge: handlingCharge },
        success: function (response) {
            if (response == 'success') {
                successAlert('Successfully updated handling charge');
                $("#handlingCharge").val('');
                loadHandlingCharge();
            } else {
                errorAlert('Failed to update handling charge');
            }
        }
    });
};

const loadHandlingCharge = () => {
    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'loadHandlingCharge' },
        success: function (response) {
            if (response != null && response != 'error') {
                let data = JSON.parse(response);
                data = data.sort((a, b) => a.amount - b.amount);
                let html = `
                    <thead>
                        <tr>
                            <th class="sl">SL</th>
                            <th>Handling Charge</th>
                        </tr>
                    </thead>
                    <tbody>
                `;
                data.forEach((item, index) => {
                    html += `
                        <tr>
                            <td class="sl">${index + 1}</td>
                            <td><strong>₹ ${item.min_amount}</strong></td>
                        </tr>
                    `;
                });
                html += `</tbody>`;
                $("#otherResult").html(html);
            } else {
                $("#otherResult").html(`<tbody><tr><td colspan="2" style="text-align: center; color: #64748b; padding: 20px;">No handling charge found</td></tr></tbody>`);
            }
        }
    });
};

// --------------------------------------------------------------------------
// 4. Free Gift Product Scheme
// --------------------------------------------------------------------------
const addGiftProductForm = () => {
    $(".left-section").html(`
        <div class="del-charge-field">
            <div>
                <h4><i class="bi bi-gift"></i> Set Gift Product for your store</h4>
            </div>
            <div class="input-field">
                <label for="productName">Product Name</label>
                <input type="text" id="productName" class="input-box" placeholder="e.g. Free Organic Honey Jar">
            </div>
            <div class="input-field">
                <label for="productPhoto">Gift Product Image</label>
                <input type="file" id="productPhoto" class="input-box" accept="image/*">
            </div>
            <div class="input-field">
                <label for="giftProductQty">Gift Product Quantity</label>
                <input type="number" id="giftProductQty" class="input-box" placeholder="e.g. 100">
            </div>
            <div class="input-field">
                <label for="unit">Select Unit</label>
                <select id="unit" name="unit" class="input-box" required>
                    <option value="">Select Unit</option>
                    <option value="gm">gm</option>
                    <option value="kg">kg</option>
                    <option value="ml">ml</option>
                    <option value="liter">liter</option>
                    <option value="packet">Packet</option>
                    <option value="bottle">Bottle</option>
                    <option value="can">Can</option>
                    <option value="jar">Jar</option>
                    <option value="tin">Tin</option>
                    <option value="sachet">Sachet</option>
                    <option value="bar">Bar</option>
                    <option value="box">Box</option>
                    <option value="tray">Tray</option>
                    <option value="pieces">Pieces</option>
                    <option value="bunch">Bunch</option>
                    <option value="dozen">Dozen</option>
                    <option value="pack">Pack</option>
                    <option value="unit">Unit</option>
                </select>
            </div>
            <button class="set-btn" id="setCharge" onclick="addGiftProduct()"><i class="bi bi-plus-circle"></i> Add Gift Product</button>
        </div>
    `);
    $(".otherResultHeader").html(`Free Gift Products List`);
    loadGiftProduct();
};

const loadGiftProduct = () => {
    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'loadGiftProduct' },
        success: function (response) {
            if (response != null && response != 'error') {
                let data = JSON.parse(response);
                let html = `
                    <thead>
                        <tr>
                            <th class="sl">SL</th>
                            <th>Name</th>
                            <th>Image</th>
                            <th>Quantity</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                `;
                data.forEach((item, index) => {
                    const isFm = typeof window.isFruitMandiClient === 'function' && window.isFruitMandiClient();
                    const actionBtn = isFm
                        ? `<button class="delete flex" data-id="${String(item.id || '')}" onclick="deleteGiftProductById(this.dataset.id)"><i class="bi bi-trash3"></i> Delete</button>`
                        : `<button class="delete flex" onclick='deleteGiftProduct(${JSON.stringify(item)})'><i class="bi bi-trash3"></i> Delete</button>`;
                    html += `
                        <tr>
                            <td class="sl">${index + 1}</td>
                            <td><strong>${item.name}</strong></td>
                            <td><img src="${imgurl + item.image_path}" alt="${item.name}" /></td>
                            <td>${item.quantity} ${item.unit}</td>
                            <td>
                                ${actionBtn}
                            </td>
                        </tr>
                    `;
                });
                html += `</tbody>`;
                $("#otherResult").html(html);
            } else {
                $("#otherResult").html(`<tbody><tr><td colspan="5" style="text-align: center; color: #64748b; padding: 20px;">No gift products found</td></tr></tbody>`);
            }
        }
    });
};

const addGiftProduct = () => {
    let productName = $("#productName").val();
    let giftProductQty = $("#giftProductQty").val();
    let unit = $("#unit").val();
    const file = $('#productPhoto')[0].files[0];

    if (!productName) {
        warningAlert('Please enter valid product name');
        return;
    }
    if (!giftProductQty) {
        warningAlert('Please enter valid quantity');
        return;
    }
    if (!unit) {
        warningAlert('Please select a valid unit');
        return;
    }
    if (!file) {
        errorAlert('Please select an image file');
        return;
    }

    const reader = new FileReader();
    reader.onload = function (e) {
        const base64Image = e.target.result;
        const rawExt = (file.name && file.name.includes('.') ? file.name.split('.').pop() : 'jpg').toLowerCase();
        const fileExtension = ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(rawExt) ? rawExt : 'jpg';
        $.ajax({
            url: apiurl,
            type: 'POST',
            data: {
                type: 'addGiftProduct',
                productName: productName,
                unit: unit,
                giftProductQty: giftProductQty,
                categoryImage: base64Image,
                imageExtension: fileExtension
            },
            success: function (response) {
                if (response == 'success') {
                    successAlert('Successfully added gift product');
                    addGiftProductForm();
                } else {
                    errorAlert('Something went wrong');
                }
            },
            error: function () {
                alert('Error submitting gift product data.');
            }
        });
    };
    reader.readAsDataURL(file);
};

const deleteGiftProductById = (id) => {
    return deleteGiftProduct({ id: id });
};

const deleteGiftProduct = async (item) => {
    const result = await showConfirmationDialog('Are you sure you want to delete this gift product?');
    if (result) {
        $.ajax({
            url: apiurl,
            type: 'POST',
            data: { type: 'deleteGiftProduct', id: item.id },
            success: function (response) {
                if (response == 'success') {
                    successAlert('Successfully deleted gift product');
                    loadGiftProduct();
                } else {
                    errorAlert('Failed to delete gift product');
                }
            }
        });
    }
};

// --------------------------------------------------------------------------
// 5. Billing Details Settings
// --------------------------------------------------------------------------
const setBillingDetailsForm = () => {
    $(".left-section").html(`
        <div class="del-charge-field">
            <div>
                <h4><i class="bi bi-receipt"></i> Set Billing & Invoice Details</h4>
            </div>
            <div class="input-field">
                <label for="billing_addresss">Store Billing Address</label>
                <input type="text" id="billing_addresss" class="input-box" placeholder="Enter full store address">
            </div>
            <div class="input-field">
                <label for="billing_number">Official Phone Number</label>
                <input type="number" id="billing_number" class="input-box" placeholder="Enter 10-digit mobile or phone number">
            </div>
            <button class="set-btn" id="setCharge" onclick="setBillingAddress()"><i class="bi bi-check2"></i> Save Billing Details</button>
        </div>
    `);
    $(".otherResultHeader").html(`Current Billing Details`);
    loadBillingDetails();
};

const loadBillingDetails = () => {
    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'loadBillingDetails' },
        success: function (response) {
            if (response != null && response != 'error') {
                let data = JSON.parse(response);
                let html = `
                    <thead>
                        <tr>
                            <th>Store Address</th>
                            <th>Phone Number</th>
                        </tr>
                    </thead>
                    <tbody>
                `;
                data.forEach((item) => {
                    html += `
                        <tr>
                            <td class="sl" style="font-weight: 500;">${item.address}</td>
                            <td><strong>${item.phone_number}</strong></td>
                        </tr>
                    `;
                });
                html += `</tbody>`;
                $("#otherResult").html(html);
            } else {
                $("#otherResult").html(`<tbody><tr><td colspan="2" style="text-align: center; color: #64748b; padding: 20px;">No billing details found</td></tr></tbody>`);
            }
        }
    });
};

const setBillingAddress = () => {
    let billing_addresss = $("#billing_addresss").val();
    let billing_number = $("#billing_number").val();

    if (!billing_addresss || billing_addresss.trim() === '') {
        errorAlert('Please enter a valid billing address');
        return;
    }
    if (!billing_number || billing_number.trim() === '') {
        errorAlert('Please enter a valid phone number');
        return;
    }

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'setBillingAddress', address: billing_addresss, phone_number: billing_number },
        success: function (response) {
            if (response == 'success') {
                successAlert('Billing details successfully saved');
                loadBillingDetails();
            } else {
                errorAlert('Something went wrong');
            }
        }
    });
};

// --------------------------------------------------------------------------
// 6. Brands of the Day
// --------------------------------------------------------------------------
const setBrandsOfTheForm = async () => {
    let brandOptions = '<option value="" selected disabled hidden>Select Brand</option>';
    await $.ajax({
        url: apiurl,
        type: 'POST',
        data: { 'type': 'loadBrands' },
        success: function (response) {
            if (response != null && response != 'error') {
                let data = JSON.parse(response);
                data.forEach((item) => {
                    brandOptions += `<option value="${item.id}">${item.name}</option>`;
                });
            } else {
                brandOptions = `<option value="" selected disabled hidden>No brands found</option>`;
            }
        }
    });

    $(".left-section").html(`
        <div class="select_field del-charge-field">
            <div>
                <h4><i class="bi bi-star"></i> Featured Brand of the Day</h4>
            </div>
            <div class="input-field">
                <label for="brand_name">Select Active Brand</label>
                <select id="brand_name" name="brand-name" class="input-box">
                    ${brandOptions}
                </select>
            </div>
            <button class="set-btn" id="setCharge" onclick="setBrandsOfTheWay()"><i class="bi bi-check2"></i> Set Brand of the Day</button>
        </div>
    `);
    $(".otherResultHeader").html(`Current Brands of the Day`);
    loadBrandsOfTheDay();
};

const setBrandsOfTheWay = () => {
    let brand_id = $("#brand_name").val();
    if (!brand_id) {
        warningAlert('Please select a brand from dropdown');
        return;
    }

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'setBrandsOfTheWay', id: brand_id },
        success: function (response) {
            if (response == 'success') {
                successAlert('Brand of the Day updated successfully');
                loadBrandsOfTheDay();
            } else {
                errorAlert('Something went wrong');
            }
        }
    });
};

const loadBrandsOfTheDay = () => {
    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'getBrandsOfTheDay' },
        success: function (response) {
            if (response != null && response != 'error') {
                let data = JSON.parse(response);
                let html = `
                    <thead>
                        <tr>
                            <th class="sl">ID</th>
                            <th>Brand Name</th>
                            <th>Brand Logo</th>
                        </tr>
                    </thead>
                    <tbody>
                `;
                data.forEach((item) => {
                    html += `
                        <tr>
                            <td class="sl">${item.id}</td>
                            <td><strong>${item.name}</strong></td>
                            <td><img src="${imgurl + item.logo_path}" width="50" alt="${item.name}" /></td>
                        </tr>
                    `;
                });
                html += `</tbody>`;
                $("#otherResult").html(html);
            } else {
                $("#otherResult").html(`<tbody><tr><td colspan="3" style="text-align: center; color: #64748b; padding: 20px;">No brands of the day set</td></tr></tbody>`);
            }
        }
    });
};

// --------------------------------------------------------------------------
// 7. Time Slots Settings
// --------------------------------------------------------------------------
const handleTimeSlot = () => {
    $(".left-section").html(`
        <div class="del-charge-field">
            <div>
                <h4><i class="bi bi-clock-history"></i> Set Delivery Time Slot</h4>
            </div>
            <div class="time_slot_field">
                <div class="input-field">
                    <label for="start-time">Start Time</label>
                    <input type="time" id="start-time" name="start-time" class="input-box">
                </div>
                <div class="input-field">
                    <label for="end-time">End Time</label>
                    <input type="time" id="end-time" name="end-time" class="input-box">
                </div>
            </div>
            <button class="set-btn" id="setCharge" onclick="setTimeSlot()"><i class="bi bi-plus-circle"></i> Add Time Slot</button>
        </div>
    `);
    $(".otherResultHeader").html(`Active Delivery Time Slots`);
    loadTimeSlot();
};

function formatTime(timeStr) {
    const [hour, minute] = timeStr.split(':');
    const h = parseInt(hour);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hr12 = h % 12 === 0 ? 12 : h % 12;
    return `${hr12}:${minute} ${ampm}`;
}

function setTimeSlot() {
    const start = document.getElementById('start-time').value;
    const end = document.getElementById('end-time').value;

    if (start && end) {
        const slot = `${formatTime(start)} - ${formatTime(end)}`;
        $.ajax({
            url: apiurl,
            type: 'POST',
            data: { type: 'setTimeSlot', slot: slot },
            success: function (response) {
                if (response == 'success') {
                    successAlert('Time Slot Set Successfully');
                    loadTimeSlot();
                } else {
                    errorAlert('Something went wrong');
                }
            }
        });
    } else {
        warningAlert("Please select both start time and end time");
    }
}

const loadTimeSlot = () => {
    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'loadTimeSlot' },
        success: function (response) {
            if (response != null && response != 'error') {
                let data = JSON.parse(response);
                let html = `
                    <thead>
                        <tr>
                            <th class="sl">ID</th>
                            <th>Time Slot Window</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                `;
                data.forEach((item) => {
                    html += `
                        <tr>
                            <td class="sl">${item.id}</td>
                            <td><strong>${item.slot}</strong></td>
                            <td><button class="delete_btn" onclick="deleteTimeSlot(${item.id})"><i class="bi bi-trash3"></i> Delete</button></td>
                        </tr>
                    `;
                });
                html += `</tbody>`;
                $("#otherResult").html(html);
            } else {
                $("#otherResult").html(`<tbody><tr><td colspan="3" style="text-align: center; color: #64748b; padding: 20px;">No time slots configured</td></tr></tbody>`);
            }
        }
    });
};

const deleteTimeSlot = async (id) => {
    const result = await showConfirmationDialog('Are you sure you want to delete this time slot?');
    if (result) {
        $.ajax({
            url: apiurl,
            type: 'POST',
            data: { type: 'deleteTimeSlot', id: id },
            success: function (response) {
                if (response == 'success') {
                    successAlert('Time Slot Deleted Successfully');
                    loadTimeSlot();
                } else {
                    errorAlert('Something went wrong');
                }
            }
        });
    }
};

// --------------------------------------------------------------------------
// 8. Delivery Range & Slots Settings (5 KM / 15 KM Radius)
// --------------------------------------------------------------------------
const handleDeliverySlotSettings = () => {
    $(".left-section").html(`
        <div class="del-charge-field">
            <div>
                <h4><i class="bi bi-geo-alt-fill"></i> Delivery Range & Slots Settings</h4>
                <p style="font-size: 12.5px; color: #64748b; margin: 4px 0 16px 0;">
                    Configure store GPS location, Quick Delivery radius (within 5 KM), and Scheduled Delivery limits (5 - 15 KM).
                </p>
            </div>

            <!-- Store Center Coordinates -->
            <div style="background: #f8fafc; border: 1.5px solid #cbd5e1; padding: 14px; border-radius: 10px; margin-bottom: 14px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                    <strong style="font-size: 13px; color: #0f172a;">📍 Store / Warehouse Center Location:</strong>
                    <button type="button" class="btn" style="font-size: 11px; padding: 5px 9px; background: #005555; color: #ffffff; border-radius: 6px; cursor: pointer; border: none;" onclick="useCurrentLocationForStore()">
                        <i class="bi bi-crosshair"></i> Auto-Detect GPS
                    </button>
                </div>
                <div class="input-field" style="margin-top: 6px; margin-bottom: 10px;">
                    <label>Store Name / Outlet:</label>
                    <input type="text" id="slot-store-name" class="input-box" placeholder="MTN Fresh Main Store">
                </div>
                <div class="input-field" style="margin-top: 6px; margin-bottom: 10px;">
                    <label>Store Address:</label>
                    <input type="text" id="slot-store-address" class="input-box" placeholder="e.g. Kankarbagh Main Road, Patna, Bihar">
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                    <div class="input-field" style="margin-top: 6px;">
                        <label>Store Latitude:</label>
                        <input type="number" step="any" id="slot-store-lat" class="input-box" onwheel="this.blur()" placeholder="25.594095">
                    </div>
                    <div class="input-field" style="margin-top: 6px;">
                        <label>Store Longitude:</label>
                        <input type="number" step="any" id="slot-store-lng" class="input-box" onwheel="this.blur()" placeholder="85.137566">
                    </div>
                </div>
            </div>

            <!-- Quick Delivery Range (Zone 1) -->
            <div style="background: #f0fdf4; border: 1.5px solid #86efac; padding: 14px; border-radius: 10px; margin-bottom: 14px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <strong style="font-size: 13.5px; color: #065f46;">⚡ Zone 1: Quick / Express Delivery</strong>
                    <label style="font-size: 12px; font-weight: 700; color: #065f46; cursor: pointer; display: flex; align-items: center; gap: 4px;">
                        <input type="checkbox" id="slot-quick-enabled" checked> Active
                    </label>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                    <div class="input-field" style="margin-top: 6px;">
                        <label>Max Distance (KM):</label>
                        <input type="number" step="any" id="slot-quick-max-km" class="input-box" onwheel="this.blur()" value="5.0">
                    </div>
                    <div class="input-field" style="margin-top: 6px;">
                        <label>Delivery Tag Text:</label>
                        <input type="text" id="slot-quick-time-text" class="input-box" value="10 - 15 Mins">
                    </div>
                </div>
                <p style="font-size: 11.5px; color: #047857; margin-top: 8px; line-height: 1.4;">
                    Customers within this radius see both <strong>"Quick Delivery"</strong> AND <strong>"Scheduled Delivery Slots"</strong>.
                </p>
            </div>

            <!-- Scheduled Delivery Range (Zone 2) -->
            <div style="background: #fffbeb; border: 1.5px solid #fcd34d; padding: 14px; border-radius: 10px; margin-bottom: 16px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <strong style="font-size: 13.5px; color: #92400e;">📅 Zone 2: Scheduled Delivery Slots</strong>
                    <label style="font-size: 12px; font-weight: 700; color: #92400e; cursor: pointer; display: flex; align-items: center; gap: 4px;">
                        <input type="checkbox" id="slot-sched-enabled" checked> Active
                    </label>
                </div>
                <div class="input-field" style="margin-top: 6px;">
                    <label>Max Delivery Limit (KM):</label>
                    <input type="number" step="any" id="slot-sched-max-km" class="input-box" onwheel="this.blur()" value="15.0">
                </div>
                <p style="font-size: 11.5px; color: #b45309; margin-top: 8px; line-height: 1.4;">
                    Customers between 5 KM to 15 KM only receive <strong>"Scheduled Delivery Slots"</strong>. Addresses beyond 15 KM are blocked.
                </p>
            </div>

            <button class="set-btn" id="saveDeliverySettingsBtn" onclick="saveDeliverySlotSettings()" style="width: 100%;">
                <i class="bi bi-check2-circle"></i> Save Delivery & Range Settings
            </button>
        </div>
    `);

    $(".otherResultHeader").html(`Active Time Slots (For Scheduled Orders)`);
    loadDeliverySlotSettingsForm();
    loadTimeSlot();
};

const loadDeliverySlotSettingsForm = () => {
    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'getDeliverySlotSettings' },
        success: function (response) {
            try {
                const res = typeof response === 'string' ? JSON.parse(response) : response;
                if (res && res.success && res.data) {
                    const d = res.data;
                    $('#slot-store-name').val(d.store_name || '');
                    $('#slot-store-address').val(d.store_address || '');
                    $('#slot-store-lat').val(d.store_lat || 25.594095);
                    $('#slot-store-lng').val(d.store_lng || 85.137566);
                    $('#slot-quick-enabled').prop('checked', d.quick_delivery_enabled == 1);
                    $('#slot-quick-max-km').val(d.quick_delivery_max_km || 5.0);
                    $('#slot-quick-time-text').val(d.quick_delivery_time_text || '10 - 15 Mins');
                    $('#slot-sched-enabled').prop('checked', d.scheduled_delivery_enabled == 1);
                    $('#slot-sched-max-km').val(d.scheduled_delivery_max_km || 15.0);
                }
            } catch (err) {
                console.warn('Error parsing delivery settings:', err);
            }
        }
    });
};

const saveDeliverySlotSettings = () => {
    const payload = {
        type: 'updateDeliverySlotSettings',
        store_name: $('#slot-store-name').val(),
        store_address: $('#slot-store-address').val(),
        store_lat: $('#slot-store-lat').val(),
        store_lng: $('#slot-store-lng').val(),
        quick_delivery_enabled: $('#slot-quick-enabled').is(':checked') ? 1 : 0,
        quick_delivery_max_km: $('#slot-quick-max-km').val(),
        quick_delivery_time_text: $('#slot-quick-time-text').val(),
        scheduled_delivery_enabled: $('#slot-sched-enabled').is(':checked') ? 1 : 0,
        scheduled_delivery_max_km: $('#slot-sched-max-km').val(),
        road_factor: 1.25,
    };

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: payload,
        success: function (response) {
            try {
                const res = typeof response === 'string' ? JSON.parse(response) : response;
                if (res && res.success) {
                    successAlert('Delivery & Range Settings Saved Successfully!');
                } else {
                    errorAlert(res.message || 'Failed to save settings');
                }
            } catch (e) {
                successAlert('Delivery Settings Updated');
            }
        },
        error: function () {
            errorAlert('Network error saving settings');
        }
    });
};

const useCurrentLocationForStore = () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                $('#slot-store-lat').val(pos.coords.latitude.toFixed(6));
                $('#slot-store-lng').val(pos.coords.longitude.toFixed(6));
                successAlert(`Detected GPS: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
            },
            (err) => {
                alert('Could not detect location. Please check browser location permissions.');
            }
        );
    } else {
        alert('Geolocation is not supported by your browser.');
    }
};

// --------------------------------------------------------------------------
// 9. Dashboard Change Password Modal
// --------------------------------------------------------------------------
function openModal() {
    const modal = document.getElementById('passwordModal');
    if (modal) modal.style.display = 'flex';
}

function closeModal() {
    const modal = document.getElementById('passwordModal');
    if (modal) modal.style.display = 'none';

    // Clear password inputs
    const cur = document.getElementById('currentPassword');
    const np = document.getElementById('newPassword');
    const cp = document.getElementById('confirmPassword');
    if (cur) cur.value = '';
    if (np) np.value = '';
    if (cp) cp.value = '';
}

function savePassword() {
    const current = document.getElementById('currentPassword').value;
    const newPass = document.getElementById('newPassword').value;
    const confirm = document.getElementById('confirmPassword').value;

    if (!current || !newPass || !confirm) {
        errorAlert('Please fill out all fields.');
        return;
    }

    if (newPass !== confirm) {
        errorAlert('New passwords do not match.');
        return;
    }

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'changePassword', current: current, newPass: newPass },
        success: function (response) {
            if (response == 'success') {
                successAlert('Password successfully updated');
                closeModal();
            } else {
                errorAlert(response || 'Failed to update password');
            }
        },
        error: function () {
            errorAlert('Request failed to update password');
        }
    });
}

// Backward compatibility helper
const hideSection = () => {
    if ($(".options-dropdown").length) {
        $(".options-dropdown").toggle();
    }
};

// Expose all interactive functions to global window scope so HTML onclick handlers always find them
window.switchOtherTab = switchOtherTab;
window.delChargeForm = delChargeForm;
window.setDelvieryCharge = setDelvieryCharge;
window.loadDeliveryCharge = loadDeliveryCharge;
window.deleteDelCharge = deleteDelCharge;
window.minOrderValueForm = minOrderValueForm;
window.setMinOrderValue = setMinOrderValue;
window.loadMinOrderValue = loadMinOrderValue;
window.handlingChargeForm = handlingChargeForm;
window.setHandlingCharge = setHandlingCharge;
window.loadHandlingCharge = loadHandlingCharge;
window.addGiftProductForm = addGiftProductForm;
window.addGiftProduct = addGiftProduct;
window.loadGiftProduct = loadGiftProduct;
window.deleteGiftProduct = deleteGiftProduct;
window.setBillingDetailsForm = setBillingDetailsForm;
window.setBillingAddress = setBillingAddress;
window.loadBillingDetails = loadBillingDetails;
window.setBrandsOfTheForm = setBrandsOfTheForm;
window.setBrandsOfTheWay = setBrandsOfTheWay;
window.loadBrandsOfTheDay = loadBrandsOfTheDay;
window.handleTimeSlot = handleTimeSlot;
window.setTimeSlot = setTimeSlot;
window.loadTimeSlot = loadTimeSlot;
window.deleteTimeSlot = deleteTimeSlot;
window.handleDeliverySlotSettings = handleDeliverySlotSettings;
window.saveDeliverySlotSettings = saveDeliverySlotSettings;
window.loadDeliverySlotSettingsForm = loadDeliverySlotSettingsForm;
window.useCurrentLocationForStore = useCurrentLocationForStore;
window.openModal = openModal;
window.closeModal = closeModal;
window.savePassword = savePassword;
window.hideSection = hideSection;
