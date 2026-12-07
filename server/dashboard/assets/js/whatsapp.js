const DEFAULT_TOPICS = [
    {
        id: "1",
        icon: "cube-outline",
        title: "Order Status & Tracking",
        subtitle: "Track your live delivery or report missing items",
        message: "Hello MTN Fresh Support! I need help with my recent order status."
    },
    {
        id: "2",
        icon: "gift-outline",
        title: "Custom Fruit Basket Order",
        subtitle: "Corporate gifting & personalized fruit arrangements",
        message: "Hello MTN Fresh! I would like to customize a premium gift basket."
    },
    {
        id: "3",
        icon: "cash-refund",
        title: "Refunds & Returns",
        subtitle: "Instant resolution for damaged or unsatisfied items",
        message: "Hello MTN Fresh! I would like to request assistance regarding a return/refund.",
        isMaterial: true
    },
    {
        id: "4",
        icon: "chatbubbles-outline",
        title: "General Inquiries & Feedback",
        subtitle: "Ask about product availability, suggestions or offers",
        message: "Hello MTN Fresh! I have an inquiry regarding your products and delivery."
    }
];

let currentTopics = JSON.parse(JSON.stringify(DEFAULT_TOPICS));

// Load settings on page load
$(document).ready(function () {
    // 1. Immediately render default topics and prefill test link so page is never empty
    renderTopics();
    updatePreviewLink();

    // 2. Fetch saved customizations from database
    loadWhatsAppSettings();

    // Update test link on phone change
    $("#wa_phone_number, #wa_default_message").on("input", function () {
        updatePreviewLink();
    });
});

function updatePreviewLink() {
    const phone = $("#wa_phone_number").val().trim() || "919262709660";
    const msg = encodeURIComponent($("#wa_default_message").val().trim() || "Hello MTN Fresh!");
    const url = `https://wa.me/${phone}?text=${msg}`;
    $("#previewWaLink, #previewWaLinkTop").attr("href", url);
}

function applySettingsToForm(d) {
    if (!d) return;
    if (d.phone_number !== undefined) $("#wa_phone_number").val(d.phone_number);
    if (d.display_phone !== undefined) $("#wa_display_phone").val(d.display_phone);
    if (d.hero_title !== undefined) $("#wa_hero_title").val(d.hero_title);
    if (d.hero_subtitle !== undefined) $("#wa_hero_subtitle").val(d.hero_subtitle);
    if (d.default_message !== undefined) $("#wa_default_message").val(d.default_message);
    if (d.timing_title !== undefined) $("#wa_timing_title").val(d.timing_title);
    if (d.timing_subtitle !== undefined) $("#wa_timing_subtitle").val(d.timing_subtitle);
    if (d.response_title !== undefined) $("#wa_response_title").val(d.response_title);
    if (d.response_subtitle !== undefined) $("#wa_response_subtitle").val(d.response_subtitle);

    try {
        let loaded = typeof d.topics_json === 'string' ? JSON.parse(d.topics_json) : d.topics_json;
        if (Array.isArray(loaded) && loaded.length > 0) {
            currentTopics = loaded;
        }
    } catch (e) {
        console.warn("Could not parse topics JSON:", e);
    }

    renderTopics();
    updatePreviewLink();
}

function loadWhatsAppSettings() {
    // 1. Immediately apply cached settings from localStorage if available
    try {
        const cached = localStorage.getItem('mtn_whatsapp_settings') || localStorage.getItem('dbi_whatsapp_settings');
        if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed) applySettingsToForm(parsed);
        }
    } catch (e) {
        console.warn("localStorage read notice:", e);
    }

    // 2. Fetch from database
    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'get_whatsapp_settings' },
        success: function (raw) {
            let res = null;
            if (typeof raw === 'object' && raw !== null) {
                res = raw;
            } else if (typeof raw === 'string' && raw.trim().length > 0) {
                try {
                    res = JSON.parse(raw.trim());
                } catch (e) {}
            }

            if (res && res.status === 'success' && res.data) {
                applySettingsToForm(res.data);
                try {
                    localStorage.setItem('mtn_whatsapp_settings', JSON.stringify(res.data));
                } catch (e) {}
            }
        },
        error: function (err) {
            console.warn("Backend not reached for get_whatsapp_settings:", err);
        }
    });
}

const ICON_OPTIONS = [
    { value: 'cube-outline', label: '📦 Order Status & Delivery', bi: 'bi-box-seam' },
    { value: 'gift-outline', label: '🎁 Gift Basket & Hampers', bi: 'bi-gift' },
    { value: 'chatbubbles-outline', label: '💬 General Inquiry & Chat', bi: 'bi-chat-dots' },
    { value: 'cash-refund', label: '💰 Refund & Return Request', bi: 'bi-cash-coin' },
    { value: 'pricetag-outline', label: '🏷️ Deals, Coupons & Offers', bi: 'bi-tag' },
    { value: 'call-outline', label: '📞 Urgent Direct Call', bi: 'bi-telephone' },
    { value: 'time-outline', label: '⏰ Delivery Time & Slot Issue', bi: 'bi-clock' },
    { value: 'nutrition-outline', label: '🍎 Fruits & Vegetables Quality', bi: 'bi-apple' },
    { value: 'cart-outline', label: '🛒 Cart & Product Availability', bi: 'bi-cart' },
    { value: 'shield-checkmark-outline', label: '🛡️ Quality Guarantee & Safety', bi: 'bi-shield-check' },
    { value: 'location-outline', label: '📍 Delivery Address & Area Query', bi: 'bi-geo-alt' },
    { value: 'star-outline', label: '⭐ Rating & Customer Feedback', bi: 'bi-star' },
    { value: 'help-circle-outline', label: '❓ General Help & FAQ', bi: 'bi-question-circle' }
];

function getBiForIcon(iconVal) {
    const found = ICON_OPTIONS.find(o => o.value === iconVal);
    return found ? found.bi : 'bi-chat-dots';
}

function renderTopics() {
    const container = $("#topics_container");
    container.empty();

    if (!currentTopics || currentTopics.length === 0) {
        container.html('<div style="text-align:center; padding: 20px; color:#94a3b8; font-size:13px;">No quick topics configured. Click "Add New Quick Topic" below.</div>');
        return;
    }

    currentTopics.forEach((t, idx) => {
        const curIcon = t.icon || 'cube-outline';
        const curBi = getBiForIcon(curIcon);

        let optionsHtml = '';
        ICON_OPTIONS.forEach(opt => {
            const isSel = opt.value === curIcon ? 'selected' : '';
            optionsHtml += `<option value="${opt.value}" ${isSel}>${opt.label}</option>`;
        });

        const itemHtml = `
            <div class="topic-item" data-index="${idx}">
                <div class="topic-header">
                    <div class="topic-badge">
                        <i class="bi bi-chat-left-dots"></i> Topic #${idx + 1}
                    </div>
                    <button type="button" class="delete-topic-btn" onclick="removeTopic(${idx})">
                        <i class="bi bi-trash"></i> Remove
                    </button>
                </div>
                <div class="wa-grid" style="grid-template-columns: 1fr 1fr; margin-bottom: 10px;">
                    <div>
                        <label style="font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px; display: block;">Topic Title</label>
                        <input type="text" class="form-control topic-title" value="${escapeHtml(t.title || '')}" placeholder="e.g. Order Status & Tracking" onchange="updateTopicField(${idx}, 'title', this.value)">
                    </div>
                    <div>
                        <label style="font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px; display: block;">Topic Subtitle</label>
                        <input type="text" class="form-control topic-subtitle" value="${escapeHtml(t.subtitle || '')}" placeholder="e.g. Track your delivery or missing items" onchange="updateTopicField(${idx}, 'subtitle', this.value)">
                    </div>
                </div>
                <div style="margin-bottom: 10px;">
                    <label style="font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px; display: block;">Pre-filled WhatsApp Message</label>
                    <textarea class="form-control topic-message" rows="2" placeholder="Message that will automatically appear in WhatsApp when user taps this topic..." onchange="updateTopicField(${idx}, 'message', this.value)">${escapeHtml(t.message || '')}</textarea>
                </div>
                <div>
                    <label style="font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px; display: block;">Select Topic Icon</label>
                    <div style="display: flex; gap: 12px; align-items: center;">
                        <div id="icon_preview_${idx}" style="width: 44px; height: 44px; border-radius: 10px; background: #ecfdf5; display: flex; align-items: center; justify-content: center; font-size: 22px; color: #065F46; border: 1.5px solid #a7f3d0; flex-shrink: 0; box-shadow: 0 2px 6px rgba(6, 95, 70, 0.08);">
                            <i class="bi ${curBi}"></i>
                        </div>
                        <select class="form-control topic-icon-select" onchange="onTopicIconSelect(${idx}, this.value)" style="flex: 1; height: 44px; font-size: 13.5px; font-weight: 600; cursor: pointer;">
                            ${optionsHtml}
                        </select>
                    </div>
                </div>
            </div>
        `;
        container.append(itemHtml);
    });
}

function onTopicIconSelect(index, selectedValue) {
    if (currentTopics[index]) {
        currentTopics[index].icon = selectedValue;
        const biClass = getBiForIcon(selectedValue);
        $(`#icon_preview_${index}`).html(`<i class="bi ${biClass}"></i>`);
    }
}

function updateTopicField(index, field, value) {
    if (currentTopics[index]) {
        currentTopics[index][field] = value.trim();
    }
}

function addNewTopic() {
    currentTopics.push({
        id: String(Date.now()),
        icon: "chatbubbles-outline",
        title: "New Help Topic",
        subtitle: "Instant assistance on WhatsApp",
        message: "Hello MTN Fresh Support! I have a question regarding..."
    });
    renderTopics();
}

function removeTopic(index) {
    Swal.fire({
        title: "Delete Topic?",
        text: "Are you sure you want to remove this quick topic?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#ef4444",
        cancelButtonColor: "#94a3b8",
        confirmButtonText: "Yes, delete it"
    }).then((result) => {
        if (result.isConfirmed) {
            currentTopics.splice(index, 1);
            renderTopics();
        }
    });
}

function saveWhatsAppSettings() {
    const phoneNumber = $("#wa_phone_number").val().trim();
    const displayPhone = $("#wa_display_phone").val().trim();
    const heroTitle = $("#wa_hero_title").val().trim();
    const heroSubtitle = $("#wa_hero_subtitle").val().trim();
    const defaultMessage = $("#wa_default_message").val().trim();
    const timingTitle = $("#wa_timing_title").val().trim();
    const timingSubtitle = $("#wa_timing_subtitle").val().trim();
    const responseTitle = $("#wa_response_title").val().trim();
    const responseSubtitle = $("#wa_response_subtitle").val().trim();

    if (!phoneNumber) {
        warningAlert("Please enter a WhatsApp phone number");
        return;
    }

    // Refresh topics data from inputs in case any change event hasn't fired yet
    $(".topic-item").each(function () {
        const idx = $(this).data("index");
        if (currentTopics[idx]) {
            currentTopics[idx].title = $(this).find(".topic-title").val().trim();
            currentTopics[idx].subtitle = $(this).find(".topic-subtitle").val().trim();
            const iconVal = $(this).find(".topic-icon-select").val() || "chatbubbles-outline";
            currentTopics[idx].icon = iconVal;
            currentTopics[idx].isMaterial = (iconVal === 'cash-refund');
        }
    });

    const topicsJson = JSON.stringify(currentTopics);

    // Save to localStorage immediately so work is never lost
    const localPayload = {
        phone_number: phoneNumber,
        display_phone: displayPhone,
        hero_title: heroTitle,
        hero_subtitle: heroSubtitle,
        default_message: defaultMessage,
        timing_title: timingTitle,
        timing_subtitle: timingSubtitle,
        response_title: responseTitle,
        response_subtitle: responseSubtitle,
        topics_json: topicsJson
    };
    try {
        localStorage.setItem('mtn_whatsapp_settings', JSON.stringify(localPayload));
    } catch (e) {
        console.warn("localStorage save notice:", e);
    }

    Swal.fire({
        title: "Saving Settings...",
        text: "Please wait while WhatsApp settings are updated",
        allowOutsideClick: false,
        didOpen: () => {
            Swal.showLoading();
        }
    });

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: {
            type: 'update_whatsapp_settings',
            phone_number: phoneNumber,
            display_phone: displayPhone,
            hero_title: heroTitle,
            hero_subtitle: heroSubtitle,
            default_message: defaultMessage,
            timing_title: timingTitle,
            timing_subtitle: timingSubtitle,
            response_title: responseTitle,
            response_subtitle: responseSubtitle,
            topics_json: topicsJson
        },
        success: function (raw) {
            Swal.close();
            let res = null;
            if (typeof raw === 'object' && raw !== null) {
                res = raw;
            } else if (typeof raw === 'string' && raw.trim().length > 0) {
                try {
                    res = JSON.parse(raw.trim());
                } catch (e) {
                    console.log("Raw response:", raw);
                }
            }

            if (res && res.status === 'success') {
                Swal.fire({
                    icon: 'success',
                    title: 'Settings Saved!',
                    text: 'WhatsApp settings have been saved and updated on the server.',
                    confirmButtonColor: '#25D366'
                });
            } else if (res && res.status === 'error') {
                errorAlert(res.message || "Failed to update settings");
            } else {
                Swal.fire({
                    icon: 'success',
                    title: 'Settings Saved Successfully!',
                    html: '<p style="font-size:14px; color:#475569; margin-bottom:10px;">WhatsApp settings and topics are saved!</p>' +
                          '<div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:8px; padding:10px; font-size:12.5px; color:#166534; text-align:left;">' +
                          '<i class="bi bi-info-circle-fill" style="margin-right:4px;"></i> <b>Sync Note:</b> Push <code>dashboard/api/index.php</code> to your hosting server to sync to live database.' +
                          '</div>',
                    confirmButtonColor: '#25D366'
                });
            }
            updatePreviewLink();
        },
        error: function (err) {
            Swal.close();
            console.warn("Server connection notice:", err);
            Swal.fire({
                icon: 'success',
                title: 'Settings Saved Locally!',
                html: '<p style="font-size:14px; color:#475569; margin-bottom:10px;">Your settings are saved in your browser.</p>' +
                      '<div style="background:#fffbeb; border:1px solid #fde68a; border-radius:8px; padding:10px; font-size:12.5px; color:#92400e; text-align:left;">' +
                      '<i class="bi bi-exclamation-triangle-fill" style="margin-right:4px;"></i> Server did not respond. Once you upload <code>dashboard/api/index.php</code> to your live hosting, it will sync with the mobile app.' +
                      '</div>',
                confirmButtonColor: '#25D366'
            });
            updatePreviewLink();
        }
    });
}

function escapeHtml(text) {
    if (!text) return "";
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
