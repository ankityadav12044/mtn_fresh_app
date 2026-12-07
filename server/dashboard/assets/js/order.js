
let orderData = [];
let allLoadedOrders = [];
let currentSearchText = '';
let currentOrderPage = 1;
const currentOrderPageSize = 10;

// High-resolution real food photos dictionary for basket packing items
const BASKET_ITEM_IMAGE_MAP = {
    'cauliflower': 'https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?w=140&auto=format&fit=crop&q=80',
    'gobhi': 'https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?w=140&auto=format&fit=crop&q=80',
    'lady finger': 'https://images.unsplash.com/photo-1525607551316-4a8e16d1f9ba?w=140&auto=format&fit=crop&q=80',
    'bhindi': 'https://images.unsplash.com/photo-1525607551316-4a8e16d1f9ba?w=140&auto=format&fit=crop&q=80',
    'okra': 'https://images.unsplash.com/photo-1525607551316-4a8e16d1f9ba?w=140&auto=format&fit=crop&q=80',
    'bell pepper': 'https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=140&auto=format&fit=crop&q=80',
    'capsicum': 'https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=140&auto=format&fit=crop&q=80',
    'shimla': 'https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=140&auto=format&fit=crop&q=80',
    'peas': 'https://images.unsplash.com/photo-1587735243615-c03f25aaff15?w=140&auto=format&fit=crop&q=80',
    'matar': 'https://images.unsplash.com/photo-1587735243615-c03f25aaff15?w=140&auto=format&fit=crop&q=80',
    'spinach': 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=140&auto=format&fit=crop&q=80',
    'palak': 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=140&auto=format&fit=crop&q=80',
    'carrot': 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=140&auto=format&fit=crop&q=80',
    'gajar': 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=140&auto=format&fit=crop&q=80',
    'brinjal': 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=140&auto=format&fit=crop&q=80',
    'baingan': 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=140&auto=format&fit=crop&q=80',
    'eggplant': 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=140&auto=format&fit=crop&q=80',
    'corn': 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=140&auto=format&fit=crop&q=80',
    'makka': 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=140&auto=format&fit=crop&q=80',
    'sweet corn': 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=140&auto=format&fit=crop&q=80',
    'potato': 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=140&auto=format&fit=crop&q=80',
    'aalu': 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=140&auto=format&fit=crop&q=80',
    'potatoes': 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=140&auto=format&fit=crop&q=80',
    'onion': 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=140&auto=format&fit=crop&q=80',
    'pyaaz': 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=140&auto=format&fit=crop&q=80',
    'onions': 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=140&auto=format&fit=crop&q=80',
    'tomato': 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=140&auto=format&fit=crop&q=80',
    'tamatar': 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=140&auto=format&fit=crop&q=80',
    'chilli': 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=140&auto=format&fit=crop&q=80',
    'mirch': 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=140&auto=format&fit=crop&q=80',
    'ginger': 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=140&auto=format&fit=crop&q=80',
    'adrak': 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=140&auto=format&fit=crop&q=80',
    'coriander': 'https://images.unsplash.com/photo-1588879462719-756ef26e5a60?w=140&auto=format&fit=crop&q=80',
    'dhaniya': 'https://images.unsplash.com/photo-1588879462719-756ef26e5a60?w=140&auto=format&fit=crop&q=80',
    'lemon': 'https://images.unsplash.com/photo-1582979512210-99b6a53386f9?w=140&auto=format&fit=crop&q=80',
    'nimbu': 'https://images.unsplash.com/photo-1582979512210-99b6a53386f9?w=140&auto=format&fit=crop&q=80',
    'apple': 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=140&auto=format&fit=crop&q=80',
    'seb': 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=140&auto=format&fit=crop&q=80',
    'banana': 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=140&auto=format&fit=crop&q=80',
    'kela': 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=140&auto=format&fit=crop&q=80',
    'orange': 'https://images.unsplash.com/photo-1582979512210-99b6a53386f9?w=140&auto=format&fit=crop&q=80',
    'santra': 'https://images.unsplash.com/photo-1582979512210-99b6a53386f9?w=140&auto=format&fit=crop&q=80',
    'papaya': 'https://images.unsplash.com/photo-1526318897995-17583a351be7?w=140&auto=format&fit=crop&q=80',
    'papita': 'https://images.unsplash.com/photo-1526318897995-17583a351be7?w=140&auto=format&fit=crop&q=80',
    'pomegranate': 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=140&auto=format&fit=crop&q=80',
    'anar': 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=140&auto=format&fit=crop&q=80',
    'grapes': 'https://images.unsplash.com/photo-1596363505729-4190a9506133?w=140&auto=format&fit=crop&q=80',
    'angoor': 'https://images.unsplash.com/photo-1596363505729-4190a9506133?w=140&auto=format&fit=crop&q=80',
    'badam': 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=140&auto=format&fit=crop&q=80',
    'almond': 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=140&auto=format&fit=crop&q=80',
    'cashew': 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=140&auto=format&fit=crop&q=80',
    'kaju': 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=140&auto=format&fit=crop&q=80',
    'dry fruit': 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=140&auto=format&fit=crop&q=80',
    'walnut': 'https://images.unsplash.com/photo-1589533610925-1cffc309ebaa?w=140&auto=format&fit=crop&q=80',
    'akhrot': 'https://images.unsplash.com/photo-1589533610925-1cffc309ebaa?w=140&auto=format&fit=crop&q=80',
    'raisin': 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=140&auto=format&fit=crop&q=80',
    'kishmish': 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=140&auto=format&fit=crop&q=80',
    'pista': 'https://images.unsplash.com/photo-1524589986427-464871b68181?w=140&auto=format&fit=crop&q=80',
    'pistachio': 'https://images.unsplash.com/photo-1524589986427-464871b68181?w=140&auto=format&fit=crop&q=80'
};

function resolveBasketItemImage(sub) {
    let img = (sub.image || '').trim();
    if (img.startsWith('http://') || img.startsWith('https://')) return img;
    if (img.startsWith('/')) return imgurl + img.substring(1);
    if (img) return imgurl + img;
    let nameLower = (sub.name || sub.title || String(sub)).toLowerCase();
    for (let k in BASKET_ITEM_IMAGE_MAP) {
        if (nameLower.includes(k)) return BASKET_ITEM_IMAGE_MAP[k];
    }
    return 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=140&auto=format&fit=crop&q=80';
}

window.toggleBasketBreakdown = function (index) {
    let row = document.getElementById(`basket-details-row-${index}`);
    let icon = document.getElementById(`basket-toggle-icon-${index}`);
    if (!row) return;
    if (row.style.display === 'none') {
        row.style.display = 'table-row';
        if (icon) icon.className = 'bi bi-chevron-up';
    } else {
        row.style.display = 'none';
        if (icon) icon.className = 'bi bi-chevron-down';
    }
};

const renderOrderTable = (page = 1, pageSize = 10) => {
    currentOrderPage = page;
    let data = allLoadedOrders || [];

    if (currentSearchText) {
        let q = currentSearchText.toLowerCase();
        data = data.filter((item) => {
            return String(item.id).includes(q) ||
                   String(item.idfr || '').includes(q) ||
                   (item.customer_name || '').toLowerCase().includes(q) ||
                   (item.customer_mobile || '').includes(q) ||
                   String(item.user_id || '').includes(q) ||
                   (item.order_source || '').toLowerCase().includes(q) ||
                   (item.order_type || '').toLowerCase().includes(q) ||
                   (item.payment_methode || '').toLowerCase().includes(q) ||
                   (item.status || '').toLowerCase().includes(q);
        });
    }

    $(".order_count").html(data.length);

    // Calculate pagination
    const totalItems = data.length;
    const totalPages = Math.ceil(totalItems / pageSize) || 1;
    const paginatedData = data.slice((page - 1) * pageSize, page * pageSize);

    // Generate HTML for the table
    let html = `
        <thead>
            <tr>
                <th>#</th>
                <th>Date</th>
                <th>Customer Details</th>
                <th>Total Amt</th>
                <th>Platform</th>
                <th>Order Type</th>
                <th>Payment Type</th>
                <th>Status</th>
                <th>Action</th>
            </tr>
        </thead>
        <tbody>
    `;

    window.ordersMap = window.ordersMap || {};
    data.forEach((it) => {
        window.ordersMap[String(it.id)] = it;
    });

    if (paginatedData.length === 0) {
        html += `
            <tr>
                <td colspan="9" style="text-align: center; padding: 30px; color: #64748b;">
                    <i class="bi bi-inbox" style="font-size: 28px; display: block; margin-bottom: 6px;"></i>
                    No orders found matching your search.
                </td>
            </tr>
        `;
    } else {
        paginatedData.forEach((item, index) => {
            window.ordersMap[String(item.id)] = item;

            const dateString = item.dor;
            const date = new Date(dateString.replace(" ", "T"));

            // Format options
            const options = {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
                hour12: true,
            };
            const formattedDate = date.toLocaleString("en-US", options);

            // 1. Customer Details (Name + Mobile/ID)
            let custName = item.customer_name ? `<strong>${item.customer_name}</strong>` : `<strong>Customer</strong>`;
            let custSub = item.customer_mobile 
                ? `<div class="sub-text" style="font-size: 11.5px; color: #64748b; margin-top: 2px;"><i class="bi bi-telephone"></i> ${item.customer_mobile}</div>` 
                : `<div class="sub-text" style="font-size: 11.5px; color: #64748b; margin-top: 2px;">ID: ${item.user_id}</div>`;

            // 2. Platform / Source badge (App vs Website vs POS)
            let source = (item.order_source || (String(item.idfr || '').length >= 6 ? 'Website' : 'App')).trim();
            let isWeb = source.toLowerCase() === 'website';
            let isPos = source.toLowerCase() === 'pos';
            let platformBadge = isPos
                ? `<span class="sourceBadge pos" style="background:#e0e7ff; color:#3730a3; padding:2px 8px; border-radius:12px; font-size:11px; font-weight:700;"><i class="bi bi-shop"></i> POS</span>`
                : isWeb 
                ? `<span class="sourceBadge web"><i class="bi bi-globe2"></i> Website</span>` 
                : `<span class="sourceBadge app"><i class="bi bi-phone"></i> App</span>`;

            // 3. Order Type (My Basket vs All Products)
            let isBasket = parseInt(item.basket_count || 0) > 0 || String(item.order_type || '').toLowerCase().includes('basket');
            let orderTypeBadge = isBasket 
                ? `<span class="orderType basketBadge"><i class="bi bi-basket2-fill"></i> My Basket</span>` 
                : `<span class="orderType allProductsBadge"><i class="bi bi-box-seam-fill"></i> All Products</span>`;

            // 4. Payment Type (COD vs Online vs Fruit Mandi Wallet)
            let rawPay = (item.payment_methode || 'Cash on Delivery (COD)').trim();
            let isFmOrder = typeof window.isFruitMandiClient === 'function' && window.isFruitMandiClient();
            let isWalletPay = isFmOrder && rawPay.toLowerCase().includes('wallet');
            let isOnline = rawPay.toLowerCase().includes('online') || rawPay.toLowerCase().includes('upi') || rawPay.toLowerCase().includes('card');
            let paymentBadge = isWalletPay
                ? `<span class="paymentTypeBadge online"><i class="bi bi-wallet2"></i> ${rawPay.toLowerCase().includes('cod') ? 'Wallet + COD' : 'Wallet'}</span>`
                : isOnline 
                ? `<span class="paymentTypeBadge online"><i class="bi bi-credit-card-2-front-fill"></i> Online</span>` 
                : `<span class="paymentTypeBadge cod"><i class="bi bi-cash-stack"></i> COD</span>`;

            html += `
                <tr>
                    <td class="sl">
                        <strong>#${item.id}</strong>
                        <div style="font-size: 10.5px; color: #94a3b8; font-weight: 500;">Ref: ${item.idfr || item.id}</div>
                    </td>
                    <td>${formattedDate}</td>
                    <td>
                        <div class="cust-details-cell">
                            ${custName}
                            ${custSub}
                        </div>
                    </td>
                    <td><strong style="color: #0f172a;">₹${Math.round(item.total)}</strong></td>
                    <td>${platformBadge}</td>
                    <td>${orderTypeBadge}</td>
                    <td>${paymentBadge}</td>
                    <td><span class="orderStatus">${item.status}</span></td>
                    <td>
                        <div class="btn-section flex gap-5">
                            <button class="view flex" onclick="viewOrderDetails('${item.id}')" title="View Details"><i class="bi bi-eye"></i></button>
                            <button class="print flex" onclick="printOrderBill('${item.id}')" title="Print Bill"><i class="bi bi-printer"></i></button>
                        </div>
                    </td>
                </tr>
            `;
        });
    }

    html += `</tbody>`;
    $("#result").html(html);

    // Generate pagination buttons with Previous and Next
    let paginationHtml = `<div class="pagination">`;

    // Previous button
    if (page > 1) {
        paginationHtml += `<button class="page-btn" onclick="renderOrderTable(${page - 1}, ${pageSize})"><i class="bi bi-chevron-double-left"></i></button>`;
    }

    // Page numbers (only 3 at a time)
    let startPage = Math.max(1, page - 1);
    let endPage = Math.min(totalPages, page + 1);

    if (startPage > 1) {
        paginationHtml += `<button class="page-btn" onclick="renderOrderTable(1, ${pageSize})">1</button>`;
        if (startPage > 2) {
            paginationHtml += `<span class="ellipsis">..</span>`;
        }
    }

    for (let i = startPage; i <= endPage; i++) {
        paginationHtml += `<button class="page-btn ${i === page ? 'active' : ''}" onclick="renderOrderTable(${i}, ${pageSize})">${i}</button>`;
    }

    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            paginationHtml += `<span class="ellipsis">..</span>`;
        }
        paginationHtml += `<button class="page-btn" onclick="renderOrderTable(${totalPages}, ${pageSize})">${totalPages}</button>`;
    }

    // Next button
    if (page < totalPages) {
        paginationHtml += `<button class="page-btn" onclick="renderOrderTable(${page + 1}, ${pageSize})"><i class="bi bi-chevron-double-right"></i></button>`;
    }

    paginationHtml += `</div>`;
    $("#pagination").html(paginationHtml);
};

const loadOrder = async (page = 1, pageSize = 10) => {
    let params = new URLSearchParams(window.location.search);
    let type = params.get("type");
    let source = params.get("source");

    // If source is POS, update page header and active sidebar state
    if (source && source.toLowerCase() === 'pos') {
        $(".k_result_header h3").html('POS Order Table <span class="order_count">0</span>');
        $(".posBoxOrders").addClass('active').css({ 'color': '#065F46', 'font-weight': '700' });
        const posBoxParent = $(".posBoxOrders").closest('.sidebar-box');
        if (posBoxParent.length) {
            $(".sidebar-box").removeClass('active');
            posBoxParent.addClass('active');
            const down = posBoxParent.find('.down');
            down.addClass('active');
            const subBox = posBoxParent.children('.sub-box');
            subBox.css({ "marginTop": "15px", "height": "auto" }).show();
        }
    }

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'loadOrder' },
        success: function (response) {
            if (response != 'error' && response != null) {
                let data = JSON.parse(response);

                if (type && type !== 'all') {
                    data = data.filter((item) => item.status && item.status.toLowerCase() == type.toLowerCase());
                }

                if (source) {
                    data = data.filter((item) => {
                        let itemSrc = String(item.order_source || '').trim().toLowerCase();
                        let itemType = String(item.order_type || '').trim().toLowerCase();
                        return itemSrc === source.toLowerCase() || itemType === source.toLowerCase();
                    });
                }

                allLoadedOrders = data;
                renderOrderTable(page, pageSize);
            }
        }
    });
};

// Search handling for orders
$(document).on("input keyup", "#search-input", function () {
    currentSearchText = ($(this).val() || '').trim();
    renderOrderTable(1, currentOrderPageSize);
});
$(document).on("click", "#search-button", function (e) {
    e.preventDefault();
    currentSearchText = ($("#search-input").val() || '').trim();
    renderOrderTable(1, currentOrderPageSize);
});



let n = 0;
let orderStatus = '';
var statuses = ["Pending", "Confirmed", "Shipped", "Out for Delivery", "Delivered", "Cancelled"];
var $statusSelect = $('#status');
$statusSelect.empty();

let orderDatas = [];

// let latestOrderData  ='';

const viewOrderDetails = (orderData) => {

    if (typeof orderData === 'string' || typeof orderData === 'number') {
        const cached = window.ordersMap && window.ordersMap[String(orderData)];
        if (cached) {
            orderData = cached;
        }
    }

    if (!orderData || typeof orderData !== 'object') {
        console.error("Order details not found for:", orderData);
        return;
    }

    orderDatas = orderData;

    console.log("orderDatas : ", orderDatas);

    $(".result").hide();
    $(".headline").hide();
    $(".order-detail-cotainer").show();
    $(".backToOrder").show();

    $(".orderid").html(`#${orderData.id}`);
    $(".orderdate").html(`${orderData.date}`);
    $(".ordertime").html(`${orderData.time}`);
    $(".orderstatus").html(`${orderData.status}`);

    // Platform / Source badge
    let source = (orderData.order_source || (String(orderData.idfr || '').length >= 6 ? 'Website' : 'App')).trim();
    let isWeb = source.toLowerCase() === 'website';
    let isPos = source.toLowerCase() === 'pos';
    let platformBadge = isPos
        ? `<span class="sourceBadge pos" style="background:#e0e7ff; color:#3730a3; padding:2px 8px; border-radius:12px; font-size:11px; font-weight:700;"><i class="bi bi-shop"></i> POS</span>`
        : isWeb 
        ? `<span class="sourceBadge web"><i class="bi bi-globe2"></i> Website</span>` 
        : `<span class="sourceBadge app"><i class="bi bi-phone"></i> App</span>`;
    $(".orderplatform").html(platformBadge);

    // Order Type badge
    let isBasket = parseInt(orderData.basket_count || 0) > 0 || String(orderData.order_type || '').toLowerCase().includes('basket');
    let orderTypeBadge = isBasket 
        ? `<span class="orderType basketBadge"><i class="bi bi-basket2-fill"></i> My Basket</span>` 
        : `<span class="orderType allProductsBadge"><i class="bi bi-box-seam-fill"></i> All Products</span>`;
    $(".ordertypebadge").html(orderTypeBadge);

    // Payment Type badge
    let rawPay = (orderData.payment_methode || 'Cash on Delivery (COD)').trim();
    let isFmModalPay = typeof window.isFruitMandiClient === 'function' && window.isFruitMandiClient();
    let isWalletModalPay = isFmModalPay && rawPay.toLowerCase().includes('wallet');
    let isOnline = rawPay.toLowerCase().includes('online') || rawPay.toLowerCase().includes('upi') || rawPay.toLowerCase().includes('card');
    let paymentBadge = isWalletModalPay
        ? `<span class="paymentTypeBadge online"><i class="bi bi-wallet2"></i> ${rawPay.toLowerCase().includes('cod') ? 'Wallet + COD' : 'Wallet'}</span>`
        : isOnline 
        ? `<span class="paymentTypeBadge online"><i class="bi bi-credit-card-2-front-fill"></i> Online</span>` 
        : `<span class="paymentTypeBadge cod"><i class="bi bi-cash-stack"></i> COD</span>`;
    $(".paymentmethode").html(`${paymentBadge} <span style="font-size:12px; color:#475569; margin-left:6px; font-weight:500;">(${rawPay})</span>`);

    // Delivery date & time: Blank by default unless specifically set by admin
    const initDeliveryDate = (orderData.delivery_date && orderData.delivery_date !== '0000-00-00' && orderData.delivery_date !== 'null') ? orderData.delivery_date : "";
    const initDeliveryTime = (orderData.delivery_time && orderData.delivery_time !== 'null') ? orderData.delivery_time : "";
    $("#delivery-date").val(initDeliveryDate);
    $("#delivery-time").val(initDeliveryTime);


    orderidfr = orderData.idfr;

    let formdata = new FormData();
    formdata.append('type', 'fetchOrderStatus');
    formdata.append('id', orderData.id);


    async function getOrderStatus() {
        try {
            let response = await fetch(apiurl, {
                method: 'POST',
                body: formdata
            });

            if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);

            let data = await response.json();

            if (data !== 'error' && data !== null) {

                return data; // Async function mein return directly resolve karta hai
            } else {
                throw new Error('Error: Invalid response');
            }
        } catch (error) {
            console.error('Fetch Error:', error);
            throw error;
        }
    }

    // Function call
    (async () => {
        try {
            let latestOrderData = await getOrderStatus();

            console.log('Order Status:', latestOrderData.status);

            orderStatus = latestOrderData.status.toLowerCase();



            statuses.forEach(function (status) {
                $statusSelect.append($('<option>', {
                    value: status.toLowerCase(),
                    text: status
                }));
            });

            // API se status ko set karna
            $statusSelect.val(orderStatus);



            // Initial disabling based on API status
            disableOptionsBasedOnStatus(orderStatus);
            // });


        } catch (error) {
            console.error('Error:', error);
        }
    })();




    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'viewOrderDetails', idfr: orderData.idfr },
        success: function (response) {

            if (response != 'error' && response != null) {
                let data = JSON.parse(response);

                let html = '';
                let itemPrice = 0;
                let totalMrp = 0;
                data.forEach((item, index) => {

                    itemPrice += item.nop * item.selling_price;
                    totalMrp += item.nop * item.mrp;
                    let productPriceDetails = '';
                    if (item.product_type == 'gift') {
                        productPriceDetails = `
                        <td>Free</td>
                        <td>Free</td>
                        <td>Free</td>
                    `;
                    } else {
                        productPriceDetails = `
                            <td>₹ ${item.selling_price}</td>
                            <td>₹ ${item.mrp - item.selling_price}</td>
                            <td>₹ ${item.nop * item.selling_price}</td>
                        `;
                    }
                    // Resolve product image path (handling absolute URLs, relative URLs, and fallbacks)
                    let itemImg = (item.image_path || '').trim();
                    if (itemImg.startsWith('http://') || itemImg.startsWith('https://')) {
                        // Already absolute URL - use directly!
                    } else if (itemImg.startsWith('/')) {
                        itemImg = imgurl + itemImg.substring(1);
                    } else if (itemImg) {
                        itemImg = imgurl + itemImg;
                    } else {
                        itemImg = '../assets/images/logo.png';
                    }

                    // Basket detection & contents extraction
                    let isItemBasket = (item.product_type === 'basket') || String(item.p_id || '').startsWith('basket_') || /basket|hamper/i.test(item.name || '');
                    let basketBadgeHtml = isItemBasket ? `<span class="orderType basketBadge" style="margin-left: 6px; font-size: 11px; padding: 2px 7px !important; vertical-align: middle;"><i class="bi bi-basket2-fill"></i> My Basket</span>` : '';

                    let basketItemsList = [];
                    if (isItemBasket) {
                        let rawBundle = item.bundle_items || item.basket_default_items || '';
                        if (rawBundle) {
                            if (typeof rawBundle === 'string') {
                                try {
                                    let parsed = JSON.parse(rawBundle);
                                    if (Array.isArray(parsed)) {
                                        basketItemsList = parsed;
                                    }
                                } catch (e) {
                                    let clean = rawBundle.replace(/^Curated assortment includes:\s*/i, '');
                                    let parts = clean.split(/[,•|]\s*/);
                                    basketItemsList = parts.map(p => ({ name: p.trim(), quantity: '' })).filter(p => p.name.length > 0);
                                }
                            } else if (Array.isArray(rawBundle)) {
                                basketItemsList = rawBundle;
                            }
                        }
                    }

                    // 1. Parent item row (stays normal height, never stretched)
                    html += `
                        <tr class="basket-parent-row">
                            <td class="sl">${index + 1}</td>
                            <td> <img class="order_detail_img" src="${itemImg}" alt="${item.name}" onerror="this.onerror=null; this.src='../assets/images/logo.png';"></td>
                            <td>
                                <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                                    <strong style="font-size: 13.5px; color: #0F172A;">${item.name}</strong>
                                    ${basketBadgeHtml}
                                </div>
                                ${isItemBasket && basketItemsList.length > 0 ? `
                                    <div style="margin-top: 5px;">
                                        <button type="button" class="btn-toggle-basket-items" onclick="toggleBasketBreakdown(${index})" id="basket-toggle-${index}" title="Toggle product checklist">
                                            <i class="bi bi-box2-heart-fill" style="color: #D97706;"></i>
                                            <span>Includes ${basketItemsList.length} Products</span>
                                            <i class="bi bi-chevron-up" id="basket-toggle-icon-${index}" style="font-size: 11px; margin-left: 3px;"></i>
                                        </button>
                                    </div>
                                ` : ''}
                            </td>
                            <td><span style="font-weight: 600; color: #334155;">${item.quantity} ${item.unit}</span></td>
                            <td><span style="font-weight: 600; color: #334155;">${item.nop}</span></td>
                            ${productPriceDetails}
                        </tr>
                    `;

                    // 2. Full-width child row across all columns with real product photos and un-truncated titles
                    if (isItemBasket && basketItemsList.length > 0) {
                        html += `
                            <tr id="basket-details-row-${index}" class="basket-breakdown-subrow">
                                <td colspan="8" style="padding: 14px 18px; border-top: 1px dashed #FDE68A; border-bottom: 2px solid #E2E8F0;">
                                    <div class="basket-full-packing-card">
                                        <div class="basket-full-packing-header">
                                            <div style="display: flex; align-items: center; gap: 10px;">
                                                <div class="basket-packing-icon-box">
                                                    <i class="bi bi-basket2-fill"></i>
                                                </div>
                                                <div>
                                                    <h4 class="basket-packing-title">
                                                        ${item.name} - Included Products (${basketItemsList.length} Items)
                                                    </h4>
                                                    <span class="basket-packing-subtitle">
                                                        Packing Checklist for Warehouse & Delivery
                                                    </span>
                                                </div>
                                            </div>
                                            <span style="font-size: 11.5px; font-weight: 700; color: #047857; background: #D1FAE5; padding: 4px 10px; border-radius: 6px; border: 1px solid #A7F3D0;">
                                                <i class="bi bi-check2-circle"></i> Complete Combo
                                            </span>
                                        </div>

                                        <div class="basket-grid-items">
                                            ${basketItemsList.map((sub, sIdx) => {
                                                let subName = sub.name || sub.title || String(sub);
                                                let subQty = sub.quantity || sub.weight || sub.qty || '1 unit';
                                                let subImg = resolveBasketItemImage(sub);
                                                return `
                                                    <div class="basket-product-card">
                                                        <img src="${subImg}" alt="${subName}" class="basket-product-thumb" onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=140&auto=format&fit=crop&q=80';">
                                                        <div class="basket-product-info">
                                                            <div class="basket-product-index">Item #${sIdx + 1}</div>
                                                            <div class="basket-product-name" title="${subName}">
                                                                ${subName}
                                                            </div>
                                                            <span class="basket-product-qty">${subQty}</span>
                                                        </div>
                                                    </div>
                                                `;
                                            }).join('')}
                                        </div>
                                    </div>
                                </td>
                            </tr>
                        `;
                    }
                });
                $("#order-items").html(html);
                let totalDiscount = totalMrp - itemPrice;
                $(".itemPrice").html(`₹ ${totalMrp}`);
                $(".totalDiscount").html(`₹ ${totalDiscount}`);
                $(".subTotal").html(`₹ ${itemPrice}`);
                $(".handlingCharge").html(`₹ ${orderData.handling_charge}`);
                $(".delCharege").html(`₹ ${orderData.del_charge}`);
                $(".grandTotal").html(`₹ ${orderData.total}`);


                $.ajax({
                    url: apiurl,
                    type: 'POST',
                    data: { type: 'viewOrderUserDetails', user_id: orderData.user_id, address_id: orderData.address_id },
                    success: function (response) {
                        let user = null;
                        try {
                            if (response && response !== 'error') {
                                let parsed = JSON.parse(response);
                                user = Array.isArray(parsed) ? parsed[0] : parsed;
                            }
                        } catch (e) {
                            console.warn("Parse user details error:", e);
                        }

                        if (user) {
                            // Address formatting
                            const floorText = user.o_floor 
                                ? (/\bfloor\b|\bflore\b/i.test(user.o_floor) ? user.o_floor : `Floor ${user.o_floor}`) 
                                : "";
                            const addressParts = [
                                floorText,
                                user.street?.trim(),
                                user.area?.trim(),
                                user.city?.trim(),
                                user.state?.trim(),
                                user.pin_code?.trim()
                            ];

                            let fullAddress = addressParts.filter(Boolean).join(', ');
                            if (!fullAddress || fullAddress.length < 5) {
                                fullAddress = user.full_address || user.address || (typeof orderData.address_id === 'string' && isNaN(orderData.address_id) ? orderData.address_id : '') || "Address not available";
                            }

                            // Display in DOM
                            $(".customerName").html(user.full_name || user.o_username || user.username || "Customer");
                            $(".customerEmail").html(user.email && user.email !== 'N/A' ? user.email : "Not provided");
                            $(".customerPhone").html(user.mobile || user.o_mobile || orderData.user_id || "Not provided");
                            $(".customerAddress").html(fullAddress);
                        } else {
                            // Fallback if user lookup failed
                            $(".customerName").html("Customer");
                            $(".customerEmail").html("Not provided");
                            $(".customerPhone").html(orderData.user_id || "Not provided");
                            $(".customerAddress").html(
                                (typeof orderData.address_id === 'string' && isNaN(orderData.address_id) && orderData.address_id.trim().length > 0)
                                    ? orderData.address_id
                                    : "Address not available"
                            );
                        }
                    },
                    error: function() {
                        $(".customerName").html("Customer");
                        $(".customerEmail").html("Not provided");
                        $(".customerPhone").html(orderData.user_id || "Not provided");
                        $(".customerAddress").html(
                            (typeof orderData.address_id === 'string' && isNaN(orderData.address_id) && orderData.address_id.trim().length > 0)
                                ? orderData.address_id
                                : "Address not available"
                        );
                    }
                });


            }
        }
    })



    //  get delivery boy 

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'assignedDeliveryBoy', order_id: orderData.id },
        success: function (response) {

            if (response != 'error' && response != null) {
                let data = JSON.parse(response);

                if (data && data[0]) {
                    const boyDate = (data[0].date && data[0].date !== '0000-00-00' && data[0].date !== 'null') ? data[0].date : "";
                    const boyTime = (data[0].time && data[0].time !== 'null') ? data[0].time : "";
                    $("#delivery-date").val(boyDate);
                    $("#delivery-time").val(boyTime);

                    if (data[0].first_name) {
                        $(".delivery_boy_card").show();
                        $(".open_delivery_boy_btn").prop('disabled', true);
                        let boyImg = (data[0].image_path || '').trim();
                        if (boyImg.startsWith('http://') || boyImg.startsWith('https://')) {
                            // full url
                        } else if (boyImg.startsWith('/')) {
                            boyImg = imgurl + boyImg.substring(1);
                        } else if (boyImg) {
                            boyImg = imgurl + boyImg;
                        } else {
                            boyImg = 'https://randomuser.me/api/portraits/men/32.jpg';
                        }

                        $(".delivery_boy_avatar").html(`
                            <img src="${boyImg}" alt="Deliveryman" onerror="this.src='https://randomuser.me/api/portraits/men/32.jpg'">
                        `);

                        $(".delivery_boy_name").html((data[0].first_name + ' ' + (data[0].last_name || '')).trim());
                        $(".delivery_boy_phone").html(data[0].mobile_number || 'N/A');
                        $(".delivery_boy_gmail").html(data[0].email || 'N/A');
                    } else {
                        $(".delivery_boy_card").hide();
                    }
                }
            } else {
                $(".delivery_boy_card").hide();
            }
        }
    })




}







// Select box change event
$statusSelect.on('change', function () {

    let status = $(this).val();
    if (!status) return;

    // Do not trigger update if status has not changed
    if (orderStatus && orderStatus.toLowerCase() === status.toLowerCase()) {
        return;
    }

    // API se status ko set karna
    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'updateOrderStatus', id: orderDatas.id, status: status },
        success: function (response) {
            if (response == 'success') {
                orderStatus = status.toLowerCase();
                successAlert("Status successfully updated");
            }
        }
    });
    disableOptionsBasedOnStatus(status);
});


// Function for disabling previous options
function disableOptionsBasedOnStatus(selectedValue) {
    // console.log("selectedValue : " ,selectedValue)
    $('#status option').prop('disabled', false);
    var $statusSelect = $('#status');
    if (selectedValue === 'Delivered') {
        $('#status option').prop('disabled', true);
        $statusSelect.val('Delivered');
    } else {
        $('#status option').each(function () {
            if ($(this).val() === selectedValue) {
                return false;
            }
            $(this).prop('disabled', true);
        });
    }
}


$(".backToOrder").click(() => {

    $(".result").show();
    $(".headline").show();
    $(".order-detail-cotainer").hide();
    $(".backToOrder").hide();

    $("#status").empty();
    n = 0;
    $(".open_delivery_boy_btn").prop('disabled', false);
})




const openBill = () => {


    $(".billOrderId").html(`#${orderDatas.id}`);
    let currentDate = new Date();
    let formattedDate = currentDate.toLocaleString(); // Local date and time format
    $(".billOrderDate").html(formattedDate);

    let billSource = (orderDatas.order_source || (String(orderDatas.idfr || '').length >= 6 ? 'Website' : 'App')).trim();
    let billIsBasket = parseInt(orderDatas.basket_count || 0) > 0 || String(orderDatas.order_type || '').toLowerCase().includes('basket');
    let billOrderType = billIsBasket ? 'My Basket' : 'All Products';
    let billRawPay = (orderDatas.payment_methode || 'Cash on Delivery (COD)').trim();
    $(".billMetaInfo").html(`<strong>Platform:</strong> ${billSource} &nbsp;|&nbsp; <strong>Type:</strong> ${billOrderType} &nbsp;|&nbsp; <strong>Payment:</strong> ${billRawPay}`);

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'loadBillingDetails' },
        success: function (response) {
            if (response != 'error' && response != null) {
                try {
                    let data = JSON.parse(response);
                    if (data && data[0]) {
                        $(".billing_address").html(`
                            ${data[0].address || ''} <br>
                            Phone : ${data[0].phone_number || ''} <br>
                            `);
                        const sName = data[0].app_name || data[0].store_name || (typeof getActiveBrandName === 'function' ? getActiveBrandName() : 'Store');
                        $(".billStoreName").text(sName);
                        window.APP_BRAND_NAME = sName;
                    }
                } catch (e) {}
            }
        }
    })

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'viewOrderDetails', idfr: orderDatas.idfr },
        success: function (response) {

            if (response != 'error' && response != null) {
                let data = JSON.parse(response);

                let html = '';
                let itemPrice = 0;
                let totalMrp = 0;
                data.forEach((item, index) => {

                    itemPrice += item.nop * item.selling_price;
                    totalMrp += item.nop * item.mrp;
                    let isItemBasket = (item.product_type === 'basket') || String(item.p_id || '').startsWith('basket_') || /basket|hamper/i.test(item.name || '');
                    let basketTag = isItemBasket ? ` <span style="color:#d97706; font-size:11px; font-weight:700;">[My Basket]</span>` : '';

                    let basketPackingSub = '';
                    if (isItemBasket) {
                        let rawBundle = item.bundle_items || item.basket_default_items || '';
                        if (rawBundle) {
                            let subList = [];
                            if (typeof rawBundle === 'string') {
                                try {
                                    let parsed = JSON.parse(rawBundle);
                                    if (Array.isArray(parsed)) subList = parsed;
                                } catch (e) {
                                    let clean = rawBundle.replace(/^Curated assortment includes:\s*/i, '');
                                    let parts = clean.split(/[,•|]\s*/);
                                    subList = parts.map(p => ({ name: p.trim(), quantity: '' })).filter(p => p.name.length > 0);
                                }
                            } else if (Array.isArray(rawBundle)) {
                                subList = rawBundle;
                            }

                            if (subList.length > 0) {
                                basketPackingSub = `
                                    <div style="margin-top: 5px; padding-top: 4px; border-top: 1px dashed #cbd5e1; font-size: 10px; color: #475569;">
                                        <strong>Includes (${subList.length}):</strong> ${subList.map(s => `${s.name || s}${s.quantity ? ` (${s.quantity})` : ''}`).join(', ')}
                                    </div>
                                `;
                            }
                        }
                    }

                    let productDetails = '';
                    let productPrice = '';
                    if (item.product_type == 'gift') {
                        productDetails = `
                        <td><strong>${item.name}</strong>${basketTag}${basketPackingSub}</td>
                        `;
                        productPrice = `
                        <td class="bprice">Free</td>
                        `;
                    } else {
                        productDetails = `
                        <td><strong>${item.name}</strong>${basketTag}<br>Unit Price: ₹ ${item.selling_price} <br>
                        Nop : ${item.nop}
                        <br>Discount: ₹ ${item.mrp - item.selling_price}
                        ${basketPackingSub}</td>
                        `;
                        productPrice = `
                        <td class="bprice">₹ ${item.nop * item.selling_price}</td>
                        `;
                    }
                    html += `
                    <tr>
                        <td>${item.quantity} ${item.unit}</td>
                        ${productDetails}
                        ${productPrice}
                    </tr>
                    `;
                });

                $(".bill-items").html(html);
                let totalDiscount = totalMrp - itemPrice;

                function formatPrice(value) {
                    return `₹ ${parseFloat(value || 0).toFixed(2)}`;
                }

                $(".billtotalItesPrice").html(formatPrice(totalMrp));
                $(".billtotalDiscount").html(formatPrice(totalDiscount));
                $(".billsubTotal").html(formatPrice(itemPrice));
                $(".handlingCharge").html(formatPrice(orderDatas?.handling_charge));
                $(".billdelCharege").html(formatPrice(orderDatas?.del_charge));
                $(".billgrandTotal").html(`<strong>${formatPrice(orderDatas?.total)}</strong>`);

                // $.ajax({
                //     url: apiurl,
                //     type: 'POST',
                //     data: { type: 'viewOrderUserDetails', user_id: orderData.user_id, address_id: orderData.address_id },
                //     success: function (response) {
                //         if (response != 'error' && response != null) {
                //             let data = JSON.parse(response);
                //             console.log(data);
                //             $(".customerName").html(`${data[0].full_name}`);
                //             $(".customerEmail").html(`${data[0].email}`);
                //             $(".customerPhone").html(`${data[0].mobile}`);
                //             $(".customerAddress").html(`${data[0].address}`);
                //         }
                //     }
                // })

            }
        }
    })




    $(".wrapper-overlay").addClass('active');
    $(".bill-modal").addClass('active');
    $('body').css('overflow', 'hidden');

}


const closeBillModel = () => {
    $(".wrapper-overlay").removeClass('active');
    $(".bill-modal").removeClass('active');
    $('body').css('overflow', 'auto');
}



const printBill = () => {

    window.print();
}

const printOrderBill = (item) => {

    if (typeof item === 'string' || typeof item === 'number') {
        const cached = window.ordersMap && window.ordersMap[String(item)];
        if (cached) {
            item = cached;
        }
    }

    if (!item || typeof item !== 'object') {
        console.error("Order bill details not found for:", item);
        return;
    }

    let orderDatas = item;

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'loadBillingDetails' },
        success: function (response) {
            if (response != 'error' && response != null) {
                try {
                    let data = JSON.parse(response);
                    if (data && data[0]) {
                        $(".billing_address").html(`
                            ${data[0].address || ''} <br>
                            Phone : ${data[0].phone_number || ''} <br>
                            `);
                        const sName = data[0].app_name || data[0].store_name || (typeof getActiveBrandName === 'function' ? getActiveBrandName() : 'Store');
                        $(".billStoreName").text(sName);
                        window.APP_BRAND_NAME = sName;
                    }
                } catch (e) {}
            }
        }
    })


    $(".billOrderId").html(`#${orderDatas.id}`);
    let currentDate = new Date();
    let formattedDate = currentDate.toLocaleString(); // Local date and time format
    $(".billOrderDate").html(formattedDate);

    let printBillSource = (orderDatas.order_source || (String(orderDatas.idfr || '').length >= 6 ? 'Website' : 'App')).trim();
    let printBillIsBasket = parseInt(orderDatas.basket_count || 0) > 0 || String(orderDatas.order_type || '').toLowerCase().includes('basket');
    let printBillOrderType = printBillIsBasket ? 'My Basket' : 'All Products';
    let printBillRawPay = (orderDatas.payment_methode || 'Cash on Delivery (COD)').trim();
    $(".billMetaInfo").html(`<strong>Platform:</strong> ${printBillSource} &nbsp;|&nbsp; <strong>Type:</strong> ${printBillOrderType} &nbsp;|&nbsp; <strong>Payment:</strong> ${printBillRawPay}`);

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'viewOrderDetails', idfr: orderDatas.idfr },
        success: function (response) {

            if (response != 'error' && response != null) {
                let data = JSON.parse(response);

                let html = '';
                let itemPrice = 0;
                let totalMrp = 0;
                data.forEach((item, index) => {

                    itemPrice += item.nop * item.selling_price;
                    totalMrp += item.nop * item.mrp;

                    let isItemBasket = (item.product_type === 'basket') || String(item.p_id || '').startsWith('basket_') || /basket|hamper/i.test(item.name || '');
                    let basketTag = isItemBasket ? ` <span style="color:#d97706; font-size:11px; font-weight:700;">[My Basket]</span>` : '';

                    let basketPackingSub = '';
                    if (isItemBasket) {
                        let rawBundle = item.bundle_items || item.basket_default_items || '';
                        if (rawBundle) {
                            let subList = [];
                            if (typeof rawBundle === 'string') {
                                try {
                                    let parsed = JSON.parse(rawBundle);
                                    if (Array.isArray(parsed)) subList = parsed;
                                } catch (e) {
                                    let clean = rawBundle.replace(/^Curated assortment includes:\s*/i, '');
                                    let parts = clean.split(/[,•|]\s*/);
                                    subList = parts.map(p => ({ name: p.trim(), quantity: '' })).filter(p => p.name.length > 0);
                                }
                            } else if (Array.isArray(rawBundle)) {
                                subList = rawBundle;
                            }

                            if (subList.length > 0) {
                                basketPackingSub = `
                                    <div style="margin-top: 5px; padding-top: 4px; border-top: 1px dashed #cbd5e1; font-size: 10px; color: #475569;">
                                        <strong>Includes (${subList.length}):</strong> ${subList.map(s => `${s.name || s}${s.quantity ? ` (${s.quantity})` : ''}`).join(', ')}
                                    </div>
                                `;
                            }
                        }
                    }

                    let productDetails = '';
                    let productPrice = '';
                    if (item.product_type == 'gift') {
                        productDetails = `
                        <td><strong>${item.name}</strong>${basketTag}${basketPackingSub}</td>
                        `;
                        productPrice = `
                        <td class="bprice">Free</td>
                        `;
                    } else {
                        productDetails = `
                        <td><strong>${item.name}</strong>${basketTag}<br>Unit Price: ₹ ${item.selling_price}<br>
                        Nop : ${item.nop}
                        <br>Discount: ₹ ${item.mrp - item.selling_price}
                        ${basketPackingSub}</td>
                        `;
                        productPrice = `
                        <td class="bprice">₹ ${item.nop * item.selling_price}</td>
                        `;
                    }
                    html += `
                    <tr>
                        <td>${item.quantity} ${item.unit}</td>
                        ${productDetails}
                        ${productPrice}
                    </tr>
                    `;
                });

                $(".bill-items").html(html);
                let totalDiscount = totalMrp - itemPrice;

                function formatPrice(value) {
                    return `₹ ${parseFloat(value || 0).toFixed(2)}`;
                }

                $(".billtotalItesPrice").html(formatPrice(totalMrp));
                $(".billtotalDiscount").html(formatPrice(totalDiscount));
                $(".billsubTotal").html(formatPrice(itemPrice));
                $(".handlingCharge").html(formatPrice(orderDatas?.handling_charge));
                $(".billdelCharege").html(formatPrice(orderDatas?.del_charge));
                $(".billgrandTotal").html(`<strong>${formatPrice(orderDatas?.total)}</strong>`);



            }
        }
    })





    $(".wrapper-overlay").addClass('active');
    $(".bill-modal").addClass('active');
    $('body').css('overflow', 'hidden');

}




const changeDeliveryman = () => {
    let status = $("#status").val();
    console.log(status);
    if (status.toLowerCase() == 'delivered') {

    }
}















// ======================== delivery boy model open ========================================





const openDeliveryBoyModel = () => {
    $("#driverModal").show();

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'deliveryBoyList' },
        success: function (response) {
            if (response != 'error') {
                let data = JSON.parse(response);
                let deliveryBoyList = '';
                data.forEach((item) => {
                    deliveryBoyList += `
                    <div class="driver-card">
                    <img src="${imgurl + item.image_path}" alt="Driver">
                    <div class="driver-info">
                        <strong>${item.first_name} ${item.last_name}</strong>
                    </div>
                    <button class="assign-btn" onclick="assignOrder(${item.id})">Assign Order</button>
                </div>
                    `;
                })

                $(".driver_list").html(deliveryBoyList);
            }
        }
    })

}

const closeDeliveryBoyModel = () => {
    $("#driverModal").hide();
}

function assignOrder(id) {
    let status = $("#status").val();

    let delivery_date = $("#delivery-date").val();
    let delivery_time = $("#delivery-time").val();

    let orderid = $(".orderid").html();


    orderid = orderid.replace('#', '');

    console.log(id, status, orderid)

    if (status == 'pending') {
        errorAlert('Please Confirmed the order before proceeding.');
        return;
    }

    // if (delivery_date == null || delivery_date == '') {
    //     errorAlert('Please set the date before proceeding.');
    //     return;
    // }

    // if (delivery_time == null || delivery_time == '') {
    //     errorAlert('Please set the time before proceeding.');
    //     return;
    // }

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'assignOrder', orderid: orderid, driver_id: id, delivery_date: delivery_date, delivery_time: delivery_time },
        success: function (response) {
            if (response == 'success') {
                successAlert('This order has successfully assigned.');
                closeDeliveryBoyModel();
                sendAssignedDeliveryBoyPushNotification(id);
                // Refresh delivery boy card
                if (orderDatas && orderDatas.id) {
                    viewOrderDetails(orderDatas);
                }
            } else {
                errorAlert(response);
            }
        }
    })
}

// Function to save Delivery Schedule manually by Admin
function saveDeliverySchedule() {
    let orderid = (orderDatas && orderDatas.id) || $(".orderid").html().replace('#', '').trim();
    let delivery_date = ($("#delivery-date").val() || '').trim();
    let delivery_time = ($("#delivery-time").val() || '').trim();

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: {
            type: 'updateDeliverySchedule',
            orderid: orderid,
            delivery_date: delivery_date,
            delivery_time: delivery_time
        },
        success: function (response) {
            if (response == 'success') {
                $("#schedule_save_msg").fadeIn().delay(3000).fadeOut();
                if (delivery_date || delivery_time) {
                    successAlert('Delivery schedule saved! Customer will see this in their app.');
                } else {
                    successAlert('Delivery schedule cleared.');
                }
                if (orderDatas) {
                    orderDatas.delivery_date = delivery_date;
                    orderDatas.delivery_time = delivery_time;
                }
            } else {
                errorAlert('Failed to update schedule: ' + response);
            }
        },
        error: function () {
            errorAlert('Network error while saving delivery schedule');
        }
    });
}

// Function to clear delivery schedule
function clearDeliverySchedule() {
    $("#delivery-date").val('');
    $("#delivery-time").val('');
    saveDeliverySchedule();
}

// Escape key press to close
window.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeModal();
});







//  send order push notification

function encrypt(data) {
    return btoa(data);
}
const sendPushNotification = (id, status) => {
    console.log("sendPushNotification locally triggered for order id:", id, "status:", status);
    // Note: Configure new FCM / push credentials for MTN Fresh when ready.
}

const sendAssignedDeliveryBoyPushNotification = (id) => {
    console.log("sendAssignedDeliveryBoyPushNotification locally triggered with driverId:", id);
    // Note: Configure new FCM / push credentials for MTN Fresh when ready.
}