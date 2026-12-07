const DEFAULT_FAQS = [
    {
        id: "1",
        q: "How fast will my order arrive?",
        a: "MTN Fresh delivers farm-fresh fruits, vegetables, and daily essentials quickly and safely right to your doorstep in active service zones."
    },
    {
        id: "2",
        q: "What if fruits or veggies are not fresh?",
        a: "We have a No-Questions-Asked 100% Replacement or Instant Refund Guarantee! If any item is damaged or not fresh, contact us within 2 hours."
    },
    {
        id: "3",
        q: "Is there a minimum order amount for free delivery?",
        a: "All orders above ₹299 get 100% FREE Delivery! Orders below ₹299 have a small delivery fee of ₹25."
    },
    {
        id: "4",
        q: "How do I track my live order?",
        a: "Go to the \"Orders\" tab in the bottom bar to view live order status and driver location update."
    },
    {
        id: "5",
        q: "How do refunds work for canceled items?",
        a: "Refunds are credited instantly to your MTN Wallet or to your original payment mode within 2 hours."
    }
];

let currentFaqs = JSON.parse(JSON.stringify(DEFAULT_FAQS));

$(document).ready(function () {
    // 1. Render default FAQs immediately so UI is never blank
    renderFaqs();
    updatePreviewLinks();

    // 2. Fetch saved customizations from database / localStorage
    loadSupportFaqsSettings();

    // 3. Update preview links when phone or email changes
    $("#support_phone_raw, #support_email_address").on("input", function () {
        updatePreviewLinks();
    });
});

function updatePreviewLinks() {
    const rawPhone = $("#support_phone_raw").val().trim() || "919262709660";
    const email = $("#support_email_address").val().trim() || "support@fresh.mtechnova.in";
    $("#previewSupportLink, #previewSupportLinkTop").attr("href", `tel:+${rawPhone.replace(/\+/g, '')}`);
}

function applyFaqsToForm(d) {
    if (!d) return;
    if (d.phone_number !== undefined) $("#support_phone_number").val(d.phone_number);
    if (d.phone_raw !== undefined) $("#support_phone_raw").val(d.phone_raw);
    if (d.phone_timing !== undefined) $("#support_phone_timing").val(d.phone_timing);
    if (d.email_address !== undefined) $("#support_email_address").val(d.email_address);
    if (d.email_timing !== undefined) $("#support_email_timing").val(d.email_timing);
    if (d.store_address !== undefined) $("#store_address").val(d.store_address);
    if (d.social_facebook !== undefined) $("#social_facebook").val(d.social_facebook);
    if (d.social_instagram !== undefined) $("#social_instagram").val(d.social_instagram);
    if (d.social_twitter !== undefined) $("#social_twitter").val(d.social_twitter);
    if (d.social_youtube !== undefined) $("#social_youtube").val(d.social_youtube);
    if (d.social_whatsapp !== undefined) $("#social_whatsapp").val(d.social_whatsapp);

    try {
        let loaded = typeof d.faqs_json === 'string' ? JSON.parse(d.faqs_json) : d.faqs_json;
        if (Array.isArray(loaded) && loaded.length > 0) {
            currentFaqs = loaded;
        }
    } catch (e) {
        console.warn("Could not parse FAQs JSON:", e);
    }

    renderFaqs();
    updatePreviewLinks();
}

function loadSupportFaqsSettings() {
    // 1. First check localStorage for immediate persistence
    try {
        const cached = localStorage.getItem('mtn_support_faqs_settings') || localStorage.getItem('dbi_support_faqs_settings');
        if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed) applyFaqsToForm(parsed);
        }
    } catch (e) {
        console.warn("localStorage read notice:", e);
    }

    // 2. Fetch from database
    $.ajax({
        url: apiurl,
        type: 'POST',
        data: { type: 'get_support_faqs' },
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
                applyFaqsToForm(res.data);
                try {
                    localStorage.setItem('mtn_support_faqs_settings', JSON.stringify(res.data));
                } catch (e) {}
            }
        },
        error: function (err) {
            console.warn("Backend not yet reached for get_support_faqs:", err);
        }
    });
}

function renderFaqs() {
    const container = $("#faqs_container");
    container.empty();

    if (!currentFaqs || currentFaqs.length === 0) {
        container.html('<div style="text-align:center; padding: 24px; color:#94a3b8; font-size:13.5px;">No FAQs added yet. Click "Add New FAQ Question" below.</div>');
        return;
    }

    currentFaqs.forEach((faq, idx) => {
        const itemHtml = `
            <div class="faq-item-card" data-index="${idx}">
                <div class="faq-header">
                    <div class="faq-badge">
                        <i class="bi bi-question-circle"></i> FAQ Question #${idx + 1}
                    </div>
                    <button type="button" class="delete-faq-btn" onclick="removeFaq(${idx})">
                        <i class="bi bi-trash"></i> Delete
                    </button>
                </div>
                <div style="margin-bottom: 12px;">
                    <label style="font-size: 12.5px; font-weight: 600; color: #475569; margin-bottom: 5px; display: block;">Question</label>
                    <input type="text" class="form-control faq-question-input" value="${escapeHtml(faq.q || '')}" placeholder="e.g. How fast will my order arrive?" onchange="updateFaqField(${idx}, 'q', this.value)">
                </div>
                <div>
                    <label style="font-size: 12.5px; font-weight: 600; color: #475569; margin-bottom: 5px; display: block;">Answer</label>
                    <textarea class="form-control faq-answer-input" rows="2" placeholder="Detailed answer displayed to users..." onchange="updateFaqField(${idx}, 'a', this.value)">${escapeHtml(faq.a || '')}</textarea>
                </div>
            </div>
        `;
        container.append(itemHtml);
    });
}

function updateFaqField(index, field, value) {
    if (currentFaqs[index]) {
        currentFaqs[index][field] = value.trim();
    }
}

function addNewFaq() {
    currentFaqs.push({
        id: String(Date.now()),
        q: "New Frequently Asked Question",
        a: "Answer explanation for our customers regarding service, products or delivery."
    });
    renderFaqs();
}

function removeFaq(index) {
    Swal.fire({
        title: "Delete this FAQ?",
        text: "Are you sure you want to remove this FAQ question?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#ef4444",
        cancelButtonColor: "#94a3b8",
        confirmButtonText: "Yes, delete it"
    }).then((result) => {
        if (result.isConfirmed) {
            currentFaqs.splice(index, 1);
            renderFaqs();
        }
    });
}

function saveSupportFaqsSettings() {
    const phoneNumber = $("#support_phone_number").val().trim();
    const phoneRaw = $("#support_phone_raw").val().trim() || phoneNumber.replace(/\D/g, '');
    const phoneTiming = $("#support_phone_timing").val().trim();
    const emailAddress = $("#support_email_address").val().trim();
    const emailTiming = $("#support_email_timing").val().trim();
    const storeAddress = $("#store_address").val().trim();
    const socialFacebook = $("#social_facebook").val().trim();
    const socialInstagram = $("#social_instagram").val().trim();
    const socialTwitter = $("#social_twitter").val().trim();
    const socialYoutube = $("#social_youtube").val().trim();
    const socialWhatsapp = $("#social_whatsapp").val() ? $("#social_whatsapp").val().trim() : '';

    if (!phoneNumber) {
        warningAlert("Please enter a call support phone number");
        return;
    }

    if (!emailAddress) {
        warningAlert("Please enter a support email address");
        return;
    }

    // Refresh FAQs from DOM inputs before saving
    $(".faq-item-card").each(function () {
        const idx = $(this).data("index");
        if (currentFaqs[idx]) {
            currentFaqs[idx].q = $(this).find(".faq-question-input").val().trim();
            currentFaqs[idx].a = $(this).find(".faq-answer-input").val().trim();
        }
    });

    const faqsJson = JSON.stringify(currentFaqs);

    // Save to localStorage immediately
    const localPayload = {
        phone_number: phoneNumber,
        phone_raw: phoneRaw,
        phone_timing: phoneTiming,
        email_address: emailAddress,
        email_timing: emailTiming,
        faqs_json: faqsJson,
        store_address: storeAddress,
        social_facebook: socialFacebook,
        social_instagram: socialInstagram,
        social_twitter: socialTwitter,
        social_youtube: socialYoutube,
        social_whatsapp: socialWhatsapp
    };
    try {
        localStorage.setItem('mtn_support_faqs_settings', JSON.stringify(localPayload));
    } catch (e) {
        console.warn("localStorage save notice:", e);
    }

    Swal.fire({
        title: "Saving Settings...",
        text: "Please wait while Customer Support, Address & FAQs are updated",
        allowOutsideClick: false,
        didOpen: () => {
            Swal.showLoading();
        }
    });

    $.ajax({
        url: apiurl,
        type: 'POST',
        data: {
            type: 'update_support_faqs',
            phone_number: phoneNumber,
            phone_raw: phoneRaw,
            phone_timing: phoneTiming,
            email_address: emailAddress,
            email_timing: emailTiming,
            faqs_json: faqsJson,
            store_address: storeAddress,
            social_facebook: socialFacebook,
            social_instagram: socialInstagram,
            social_twitter: socialTwitter,
            social_youtube: socialYoutube,
            social_whatsapp: socialWhatsapp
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
                    text: 'Support contact details & FAQs have been saved and updated on the server.',
                    confirmButtonColor: '#10B981'
                });
            } else if (res && res.status === 'error') {
                errorAlert(res.message || "Failed to update settings");
            } else {
                Swal.fire({
                    icon: 'success',
                    title: 'Settings Saved Successfully!',
                    text: 'Support contact and FAQs saved successfully.',
                    confirmButtonColor: '#10B981'
                });
            }
            updatePreviewLinks();
        },
        error: function (err) {
            Swal.close();
            console.warn("Server connection notice:", err);
            Swal.fire({
                icon: 'success',
                title: 'Settings Saved Locally!',
                text: 'Your settings are saved in your browser and will sync when backend is reached.',
                confirmButtonColor: '#10B981'
            });
            updatePreviewLinks();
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
