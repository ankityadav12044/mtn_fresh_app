
let products = []; let subcategories = [];

const loadProduct = async () => {
    await $.ajax({
        url: apiurl,
        type: 'POST',
        data: { 'type': 'loadPosProduct' },
        success: function (response) {
            if (response != null && response != 'error') {
                products = JSON.parse(response);
                //  renderProducts();
                filterProducts();
            }
        }
    })
}


const loadSubCategoryList = async () => {

    await $.ajax({
        url: apiurl,
        type: 'POST',
        data: { 'type': 'loadSubCategory' },
        success: function (response) {
            if (response != null && response != 'error') {
                let data = JSON.parse(response);
                subcategories = data;
                const subcategoryFilter = document.getElementById("subcategory-filter");
                subcategoryFilter.innerHTML = '<option value="all">All Subcategories</option>';
                data.forEach(subcategory => {
                    subcategoryFilter.innerHTML += `<option value="${subcategory.under_category}">${subcategory.name}</option>`;
                });
            } else {

            }
        }
    })
}

const itemsPerPage = 10;
let currentPage = 1;
let filteredProducts = [...products];

function renderProducts() {
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const visibleProducts = filteredProducts.slice(start, end);

    const productContainer = document.getElementById("product-list");
    productContainer.innerHTML = "";

    visibleProducts.forEach(product => {

        let items = JSON.stringify(product).replace(/'/g, '`');;

        let btnSection = `
        <button class="add-to-cart add-to-cart${product.p_id}" onclick='addToCart(${items})'><i class="bi bi-cart4"></i> Add </button>
                <div class="btn-section btn-section${product.p_id}">
                    <i class="bi bi-dash-lg" onclick='cartDec(${items})'></i>
                    <p class="nop${product.p_id}">1 </p>
                    <i class="bi bi-plus-lg" onclick='cartInc(${items})'></i>
                 </div>
        `;

        if (product.isvarient == 'true') {
            btnSection = `
            <button class="add-to-cart add-to-cart${product.p_id}" onclick='addToCartHasOption(${items})'><i class="bi bi-cart4"></i> Option </button>
            `;
        }


        productContainer.innerHTML += `
            <div class="product">
                <img src="${imgurl + product.image_path}" alt="${product.name}">
                <h4>${product.name}</h4>
                <p style="margin-bottom:10px;">${product.quantity} ${product.unit}</p>
                <p>Rs.${product.selling_price} /-</p>
                ${btnSection}
            </div>
        `;
    });
}

function renderPagination() {
    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
    const paginationContainer = document.getElementById("pagination");
    paginationContainer.innerHTML = "";

    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    if (currentPage > 1) {
        paginationContainer.innerHTML += `
            <button class="nav-button" onclick="goToPage(currentPage - 1)">Previous</button>
        `;
    }

    for (let i = startPage; i <= endPage; i++) {
        paginationContainer.innerHTML += `
            <button class="${i === currentPage ? 'active' : ''}" onclick="goToPage(${i})">${i}</button>
        `;
    }

    if (currentPage < totalPages) {
        paginationContainer.innerHTML += `
            <button class="nav-button" onclick="goToPage(currentPage + 1)">Next</button>
        `;
    }
}

function goToPage(page) {
    if (page < 1 || page > Math.ceil(filteredProducts.length / itemsPerPage)) return;
    currentPage = page;
    renderProducts();
    renderPagination();
}



function filterProducts() {
    const category = document.getElementById("category-filter").value;
    const subcategory = document.getElementById("subcategory-filter").value;
    const searchValue = document.getElementById("search-box").value.toLowerCase();

    filteredProducts = products.filter(product => {
        return (
            (category === "all" || product.under_category === category) &&
            (subcategory === "all" || product.under_subcategory === subcategory) &&
            (product.name.toLowerCase().includes(searchValue) || product.sku_number.toLowerCase().includes(searchValue))
        );
    });

    currentPage = 1;
    renderProducts();
    renderPagination();
}

document.getElementById("category-filter").addEventListener("change", (e) => {
    const categoryId = e.target.value;

    renderSubcategories(categoryId);
    // filterProducts()

    filterProducts();
});

document.getElementById("subcategory-filter").addEventListener("change", filterProducts);
document.getElementById("search-box").addEventListener("input", filterProducts);



const loadCategoryList = () => {

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { 'type': 'loadCategory' },
        success: function (response) {
            if (response != null || response != 'error') {
                let data = JSON.parse(response);

                let categoryList = ' <option value="all">All Categories</option>';
                data.forEach((item, index) => {
                    categoryList += `
                        <option value="${item.id}">${item.name}</option>
                        `;
                })
                $("#category-filter").html(categoryList);
            }
        }
    })

}


function renderSubcategories(categoryId) {

    const subcategoryFilter = document.getElementById("subcategory-filter");
    subcategoryFilter.innerHTML = '<option value="all">All Subcategories</option>';

    const filteredSubcategories = subcategories.filter(
        subcategory => categoryId === "all" || subcategory.under_category === categoryId
    );

    filteredSubcategories.forEach(subcategory => {
        subcategoryFilter.innerHTML += `<option value="${subcategory.id}">${subcategory.name}</option>`;
    });
}


// load all user 

const loadAllUserList = () => {
    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'loadAllPosUser' },
        success: function (response) {
            let userlist = '<option value="0">Walk In Customer (Counter Sale)</option>';
            if (response != 'error' && response != null) {
                try {
                    let data = JSON.parse(response);
                    data.forEach((item) => {
                        let name = item.username ? item.username : 'Customer';
                        userlist += `<option value="${item.mobile_number}">${item.mobile_number} (${name})</option>`;
                    });
                } catch (e) {}
            }
            $("#customer-select").html(userlist);
            if ($.fn.select2) {
                $('#customer-select').val('0').trigger('change');
            }
        }
    })
}



const addNewCustomer = () => {

    $(".wrapper-overlay").addClass('active');
    $(".modal-container").addClass('active');
    $('body').css('overflow', 'hidden');
}

$(".close-btn").click(() => {
    $(".wrapper-overlay").removeClass('active');
    $(".modal-container").removeClass('active');
    $('body').css('overflow', 'auto');
})

$(".edit-btn").click(() => {
    $(".wrapper-overlay").addClass('active');
    $(".d-modal").addClass('active');
    $('body').css('overflow', 'hidden');
})

$(".cancel-discount-modal").click(() => {
    $(".wrapper-overlay").removeClass('active');
    $(".d-modal").removeClass('active');
    $('body').css('overflow', 'auto');
})




function addToCart(item) {
    item = JSON.stringify(item).replace(/`/g, "'");
    item = JSON.parse(item);

    let p_id = item.p_id;
    const product = products.filter(p => p.p_id == p_id)[0]; // Get the product details
    console.log(item);

    // Retrieve cartData from localStorage
    let nop = $(`.nop${p_id}`).html();
    let cartData = JSON.parse(localStorage.getItem('cartData')) || [];

    // Check if the product already exists in the cart
    const existingProduct = cartData.find(p => p.p_id === p_id);

    if (existingProduct) {
        if (parseInt(item.stock) <= parseInt(existingProduct.nop)) {
            errorAlert('Out of stock');
            return;
        }
        existingProduct.nop++;
        $(`.nop${p_id}`).html(existingProduct.nop);
    } else {
        if (parseInt(item.stock) < 1) {
            errorAlert('Out of stock');
            return;
        }
        cartData.push({
            v_id: 0,
            p_id: product.p_id,
            name: product.name,
            image_path: product.image_path,
            selling_price: product.selling_price,
            purchase_price: product.purchase_price,
            mrp: product.mrp,
            unit: product.unit,
            qty: product.quantity,
            nop: 1 // Initialize quantity
        });
        $(`.nop${p_id}`).html('1');
    }

    // Save the updated cartData back to localStorage
    localStorage.setItem('cartData', JSON.stringify(cartData));

    $(`.add-to-cart${p_id}`).hide();
    $(`.btn-section${p_id}`).css('display', 'flex');


    renderCartProduct();

}

const cartInc = (item) => {
    item = JSON.stringify(item).replace(/`/g, "'");
    item = JSON.parse(item);
    let p_id = item.p_id;

    let vid = item.vid || 0;

    let cartData = JSON.parse(localStorage.getItem('cartData')) || [];

    const existingProduct = cartData.find(p => p.p_id == p_id && p.v_id == vid);
    if (!existingProduct) return;

    if (parseInt(item.stock) <= parseInt(existingProduct.nop)) {
        errorAlert('Out of stock');
        return;
    }

    existingProduct.nop++;

    $(`.nop${p_id}`).html(existingProduct.nop);

    localStorage.setItem('cartData', JSON.stringify(cartData));

    renderCartProduct();
}

const cartDec = (item) => {
    item = JSON.stringify(item).replace(/`/g, "'");
    item = JSON.parse(item);
    let p_id = item.p_id;
    let vid = item.vid || 0;
    let nop = $(`.nop${p_id}`).html();
    nop = parseInt(nop);
    nop--;
    // $(`.nop${p_id}`).html(nop);

    let cartData = JSON.parse(localStorage.getItem('cartData')) || [];

    const existingProduct = cartData.find(p => p.p_id == p_id && p.v_id == vid);

    if (nop <= 0) {

        cartData = cartData.filter(
            p => !(p.p_id == p_id && p.v_id == vid)
        );
        $(`.add-to-cart${p_id}`).show();
        $(`.btn-section${p_id}`).hide();
        $(`.nop${p_id}`).html('1');

    } else {

        existingProduct.nop--;

        $(`.nop${p_id}`).html(existingProduct.nop);

    }

    localStorage.setItem('cartData', JSON.stringify(cartData));

    renderCartProduct();
}

const deleteCartData = (p_id, v_id) => {
    let cartData = JSON.parse(localStorage.getItem('cartData')) || [];

    // const existingProduct = cartData.find(p => p.p_id === p_id);
    cartData = cartData.filter(
        p => !(p.p_id == p_id && p.v_id == v_id)
    );

    // console.log(cartData ,cartDatatemp);
    // exit;

    $(`.add-to-cart${p_id}`).show();
    $(`.btn-section${p_id}`).hide();
    $(`.nop${p_id}`).html('1');

    localStorage.setItem('cartData', JSON.stringify(cartData));

    renderCartProduct();
}




function updateCartQuantity(p_id, newQuantity, v_id) {
    let cartData = JSON.parse(localStorage.getItem('cartData')) || [];
    const existingProduct = cartData.find(p => p.p_id == p_id && p.v_id == v_id);

    if (existingProduct) {
        newQuantity = parseInt(newQuantity);
        if (newQuantity <= 0) {
            // Remove product if quantity is 0 or less
            cartData = cartData.filter(p => p.p_id != p_id);
            $(`.add-to-cart${p_id}`).show();
            $(`.btn-section${p_id}`).hide();
            $(`.nop${p_id}vid${v_id}`).html('1');
        } else {
            // Update quantity
            existingProduct.nop = newQuantity;
        }
        localStorage.setItem('cartData', JSON.stringify(cartData));
        renderCartProduct();

        $(`.quantity${p_id}vid${v_id}`).focus();
    }
}


const renderCartProduct = () => {
    let cartData = JSON.parse(localStorage.getItem('cartData')) || [];
    let totalSellingPrice = 0; // Initialize total selling price
    let totalMRP = 0; // Initialize total MRP
    let cartItems = '';

    let delCharge = parseInt($(".delCharge").html()) || 0;
    let discountPrice = parseInt($(".discountPrice").html()) || 0;

    if (cartData.length === 0) {
        cartItems = `
            <tr>
                <td colspan="4" style="text-align: center; color: #94a3b8; padding: 30px 10px;">
                    <i class="bi bi-cart-x" style="font-size: 24px; display: block; margin-bottom: 5px; color: #cbd5e1;"></i>
                    Cart is empty
                </td>
            </tr>
        `;
    } else {
        cartData.map((item, index) => {
            let nop = parseInt(item.nop) || 1;
            let sp = parseFloat(item.selling_price) || 0;
            let mrp = parseFloat(item.mrp) || sp;

            totalSellingPrice += sp * nop;
            totalMRP += mrp * nop;

            cartItems += `
                 <tr>
                        <td class="item">
                            <img src="${imgurl + item.image_path}" alt="${item.name}">
                            <span>${item.name}</span>
                        </td>
                        <td>
                           <input type="number" value="${nop}" class="quantity quantity${item.p_id}vid${item.v_id}" min="1" onchange="updateCartQuantity(${item.p_id}, this.value , ${item.v_id})">
                        </td>
                        <td class="price">₹${(sp * nop).toFixed(2)}</td>
                        <td>
                            <button class="delete-btn flex" onclick="deleteCartData(${item.p_id} , ${item.v_id})">
                                <i class="bi bi-trash3"></i>
                            </button>
                        </td>
                 </tr>
            `;
        });
    }

    $(".cartGrid").html(cartItems);
    const totalSavings = totalMRP - totalSellingPrice;

    $(".cartSubTotal").html(`₹ ${totalSellingPrice.toFixed(2)}`);
    $(".totalCartSaving").html(`₹ ${totalSavings.toFixed(2)}`);

    let finalAmount = 0;
    if ($(".valueDiscountType").is(':visible')) {
        finalAmount = Math.max(0, totalSellingPrice - discountPrice);
    } else {
        finalAmount = Math.max(0, totalSellingPrice - (totalSellingPrice * (discountPrice / 100)));
    }

    $(".totalCatAmount").html(`₹ ${(finalAmount + delCharge).toFixed(2)}`);
}

const setDiscount = () => {

    // e.preventDefault(); 
    let discount = $("#discount").val();
    let type = $("#type").val();

    if (type == 'amount') {
        $(".valueDiscountType").show();
        $(".percentageDiscountType").hide();

    } else {
        $(".percentageDiscountType").html('%');
        $(".percentageDiscountType").show();
        $(".valueDiscountType").hide();
    }
    $(".discountPrice").html(discount)
    renderCartProduct();

    $(".wrapper-overlay").removeClass('active');
    $(".d-modal").removeClass('active');
    $('body').css('overflow', 'auto');

}


// place order 

const placeOrder = () => {
    let cartData = JSON.parse(localStorage.getItem('cartData')) || [];
    if (!cartData || cartData.length === 0) {
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: 'warning',
                title: 'Cart is empty',
                text: 'Please add products to cart before placing an order.',
                confirmButtonColor: '#059669'
            });
        } else {
            errorAlert('Cart is empty! Please add products.');
        }
        return;
    }

    let customerSelectVal = $("#customer-select").val();
    let customerText = $("#customer-select option:selected").text().trim();

    let customerId = '0';
    let customerName = 'Walk-in Customer';
    let customerMobile = 'Walk-in';

    if (customerSelectVal && customerSelectVal !== '0' && customerSelectVal !== 'registered') {
        customerId = customerSelectVal;
        customerMobile = customerSelectVal;
        let match = customerText.match(/\((.*?)\)/);
        if (match && match[1]) {
            customerName = customerText.replace(/\(.*?\)/, '').trim() || match[1].trim();
        } else {
            customerName = customerText;
        }
    }

    let paymentMethod = $(".payment-btn.active").text().trim() || 'Cash';

    let totalSellingPrice = 0;
    let totalMRP = 0;
    let delCharge = parseInt($(".delCharge").html()) || 0;
    let discountPrice = parseInt($(".discountPrice").html()) || 0;

    cartData.forEach((item) => {
        let qty = parseInt(item.nop) || 1;
        let sp = parseFloat(item.selling_price) || 0;
        let mrp = parseFloat(item.mrp) || sp;
        totalSellingPrice += sp * qty;
        totalMRP += mrp * qty;
    });

    let discountAmount = 0;
    let finalAmount = 0;
    if ($(".valueDiscountType").is(':visible')) {
        discountAmount = discountPrice;
        finalAmount = Math.max(0, totalSellingPrice - discountAmount);
    } else {
        discountAmount = totalSellingPrice * (discountPrice / 100);
        finalAmount = Math.max(0, totalSellingPrice - discountAmount);
    }
    let grandTotal = finalAmount + delCharge;
    let totalSavings = totalMRP - totalSellingPrice;

    $(".place-order-btn").prop('disabled', true).html('<i class="bi bi-hourglass-split"></i> Processing...');

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: {
            type: 'posPlaceOrder',
            customerId: customerId,
            customerName: customerName,
            customerMobile: customerMobile,
            paymentMethod: paymentMethod,
            delCharge: delCharge,
            discountAmount: discountAmount,
            total: grandTotal,
            cartData: JSON.stringify(cartData)
        },
        success: function (response) {
            $(".place-order-btn").prop('disabled', false).html('Place Order');
            let res;
            try {
                res = typeof response === 'object' ? response : JSON.parse(response);
            } catch (e) {
                console.error("Invalid response from server:", response);
                if (typeof Swal !== 'undefined') {
                    Swal.fire({ icon: 'error', title: 'Error', text: 'Server returned invalid response.' });
                } else {
                    errorAlert('Server returned invalid response');
                }
                return;
            }

            if (res && res.status === 'success') {
                // Populate Invoice Modal
                $(".billOrderId").html(`#${res.orderNumber}`);
                let currentDate = new Date();
                let formattedDate = currentDate.toLocaleString();
                $(".billOrderDate").html(res.date || formattedDate);
                $(".billCustomer").html(customerName + (customerMobile !== 'Walk-in' ? ` (${customerMobile})` : ''));
                $(".billPaymentMethod").html(paymentMethod);

                let cartItems = '';
                cartData.forEach((item) => {
                    let sp = parseFloat(item.selling_price) || 0;
                    let mrp = parseFloat(item.mrp) || sp;
                    let nop = parseInt(item.nop) || 1;
                    let qty = item.qty || '1';
                    let unit = item.unit || '';
                    cartItems += `
                        <tr>
                            <td>${qty} ${unit}</td>
                            <td>${item.name}<br>Unit price: ₹${sp.toFixed(2)}<br>Qty: ${nop}<br>Disc: ₹${(mrp - sp).toFixed(2)}</td>
                            <td class="bprice">₹${(sp * nop).toFixed(2)}</td>
                        </tr>
                    `;
                });
                $(".billResult").html(cartItems);

                $(".totalSellingPrice").html(`₹ ${totalSellingPrice.toFixed(2)}`);
                $(".totalCartSaving").html(`₹ ${totalSavings.toFixed(2)}`);
                $(".extraDiscount").html(`₹ ${discountAmount.toFixed(2)}`);
                $(".billSubtotal").html(`₹ ${finalAmount.toFixed(2)}`);
                $(".billDelCharge").html(`₹ ${delCharge.toFixed(2)}`);
                $(".billGrandTotal").html(`₹ ${grandTotal.toFixed(2)}`);

                // Fetch Billing Address
                $.ajax({
                    url: apiurl,
                    type: 'POST',
                    data: { type: 'loadBillingDetails' },
                    success: function (bResp) {
                        if (bResp && bResp !== 'error') {
                            try {
                                let bData = JSON.parse(bResp);
                                if (bData && bData[0]) {
                                    $(".billing_address").html(`
                                        ${bData[0].address || ''} <br>
                                        Phone : ${bData[0].phone_number || ''} <br>
                                    `);
                                    const sName = bData[0].app_name || bData[0].store_name || (typeof getActiveBrandName === 'function' ? getActiveBrandName() : 'Store');
                                    $(".billStoreName").text(sName);
                                    window.APP_BRAND_NAME = sName;
                                }
                            } catch (e) {}
                        }
                    }
                });

                // Display Invoice Modal
                $(".wrapper-overlay").addClass('active');
                $(".bill-modal").addClass('active');
                $('body').css('overflow', 'hidden');

                // Clear POS Cart data from localStorage & reset counters
                localStorage.removeItem('cartData');
                $(".btn-section").hide();
                $(".add-to-cart").show();
                $(".discountPrice").html('0');
                $(".delCharge").html('0');
                renderCartProduct();

                // Refresh catalog to reflect updated stock
                loadProduct();

                if (typeof Swal !== 'undefined') {
                    Swal.fire({
                        icon: 'success',
                        title: 'Order Billed!',
                        text: `Order #${res.orderNumber} successfully placed.`,
                        timer: 2000,
                        showConfirmButton: false
                    });
                }
            } else {
                if (typeof Swal !== 'undefined') {
                    Swal.fire({
                        icon: 'error',
                        title: 'Billing Failed',
                        text: (res && res.message) ? res.message : 'Could not place POS order.'
                    });
                } else {
                    errorAlert((res && res.message) ? res.message : 'Billing failed');
                }
            }
        },
        error: function () {
            $(".place-order-btn").prop('disabled', false).html('Place Order');
            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    icon: 'error',
                    title: 'Network Error',
                    text: 'Failed to communicate with server.'
                });
            } else {
                errorAlert('Network error');
            }
        }
    });
};

const closeBillModel = () => {
    $(".wrapper-overlay").removeClass('active');
    $(".bill-modal").removeClass('active');
    $('body').css('overflow', 'auto');
    renderCartProduct();
};

const printBill = () => {
    window.print();
};

// Payment button toggle
$(document).on("click", ".payment-btn", function () {
    $(".payment-btn").removeClass("active");
    $(this).addClass("active");
});

// Cancel POS Cart handler
$(document).on("click", ".cancel-order-btn", function () {
    let cartData = JSON.parse(localStorage.getItem('cartData')) || [];
    if (!cartData || cartData.length === 0) {
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: 'info',
                title: 'Cart is empty',
                text: 'There are no items in POS cart to cancel.',
                timer: 1500,
                showConfirmButton: false
            });
        } else {
            errorAlert('Cart is already empty.');
        }
        return;
    }

    if (typeof Swal !== 'undefined') {
        Swal.fire({
            title: 'Cancel POS Order?',
            text: 'Are you sure you want to clear current items from POS cart?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Yes, clear cart'
        }).then((result) => {
            if (result.isConfirmed) {
                localStorage.removeItem('cartData');
                $(".btn-section").hide();
                $(".add-to-cart").show();
                $(".discountPrice").html('0');
                $(".delCharge").html('0');
                renderCartProduct();
                Swal.fire({
                    icon: 'success',
                    title: 'Cart Cleared',
                    timer: 1200,
                    showConfirmButton: false
                });
            }
        });
    } else {
        if (confirm("Are you sure you want to clear current items from POS cart?")) {
            localStorage.removeItem('cartData');
            $(".btn-section").hide();
            $(".add-to-cart").show();
            $(".discountPrice").html('0');
            $(".delCharge").html('0');
            renderCartProduct();
        }
    }
});



// add


$(".del-edit-btn").click(() => {
    $(".wrapper-overlay").addClass('active');
    $(".dd-modal").addClass('active');
    $('body').css('overflow', 'hidden');
})

$(".cancel-discount-modal").click(() => {
    $(".wrapper-overlay").removeClass('active');
    $(".dd-modal").removeClass('active');
    $('body').css('overflow', 'auto');
})



const setDeliveryCharge = () => {
    let setdelcharge = $("#setdelcharge").val();

    $(".delCharge").html(setdelcharge);
    $(".wrapper-overlay").removeClass('active');
    $(".dd-modal").removeClass('active');
    $('body').css('overflow', 'auto');

    renderCartProduct();
}




// add to cart option

const addToCartHasOption = async (items) => {
    items = JSON.stringify(items).replace(/`/g, "'");
    items = JSON.parse(items);
    let p_id = items.p_id;
    let name = items.name;
    let image_path = items.image_path;

    localStorage.setItem("varintData", JSON.stringify(items));

    await $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'getProductVarient', p_id: p_id },
        success: function (response) {
            if (response != 'error' && response != null) {
                let data = JSON.parse(response);
                let varientGrid = '';
                data.push(
                    {
                        product_id: p_id,
                        v_mrp: items.mrp,
                        v_purchase_price: items.purchase_price,
                        v_quantity: items.quantity,
                        v_seliing_price: items.selling_price,
                        v_stock: items.stock,
                        v_unit: items.unit,
                        vid: 0
                    }
                )
                data = data.sort((a, b) => a.v_seliing_price - b.v_seliing_price);
                data.map((item, index) => {
                    let items = JSON.stringify(item);
                    let percentage = ((item.v_mrp - item.v_seliing_price) / item.v_mrp) * 100;
                    percentage = percentage.toFixed(0);
                    let hideOffer = parseInt(item.v_mrp) <= parseInt(item.v_seliing_price) ? 'hideOffer' : '';

                    varientGrid += `
                      <div class="varient-card flex space-between gap-10">
                <div class="vc-img-box">
                    <img src="${imgurl + image_path}" loading="lazy" alt="img">
                    <div class="vc-offer ${hideOffer}">
                        <p>${percentage}% Off</p>
                    </div>
                </div>
                <div class="vc-info">
                    <p>${name}</p>
                    <div class="flex flex-start gap-5">
                        <h3>₹${item.v_seliing_price}</h3>
                        <span> <del>₹${item.v_mrp}</del></span>
                    </div>
                </div>
                <div class="vc-qty">
                    <h3>${item.v_quantity}${item.v_unit}</h3>
                </div>
                <div class="vc-btn vc-btn${item.vid}">
                    <button class="addtoCartVarient${item.vid}" onclick='addtoCartVarient(${items})'>Add to Cart</button>
                    <div class="vc-btn-section vc-btn-section${item.vid}">
                        <i class="bi bi-dash-lg" onclick='deleteVarient(${items})'></i>
                        <p class="vnop${item.vid}">1</p>
                        <i class="bi bi-plus-lg" onclick='addVarientInc(${items})'></i>
                    </div>
                </div>
            </div>
                    `;
                })
                $(".product-varient-grid").html(varientGrid);
            } else {
                $(".product-varient-grid").html('');
            }
            $(".wrapper-overlay").addClass('active');
            $(".product-popup").addClass('active');
            $('body').css('overflow', 'hidden');
        }
    })
}

$(".confirm-btn button").click(() => {
    $(".wrapper-overlay").removeClass('active');
    $(".product-popup").removeClass('active');
    $('body').css('overflow', 'auto');
})


function addtoCartVarient(item) {
    let p_id = item.product_id;
    let vid = item.vid;
    const product = products.filter(p => p.p_id == p_id)[0]; // Get the product details
    console.log(item);

    // Retrieve cartData from localStorage
    let nop = $(`.vnop${vid}`).html();
    let cartData = JSON.parse(localStorage.getItem('cartData')) || [];

    // Check if the product already exists in the cart
    const existingProduct = cartData.find(p => p.p_id === p_id && p.v_id === vid);

    if (existingProduct) {
        if (parseInt(item.v_stock) <= parseInt(existingProduct.nop)) {
            errorAlert('Out of stock');
            return;
        }
        existingProduct.nop++;
        $(`.vnop${vid}`).html(existingProduct.nop);
    } else {
        if (parseInt(item.v_stock) < 1) {
            errorAlert('Out of stock');
            return;
        }
        cartData.push({
            v_id: vid,
            p_id: product.p_id,
            name: product.name,
            image_path: product.image_path,
            selling_price: item.v_seliing_price,
            purchase_price: item.v_purchase_price,
            mrp: item.v_mrp,
            unit: item.v_unit,
            qty: item.v_quantity,
            nop: 1 // Initialize quantity
        });
        $(`.vnop${vid}`).html('1');
    }

    // Save the updated cartData back to localStorage
    localStorage.setItem('cartData', JSON.stringify(cartData));

    $(`.addtoCartVarient${vid}`).hide();
    $(`.vc-btn-section${vid}`).css("display", "flex");


    renderCartProduct();

}


const addVarientInc = (item) => {

    let p_id = item.product_id;

    let vid = item.vid || 0;

    // console.log(item ,vid);
    let cartData = JSON.parse(localStorage.getItem('cartData')) || [];

    const existingProduct = cartData.find(p => p.p_id == p_id && p.v_id == vid);
    if (!existingProduct) return;

    if (parseInt(item.v_stock) <= parseInt(existingProduct.nop)) {
        errorAlert('Out of stock');
        return;
    }
    existingProduct.nop++;
    $(`.vnop${vid}`).html(existingProduct.nop);

    localStorage.setItem('cartData', JSON.stringify(cartData));

    renderCartProduct();

}

const deleteVarient = (item) => {


    let p_id = item.product_id;
    let vid = item.vid || 0;
    let nop = $(`.vnop${vid}`).html();
    nop = parseInt(nop);
    nop--;
    // $(`.nop${p_id}`).html(nop);

    let cartData = JSON.parse(localStorage.getItem('cartData')) || [];

    const existingProduct = cartData.find(p => p.p_id == p_id && p.v_id == vid);

    if (nop <= 0) {

        cartData = cartData.filter(
            p => !(p.p_id == p_id && p.v_id == vid)
        );
        $(`.addtoCartVarient${vid}`).show();
        $(`.vc-btn-section${vid}`).hide();

        $(`.vnop${vid}`).html('1');

    } else {

        existingProduct.nop--;
        $(`.vnop${vid}`).html(existingProduct.nop);

    }

    localStorage.setItem('cartData', JSON.stringify(cartData));

    renderCartProduct();

}





//  new line added 

document.querySelector('.customer-form').addEventListener('submit', function (e) {
    e.preventDefault(); // Form ko reload hone se rokta hai

    // 🔍 Input values
    const full_name = document.getElementById('full_name').value.trim();
 
    const email = document.getElementById('email').value.trim();
    const phone = document.getElementById('phone').value.trim();

   

    // const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phonePattern = /^[0-9]{10}$/; // Adjust as needed

    // if (!emailPattern.test(email)) {
    //     errorAlert('Please enter a valid email address.');
    //     return;
    // }

    if (!phonePattern.test(phone)) {
        errorAlert('Please enter a valid 10-digit phone number.');
        return;
    }



    $.ajax({
        url:apiurl,
        type:'POST',
        data:{type:'addNewCustomer',full_name:full_name  ,email:email ,phone:phone},
        success:function(response){
            if(response=='success'){
                successAlert('successfully added');

                $("#full_name").val('')
                $("#email").val('')
                $("#phone").val('')

                loadAllUserList();
            }else{
                errorAlert('Something went wrong');
            }
        }
    })

  
});