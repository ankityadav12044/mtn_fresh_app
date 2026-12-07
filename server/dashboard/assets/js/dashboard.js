/**
 * MTN Fresh — Modern Dashboard Data Controller (dashboard.js)
 * Loads store KPIs, live orders, top products, and syncs analytics
 */

const loadAllData = async () => {
    try {
        const targetUrl = (typeof apiurl !== 'undefined' && apiurl) ? apiurl : '../api/index.php';
        const myFormData = new FormData();
        myFormData.append('type', 'loadAllData');

        const response = await fetch(targetUrl, {
            method: 'POST',
            body: myFormData
        });

        if (!response.ok) {
            console.warn('loadAllData HTTP status:', response.status);
            return;
        }

        const data = await response.json();
        if (!data) return;

        const orders = Array.isArray(data.orders) ? data.orders : [];
        const products = Array.isArray(data.products) ? data.products : [];
        const users = Array.isArray(data.users) ? data.users : [];

        // Save orders globally for charts
        window.allOrders = orders;
        window.allProducts = products;

        // 1. Populate Legacy Selectors (Keep existing code intact)
        $(".userCount").html(users.length);
        $(".orderCount").html(orders.length);
        $(".posProductCount").html(products.length);
        $(".productCount").html(products.length);

        // 2. Compute Smart Business KPIs
        let totalSales = 0;
        let todaySales = 0;
        let pendingCount = 0;
        let deliveredCount = 0;
        const todayStr = new Date().toISOString().slice(0, 10); // YYYY-MM-DD

        orders.forEach(order => {
            const status = (order.status || '').toLowerCase();
            const total = parseFloat(order.total || 0);

            // Revenue calculation (non-canceled orders)
            if (!status.includes('cancel') && !status.includes('fail')) {
                totalSales += total;
                const dateStr = (order.dor || order.date || '').slice(0, 10);
                if (dateStr === todayStr) {
                    todaySales += total;
                }
            }

            // Status counts
            if (status.includes('pending') || status.includes('processing') || status.includes('packaging')) {
                pendingCount++;
            }
            if (status.includes('delivered')) {
                deliveredCount++;
            }
        });

        // Low stock count (stock <= 15)
        let lowStockCount = 0;
        products.forEach(p => {
            const stock = parseInt(p.stock || 0, 10);
            if (stock <= 15) lowStockCount++;
        });

        // 3. Render Modern KPI Cards
        // Card 1: Total Revenue
        $('#kpiTotalRevenue').html(`₹${Math.round(totalSales).toLocaleString('en-IN')}`);
        $('#kpiTodayRevenue').html(`₹${Math.round(todaySales).toLocaleString('en-IN')}`);

        // Card 2: Active Pending Orders
        $('#kpiPendingOrders').html(pendingCount);
        $('#kpiTotalOrdersRef').html(`${orders.length} total`);

        // Card 3: Delivered Orders
        $('#kpiDeliveredOrders').html(deliveredCount);
        const deliveryRate = orders.length > 0 ? Math.round((deliveredCount / orders.length) * 100) : 100;
        $('#kpiDeliveryRate').html(`${deliveryRate}% fulfilled`);

        // Card 4: Products & Low Stock
        $('#kpiTotalProducts').html(products.length);
        if (lowStockCount > 0) {
            $('#kpiLowStockAlert').html(`⚠️ ${lowStockCount} low stock`).show();
        } else {
            $('#kpiLowStockAlert').html(`✓ All in stock`).show();
        }

        // 4. Render Recent Live Orders Table
        renderRecentOrdersTable(orders);

        // 5. Render Top Fresh Products Widget
        renderTopProductsWidget(products);

        // 6. Refresh charts if ready
        if (typeof refreshMainChart === 'function') {
            refreshMainChart();
        }

    } catch (err) {
        console.warn('loadAllData error:', err);
    }
};

/**
 * Render Recent Live Orders (Top 5-6 orders)
 */
function renderRecentOrdersTable(orders) {
    const tbody = document.getElementById('recentOrdersTbody');
    if (!tbody) return;

    if (!orders || orders.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="dash-empty-state">
                    <i class="bi bi-cart-x"></i>
                    <p>No recent orders found</p>
                </td>
            </tr>
        `;
        return;
    }

    // Sort orders descending by dor / date / id
    const sorted = [...orders].sort((a, b) => {
        const da = a.dor || a.date || '';
        const db = b.dor || b.date || '';
        if (db && da) return db.localeCompare(da);
        return parseInt(b.id || 0, 10) - parseInt(a.id || 0, 10);
    });

    const recent = sorted.slice(0, 6);
    let html = '';

    recent.forEach(order => {
        const orderId = order.idfr || order.id || 'N/A';
        const custName = order.customer_name || 'Customer';
        const custMobile = order.customer_mobile || (order.user_id ? `ID: ${order.user_id}` : '');
        const amount = parseFloat(order.total || 0).toFixed(0);
        const status = (order.status || 'pending').toLowerCase();

        // Format Date / Time
        let timeLabel = 'Recently';
        if (order.dor || order.date) {
            try {
                const dateStr = (order.dor || order.date).replace(' ', 'T');
                const d = new Date(dateStr);
                const isToday = d.toDateString() === new Date().toDateString();
                const timeOnly = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                timeLabel = isToday ? `Today, ${timeOnly}` : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
            } catch (e) {}
        }

        // Status badge class
        let pillClass = 'pending';
        let pillLabel = 'Pending';
        if (status.includes('delivered')) {
            pillClass = 'delivered';
            pillLabel = 'Delivered';
        } else if (status.includes('packaging') || status.includes('processing') || status.includes('ongoing')) {
            pillClass = 'packaging';
            pillLabel = 'Processing';
        } else if (status.includes('cancel')) {
            pillClass = 'canceled';
            pillLabel = 'Canceled';
        } else if (status.includes('return')) {
            pillClass = 'returned';
            pillLabel = 'Returned';
        }

        html += `
            <tr>
                <td>
                    <a href="order.html?type=all" class="order-id-link">#${orderId}</a>
                </td>
                <td>
                    <div class="order-customer-info">
                        <div class="order-cust-name">${escapeDashHtml(custName)}</div>
                        ${custMobile ? `<div class="order-cust-phone">${escapeDashHtml(custMobile)}</div>` : ''}
                    </div>
                </td>
                <td>
                    <span class="order-total-amount">₹${amount}</span>
                </td>
                <td>
                    <span class="dash-status-pill ${pillClass}">
                        <span style="font-size: 7px;">●</span> ${pillLabel}
                    </span>
                </td>
                <td style="color: #64748b; font-size: 11.5px;">${timeLabel}</td>
                <td style="text-align: right;">
                    <a href="order.html?type=all" class="order-action-icon" title="View Order">
                        <i class="bi bi-chevron-right"></i>
                    </a>
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
}

/**
 * Render Top Fresh Products Widget (Top 4-5 products)
 */
function renderTopProductsWidget(products) {
    const container = document.getElementById('topProductsList');
    if (!container) return;

    if (!products || products.length === 0) {
        container.innerHTML = `
            <div class="dash-empty-state">
                <i class="bi bi-box-seam"></i>
                <p>No products available</p>
            </div>
        `;
        return;
    }

    const items = products.slice(0, 5);
    let html = '';

    items.forEach(prod => {
        const name = prod.name || prod.p_name || 'Fresh Item';
        const price = prod.selling_price || prod.mrp || '0';
        const unit = prod.quantity ? `${prod.quantity} ${prod.unit || ''}` : (prod.unit || 'Standard');
        const stock = parseInt(prod.stock || 0, 10);
        const isLow = stock <= 15;

        // Resolve Image Path
        let imgSrc = 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=100&auto=format&fit=crop&q=80';
        if (prod.image_path) {
            imgSrc = prod.image_path.startsWith('http') 
                ? prod.image_path 
                : (window.location.origin + '/' + prod.image_path.replace(/^\/+/, ''));
        }

        html += `
            <div class="top-product-item">
                <div class="top-prod-left">
                    <img src="${imgSrc}" class="top-prod-img" alt="${escapeDashHtml(name)}" onerror="this.src='https://images.unsplash.com/photo-1540420773420-3366772f4999?w=100&auto=format&fit=crop&q=80';" />
                    <div class="top-prod-details">
                        <div class="top-prod-name" title="${escapeDashHtml(name)}">${escapeDashHtml(name)}</div>
                        <div class="top-prod-cat">${escapeDashHtml(unit)}</div>
                    </div>
                </div>
                <div class="top-prod-right">
                    <div class="top-prod-price">₹${price}</div>
                    <div class="top-prod-stock ${isLow ? 'low-stock' : 'in-stock'}">
                        ${stock} in stock
                    </div>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

function escapeDashHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// Expose globally
window.loadAllData = loadAllData;
