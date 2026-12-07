/**
 * MTN Fresh — Modern Dashboard Charts System (chart.js)
 * High-performance, responsive Chart.js v4 visualizations
 * Features:
 *  - Interactive Revenue (₹) vs Order Volume Area Chart with smooth bezier curves and gradients
 *  - Timeframe toggling: This Year, This Month, This Week
 *  - Modern Donut Chart with curved segment borders, center stat counter, and interactive legend
 */

let mainAnalyticsChart = null;
let donutChart = null;
let currentMetric = 'revenue'; // 'revenue' or 'orders'
let currentPeriod = 'thisYear'; // 'thisYear', 'thisMonth', 'thisWeek'

// ==========================================================================
// 1. Main Analytics Area Chart (Revenue & Orders)
// ==========================================================================

function createChartGradient(ctx, height = 300) {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    if (currentMetric === 'revenue') {
        gradient.addColorStop(0, 'rgba(0, 85, 85, 0.28)');
        gradient.addColorStop(0.65, 'rgba(0, 85, 85, 0.08)');
        gradient.addColorStop(1, 'rgba(0, 85, 85, 0.0)');
    } else {
        gradient.addColorStop(0, 'rgba(37, 99, 235, 0.28)');
        gradient.addColorStop(0.65, 'rgba(37, 99, 235, 0.08)');
        gradient.addColorStop(1, 'rgba(37, 99, 235, 0.0)');
    }
    return gradient;
}

function initMainAnalyticsChart() {
    const canvas = document.getElementById('orderChart') || document.getElementById('mainAnalyticsCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const primaryColor = currentMetric === 'revenue' ? '#005555' : '#2563eb';

    mainAnalyticsChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
            datasets: [{
                label: currentMetric === 'revenue' ? 'Revenue (₹)' : 'Orders',
                data: Array(12).fill(0),
                borderColor: primaryColor,
                borderWidth: 2.8,
                backgroundColor: createChartGradient(ctx),
                fill: true,
                tension: 0.42, // Smooth modern bezier curve
                pointRadius: 0,
                pointHoverRadius: 6,
                pointHoverBackgroundColor: primaryColor,
                pointHoverBorderColor: '#ffffff',
                pointHoverBorderWidth: 2.5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                intersect: false,
                mode: 'index'
            },
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: '#0f172a',
                    titleColor: '#ffffff',
                    bodyColor: '#e2e8f0',
                    titleFont: { family: "'Lato', sans-serif", size: 13, weight: '700' },
                    bodyFont: { family: "'Lato', sans-serif", size: 13, weight: '600' },
                    padding: 12,
                    cornerRadius: 9,
                    displayColors: false,
                    callbacks: {
                        label: function (context) {
                            const val = context.raw || 0;
                            if (currentMetric === 'revenue') {
                                return ` Revenue: ₹${val.toLocaleString('en-IN')}`;
                            } else {
                                return ` Orders: ${val} order${val === 1 ? '' : 's'}`;
                            }
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        color: '#64748b',
                        font: { family: "'Lato', sans-serif", size: 11.5, weight: '600' }
                    }
                },
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(226, 232, 240, 0.7)',
                        borderDash: [4, 4],
                        drawBorder: false
                    },
                    ticks: {
                        color: '#64748b',
                        font: { family: "'Lato', sans-serif", size: 11.5, weight: '600' },
                        callback: function (val) {
                            if (currentMetric === 'revenue') {
                                if (val >= 100000) return '₹' + (val / 100000).toFixed(1) + 'L';
                                if (val >= 1000) return '₹' + (val / 1000).toFixed(0) + 'k';
                                return '₹' + val;
                            }
                            return val % 1 === 0 ? val : '';
                        }
                    }
                }
            }
        }
    });

    // Provide legacy global reference if old code accesses orderChart
    window.orderChart = mainAnalyticsChart;
}

// Backward-compat proxy for salesChart
window.salesChart = {
    data: { labels: [], datasets: [{ data: [] }] },
    update: function () {
        if (mainAnalyticsChart && currentMetric === 'revenue') {
            refreshMainChart();
        }
    }
};

// ==========================================================================
// 2. Data Calculation Utilities
// ==========================================================================

function getCleanDate(order) {
    if (!order) return null;
    const str = order.dor || order.date;
    if (!str) return null;
    const cleanStr = str.includes('T') ? str : str.replace(' ', 'T');
    const d = new Date(cleanStr);
    return isNaN(d.getTime()) ? null : d;
}

function calculateMetricData(orders, period, metric) {
    const now = new Date();
    let labels = [];
    let values = [];

    // Filter valid orders: for revenue, prefer non-canceled orders (or delivered)
    const validOrders = orders.filter(o => {
        const s = (o.status || '').toLowerCase();
        return !s.includes('cancel') && !s.includes('fail');
    });

    const dataset = metric === 'revenue' ? validOrders : orders;

    if (period === 'thisYear') {
        labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        values = Array(12).fill(0);

        dataset.forEach(order => {
            const d = getCleanDate(order);
            if (!d) return;
            if (d.getFullYear() === now.getFullYear()) {
                const month = d.getMonth();
                const amt = metric === 'revenue' ? parseFloat(order.total || 0) : 1;
                values[month] += amt;
            }
        });
    } else if (period === 'thisMonth') {
        const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
        labels = Array.from({ length: daysInMonth }, (_, i) => (i + 1).toString());
        values = Array(daysInMonth).fill(0);

        dataset.forEach(order => {
            const d = getCleanDate(order);
            if (!d) return;
            if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) {
                const day = d.getDate();
                const amt = metric === 'revenue' ? parseFloat(order.total || 0) : 1;
                values[day - 1] += amt;
            }
        });
    } else if (period === 'thisWeek') {
        labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        values = Array(7).fill(0);

        const currentDay = now.getDay(); // 0 is Sun
        const distanceToMon = (currentDay + 6) % 7;
        const monday = new Date(now);
        monday.setDate(now.getDate() - distanceToMon);
        monday.setHours(0, 0, 0, 0);

        dataset.forEach(order => {
            const d = getCleanDate(order);
            if (!d) return;
            if (d >= monday && d <= now) {
                const dayIndex = (d.getDay() + 6) % 7; // 0 is Mon, 6 is Sun
                const amt = metric === 'revenue' ? parseFloat(order.total || 0) : 1;
                values[dayIndex] += amt;
            }
        });
    }

    return { labels, values };
}

function refreshMainChart() {
    if (!mainAnalyticsChart) return;

    const orders = window.allOrders || [];
    const { labels, values } = calculateMetricData(orders, currentPeriod, currentMetric);

    const canvas = document.getElementById('orderChart') || document.getElementById('mainAnalyticsCanvas');
    const ctx = canvas.getContext('2d');
    const primaryColor = currentMetric === 'revenue' ? '#005555' : '#2563eb';

    mainAnalyticsChart.data.labels = labels;
    mainAnalyticsChart.data.datasets[0].label = currentMetric === 'revenue' ? 'Revenue (₹)' : 'Orders';
    mainAnalyticsChart.data.datasets[0].data = values;
    mainAnalyticsChart.data.datasets[0].borderColor = primaryColor;
    mainAnalyticsChart.data.datasets[0].pointHoverBackgroundColor = primaryColor;
    mainAnalyticsChart.data.datasets[0].backgroundColor = createChartGradient(ctx);

    mainAnalyticsChart.update();

    // Update bottom summary strip
    updateChartSummaryStrip(values);
}

function updateChartSummaryStrip(values) {
    const total = values.reduce((sum, v) => sum + v, 0);
    const nonZero = values.filter(v => v > 0);
    const maxVal = values.length ? Math.max(...values) : 0;
    const avg = values.length ? (total / values.length) : 0;

    const totalEl = document.getElementById('chartSummaryTotal');
    const avgEl = document.getElementById('chartSummaryAvg');
    const peakEl = document.getElementById('chartSummaryPeak');

    if (totalEl) {
        totalEl.textContent = currentMetric === 'revenue' 
            ? `₹${total.toLocaleString('en-IN')}` 
            : `${total} Orders`;
    }
    if (avgEl) {
        avgEl.textContent = currentMetric === 'revenue' 
            ? `₹${Math.round(avg).toLocaleString('en-IN')}` 
            : `${avg.toFixed(1)} / period`;
    }
    if (peakEl) {
        peakEl.textContent = currentMetric === 'revenue' 
            ? `₹${maxVal.toLocaleString('en-IN')}` 
            : `${maxVal} Orders`;
    }
}

// ==========================================================================
// 3. Modern Order Fulfillment Donut Chart
// ==========================================================================

function initDonutChart() {
    const canvas = document.getElementById('donutChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    donutChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Pending', 'Ongoing', 'Delivered', 'Canceled', 'Returned'],
            datasets: [{
                data: [0, 0, 0, 0, 0],
                backgroundColor: [
                    '#f59e0b', // Pending (Amber)
                    '#3b82f6', // Ongoing (Blue)
                    '#10b981', // Delivered (Green)
                    '#ef4444', // Canceled (Red)
                    '#8b5cf6'  // Returned (Purple)
                ],
                borderWidth: 0,
                borderRadius: 6, // Modern rounded slice ends
                spacing: 4       // Sleek separation
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '72%',
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: '#0f172a',
                    titleColor: '#ffffff',
                    bodyColor: '#e2e8f0',
                    padding: 10,
                    cornerRadius: 8,
                    callbacks: {
                        label: function (context) {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const val = context.raw || 0;
                            const pct = total > 0 ? Math.round((val / total) * 100) : 0;
                            return ` ${context.label}: ${val} (${pct}%)`;
                        }
                    }
                }
            }
        }
    });
}

function updateDonutChart(orders) {
    if (!donutChart) return;

    const statusCount = {
        Pending: 0,
        Ongoing: 0,
        Delivered: 0,
        Canceled: 0,
        Returned: 0
    };

    orders.forEach(order => {
        const s = (order.status || '').toLowerCase();
        if (s.includes('pending')) statusCount.Pending++;
        else if (s.includes('processing') || s.includes('ongoing') || s.includes('packaging')) statusCount.Ongoing++;
        else if (s.includes('delivered')) statusCount.Delivered++;
        else if (s.includes('cancel')) statusCount.Canceled++;
        else if (s.includes('return')) statusCount.Returned++;
    });

    const datasetValues = [
        statusCount.Pending,
        statusCount.Ongoing,
        statusCount.Delivered,
        statusCount.Canceled,
        statusCount.Returned
    ];

    donutChart.data.datasets[0].data = datasetValues;
    donutChart.update();

    // Center total stat
    const totalOrders = orders.length;
    const centerNumberEl = document.getElementById('donutCenterNumber');
    if (centerNumberEl) {
        centerNumberEl.textContent = totalOrders;
    }

    // Update legend pills
    $('#legendCountPending').text(statusCount.Pending);
    $('#legendCountOngoing').text(statusCount.Ongoing);
    $('#legendCountDelivered').text(statusCount.Delivered);
    $('#legendCountCanceled').text(statusCount.Canceled);
    $('#legendCountReturned').text(statusCount.Returned);

    // Backward compatibility for old legend classes
    $(".c_pending").html(`<div class="legend-color" style="background-color: #f59e0b;"></div> Pending (${statusCount.Pending})`);
    $(".c_delivered").html(`<div class="legend-color" style="background-color: #10b981;"></div> Delivered (${statusCount.Delivered})`);
    $(".c_ongoing").html(`<div class="legend-color" style="background-color: #3b82f6;"></div> Ongoing (${statusCount.Ongoing})`);
    $(".c_canceled").html(`<div class="legend-color" style="background-color: #ef4444;"></div> Canceled (${statusCount.Canceled})`);
    $(".c_returned").html(`<div class="legend-color" style="background-color: #8b5cf6;"></div> Returned (${statusCount.Returned})`);
}

// ==========================================================================
// 4. API Data Fetching & Sync
// ==========================================================================

const getOrderData = () => {
    const targetUrl = (typeof apiurl !== 'undefined' && apiurl) ? apiurl : '../api/index.php';

    $.ajax({
        url: targetUrl,
        type: 'POST',
        data: { type: 'loadOrder' },
        success: function (response) {
            if (response && response !== 'error') {
                let orders = [];
                try {
                    orders = typeof response === 'object' ? response : JSON.parse(response);
                } catch (e) {
                    console.error('Error parsing order data:', e);
                    return;
                }

                if (Array.isArray(orders)) {
                    window.allOrders = orders;

                    // Update both modern charts
                    refreshMainChart();
                    updateDonutChart(orders);
                }
            }
        },
        error: function (xhr, status, error) {
            console.warn('getOrderData AJAX error:', error);
        }
    });
};

// ==========================================================================
// 5. Interactive UI Event Listeners
// ==========================================================================

$(document).ready(function () {
    // 1. Initialize charts
    initMainAnalyticsChart();
    initDonutChart();

    // 2. Metric switcher (Revenue vs Orders)
    $(document).on('click', '.metric-switch-btn', function () {
        $('.metric-switch-btn').removeClass('active');
        $(this).addClass('active');

        currentMetric = $(this).data('metric') || 'revenue';
        refreshMainChart();
    });

    // 3. Timeframe tabs (This Year, This Month, This Week)
    $(document).on('click', '.segmented-tab-btn, .tabs button', function () {
        $('.segmented-tab-btn, .tabs button').removeClass('active');
        $(this).addClass('active');

        const btnId = $(this).attr('id') || $(this).data('period');
        if (btnId === 'thisYear' || btnId === 'sthisYear') currentPeriod = 'thisYear';
        else if (btnId === 'thisMonth' || btnId === 'sthisMonth') currentPeriod = 'thisMonth';
        else if (btnId === 'thisWeek' || btnId === 'sthisWeek') currentPeriod = 'thisWeek';

        refreshMainChart();
    });
});

// Expose globally
window.getOrderData = getOrderData;
window.refreshMainChart = refreshMainChart;
