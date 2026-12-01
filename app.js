// GITI Tech Engine - Unified Firestore Integration, Dynamic CMS Engine, Offline-First Cache & Canvas Generator (v6.1)

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
window.escapeHtml = escapeHtml;

function escapeJsAttr(str) {
    if (str === null || str === undefined) return '';
    return escapeHtml(String(str).replace(/\\/g, "\\\\").replace(/'/g, "\\'"));
}
window.escapeJsAttr = escapeJsAttr;

function sanitizeCmsUrl(url) {
    if (!url || typeof url !== 'string') return '#';
    const trimmed = url.trim();
    if (/^(javascript|data|vbscript):/i.test(trimmed)) return '#';
    return trimmed;
}

function safeStorageGet(key, fallbackValue) {
    try {
        const raw = localStorage.getItem(key);
        if (raw === null) return fallbackValue;
        return JSON.parse(raw);
    } catch (e) {
        return fallbackValue;
    }
}

function safeStorageSet(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {}
}

// --- نظام الإشعارات العائمة الأنيقة (Toast Notifications) ---
window.showGitiToast = function(message, type = 'info') {
    if (!document.body) return;
    let container = document.getElementById('giti-toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'giti-toast-container';
        container.style.cssText = 'position:fixed; top:76px; left:50%; transform:translateX(-50%); z-index:2147483647; display:flex; flex-direction:column; gap:8px; width:90%; max-width:390px; pointer-events:none;';
        document.body.appendChild(container);
    }

    const borderColors = { success: '#10b981', error: '#ef4444', warn: '#f59e0b', info: '#d4af37' };
    const accent = borderColors[type] || '#d4af37';

    const toast = document.createElement('div');
    toast.style.cssText = `background:rgba(11,34,56,0.97); color:#fff; border:1px solid ${accent}; border-right:4px solid ${accent}; padding:11px 16px; border-radius:10px; font-family:'Cairo',sans-serif; font-size:0.86rem; font-weight:700; box-shadow:0 12px 28px rgba(0,0,0,0.35); text-align:right; direction:rtl; opacity:0; transform:translateY(-12px); transition:all 0.25s ease;`;
    toast.textContent = message;
    container.appendChild(toast);

    requestAnimationFrame(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateY(0)';
    });

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-12px)';
        setTimeout(() => toast.remove(), 260);
    }, 3400);
};

// --- التحكم بالقائمة الجانبية (متوافق مع forceState وجميع الصفحات) ---
let lastSidebarToggleAt = 0;

function getSidebarElements() {
    const drawer = document.getElementById('sideDrawer') || document.querySelector('.side-drawer, .sidebar, nav.drawer');
    const overlay = document.getElementById('sidebarOverlay') || document.querySelector('.sidebar-overlay, .drawer-overlay');
    return { drawer, overlay };
}

function toggleSidebar(forceState) {
    const now = Date.now();
    if (typeof forceState !== 'boolean' && now - lastSidebarToggleAt < 120) return;
    lastSidebarToggleAt = now;

    const { drawer, overlay } = getSidebarElements();
    if (drawer) {
        const isOpen = typeof forceState === 'boolean' ? forceState : !drawer.classList.contains('open');
        drawer.classList.toggle('open', isOpen);
        drawer.style.pointerEvents = isOpen ? 'auto' : '';
        if (overlay) {
            overlay.classList.toggle('active', isOpen);
            overlay.style.pointerEvents = isOpen ? 'auto' : 'none';
        }
    }
}
window.toggleSidebar = toggleSidebar;
window.openSidebar = () => toggleSidebar(true);
window.closeSidebar = () => toggleSidebar(false);

// تهيئة المقال الافتتاحي لضمان عمله الفوري حتى قبل اكتمال تحميل السحابة أو في وضع الأوفلاين
const DEFAULT_FALLBACK_ARTICLES = {
    "1": {
        title: "أهمية أنظمة تخطيط موارد المؤسسات (ERP) في إدارة المتاجر والشركات الناشئة",
        category: "erp",
        date: "28 سبتمبر 2026",
        createdAtSeconds: 1790553600,
        content: "تعتبر أنظمة تخطيط موارد المؤسسات (ERP) العصب الرئيسي لأي نشاط تجاري حديث يسعى نحو النمو والاستدامة، حيث تساهم في الربط بين الفواتير والحسابات والتخزين الإلكتروني لتفادي الأخطاء البشرية وتسريع دورة رأس المال.\n\nمن خلال تطبيق GITI ERP، يمكنك إصدار فواتير المبيعات والمشتريات ومتابعة أرصدة العملاء والموردين وحركة الخزينة لحظياً حتى بدون اتصال بالإنترنت، مع إمكانية طباعة الفواتير بمقاس A5 أو تصديرها كملفات PDF احترافية ومزامنتها سحابياً بأمان تام.",
        imageUrl: ""
    }
};

let articlesDatabase = { ...DEFAULT_FALLBACK_ARTICLES };
window.articlesDatabase = articlesDatabase;

let currentActiveArticleId = null;
let unsubscribeArticleComments = null;

// مخازن نظام إدارة المحتوى الديناميكي (CMS Pages, Elements & Global Settings)
let cmsPagesDatabase = [];
let cmsElementsDatabase = [];
let cmsGlobalSettings = {};
let cmsRetryCount = 0;

// --- حاسبة تقدير القيمة لتطبيقات GITI ERP ---
window.calculateERPValue = function() {
    const inputEl = document.getElementById('calc-input');
    const resultEl = document.getElementById('calc-result');
    if (!inputEl || !resultEl) return;

    const count = parseInt(inputEl.value, 10);
    if (isNaN(count) || count <= 0) {
        resultEl.innerHTML = "⚠️ يرجى إدخال عدد معاملات صحيح أكثر من 0.";
        resultEl.style.color = "#dc2626";
        return;
    }

    const savedHours = Math.round((count * 3) / 60);
    const savedMoney = Math.round(count * 4.5);

    resultEl.innerHTML = `
        🎉 باستخدام <strong>تطبيق GITI ERP</strong>:
        <br>• توفر حوالي <strong>${savedHours} ساعة عمل</strong> شهرياً من وقت الإدخال اليدوي.
        <br>• تمنع هدراً مالياً وتقلل أخطاء الفواتير بقيمة تقديرية <strong>${savedMoney.toLocaleString('ar-EG')} ج.م</strong>.
    `;
    resultEl.style.color = "#15803d";
};

// --- مولد بطاقة العضوية المهنية (Canvas Generator) ---
let cardCanvas, cardCtx;
let userAvatarImg = new Image();
let isAvatarLoaded = false;
let isMainFeaturesBooted = false;

function syncCardWithUser(user) {
    if (!user || !cardCanvas) return;
    const nameInput = document.getElementById('cardUserName');
    if (nameInput && !nameInput.value && user.displayName) {
        nameInput.value = user.displayName;
    }
    if (user.photoURL && !isAvatarLoaded) {
        userAvatarImg.crossOrigin = "anonymous";
        userAvatarImg.src = user.photoURL;
        userAvatarImg.onload = () => {
            isAvatarLoaded = true;
            drawCard();
        };
    }
    drawCard();
}

function initMainAppFeatures() {
    if (isMainFeaturesBooted) return;
    isMainFeaturesBooted = true;

    if (typeof window.ensureAssistantMounted === 'function') {
        window.ensureAssistantMounted();
    }

    cardCanvas = document.getElementById('invitationCanvas');
    if (cardCanvas) {
        cardCtx = cardCanvas.getContext('2d');
        cardCanvas.width = 1000;
        cardCanvas.height = 562;
        drawCard();

        const nameInput = document.getElementById('cardUserName');
        if (nameInput) {
            nameInput.addEventListener('input', drawCard);
        }

        setTimeout(() => {
            if (window.auth?.currentUser) {
                syncCardWithUser(window.auth.currentUser);
            }
        }, 1000);
    }

    initDynamicArticles();
    initDynamicCmsEngine();

    const searchInput = document.getElementById('article-search');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase().trim();
            const articles = document.querySelectorAll('.article-item');
            articles.forEach(article => {
                const text = article.textContent.toLowerCase();
                article.style.display = text.includes(term) ? 'block' : 'none';
            });
        });
    }

    injectProfileModalHTML();
    injectCmsPageModalHTML();
    bindBackdropClosers();

    if (document.getElementById('pageReadsCounter')) {
        incrementAndFetchPageReads();
        fetchFirebaseInquiries();
    }
}

function bindBackdropClosers() {
    const { drawer, overlay } = getSidebarElements();
    if (overlay && !overlay.dataset.gitiBound) {
        overlay.dataset.gitiBound = '1';
        overlay.style.pointerEvents = drawer?.classList.contains('open') ? 'auto' : 'none';
        overlay.addEventListener('click', () => toggleSidebar(false));
    }
    if (drawer && !drawer.dataset.gitiLinksBound) {
        drawer.dataset.gitiLinksBound = '1';
        drawer.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => toggleSidebar(false));
        });
    }

    const modalClosers = [
        { id: 'article-modal', fn: () => closeFullArticle() },
        { id: 'user-profile-modal', fn: () => closeUserProfile() },
        { id: 'credential-modal', fn: () => closeCredentialModal() },
        { id: 'giti-cms-page-modal', fn: () => closeCmsDynamicPage() }
    ];
    modalClosers.forEach(({ id, fn }) => {
        const el = document.getElementById(id);
        if (el && !el.dataset.gitiBackdropBound) {
            el.dataset.gitiBackdropBound = '1';
            el.addEventListener('click', (e) => {
                if (e.target === el) fn();
            });
        }
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMainAppFeatures);
} else {
    initMainAppFeatures();
}

// الاستجابة الفورية فور جاهزية Firebase من أي صفحة
window.addEventListener('giti-firebase-ready', () => {
    articlesRetryCount = 0;
    cmsRetryCount = 0;
    initDynamicArticles();
    initDynamicCmsEngine();
    if (document.getElementById('pageReadsCounter')) {
        incrementAndFetchPageReads();
        fetchFirebaseInquiries();
    }
});

// مزامنة بطاقة العضوية عند تسجيل الدخول
window.addEventListener('giti-auth-changed', (e) => {
    if (e?.detail) {
        syncCardWithUser(e.detail);
    }
});

// إغلاق النوافذ المنبثقة والقائمة الجانبية عند الضغط على زر Escape
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const isVisible = (el) => el && window.getComputedStyle(el).display !== 'none';

        const articleModal = document.getElementById('article-modal');
        if (isVisible(articleModal)) closeFullArticle();

        const profileModal = document.getElementById('user-profile-modal');
        if (isVisible(profileModal)) closeUserProfile();

        const credModal = document.getElementById('credential-modal');
        if (isVisible(credModal)) closeCredentialModal();

        const cmsPageModal = document.getElementById('giti-cms-page-modal');
        if (isVisible(cmsPageModal)) closeCmsDynamicPage();

        const aiWin = document.getElementById('giti-ai-window');
        if (isVisible(aiWin)) {
            if (typeof window.closeGITIAssistant === 'function') {
                window.closeGITIAssistant();
            } else if (typeof window.toggleGITIAssistant === 'function') {
                window.toggleGITIAssistant(false);
            }
        }

        const { drawer } = getSidebarElements();
        if (drawer && drawer.classList.contains('open')) toggleSidebar(false);
    }
});

function drawCard() {
    if (!cardCtx || !cardCanvas) return;
    cardCtx.clearRect(0, 0, cardCanvas.width, cardCanvas.height);

    const grad = cardCtx.createLinearGradient(0, 0, cardCanvas.width, cardCanvas.height);
    grad.addColorStop(0, '#0b2238');
    grad.addColorStop(1, '#0f172a');
    cardCtx.fillStyle = grad;
    cardCtx.fillRect(0, 0, cardCanvas.width, cardCanvas.height);

    cardCtx.strokeStyle = '#d4af37';
    cardCtx.lineWidth = 8;
    cardCtx.strokeRect(20, 20, cardCanvas.width - 40, cardCanvas.height - 40);

    cardCtx.fillStyle = '#d4af37';
    cardCtx.font = 'bold 32px Cairo, sans-serif';
    cardCtx.textAlign = 'center';
    cardCtx.direction = 'rtl';
    cardCtx.fillText('GITI Tech & Business OS', cardCanvas.width / 2, 75);

    cardCtx.fillStyle = '#e2e8f0';
    cardCtx.font = '17px Cairo, sans-serif';
    cardCtx.fillText('بطاقة عضوية وشريك معتمد في الشبكة', cardCanvas.width / 2, 110);

    cardCtx.strokeStyle = '#d4af37';
    cardCtx.lineWidth = 2;
    cardCtx.beginPath();
    cardCtx.moveTo(cardCanvas.width / 2 - 140, 125);
    cardCtx.lineTo(cardCanvas.width / 2 + 140, 125);
    cardCtx.stroke();

    const centerX = cardCanvas.width / 2;
    const centerY = 230;
    const radius = 58;

    cardCtx.save();
    cardCtx.beginPath();
    cardCtx.arc(centerX, centerY, radius, 0, Math.PI * 2, true);
    cardCtx.closePath();
    cardCtx.clip();

    if (isAvatarLoaded) {
        cardCtx.drawImage(userAvatarImg, centerX - radius, centerY - radius, radius * 2, radius * 2);
    } else {
        cardCtx.fillStyle = '#1e293b';
        cardCtx.fillRect(centerX - radius, centerY - radius, radius * 2, radius * 2);
        cardCtx.fillStyle = '#d4af37';
        cardCtx.font = 'bold 15px Cairo, sans-serif';
        cardCtx.fillText('صورتك', centerX, centerY + 5);
    }
    cardCtx.restore();

    cardCtx.strokeStyle = '#d4af37';
    cardCtx.lineWidth = 4;
    cardCtx.beginPath();
    cardCtx.arc(centerX, centerY, radius, 0, Math.PI * 2, true);
    cardCtx.closePath();
    cardCtx.stroke();

    const inputNameEl = document.getElementById('cardUserName');
    const inputNameVal = inputNameEl ? inputNameEl.value.trim() : '';
    const fullNameText = inputNameVal !== '' ? inputNameVal : 'اسم العضو الكريم';

    cardCtx.fillStyle = '#ffffff';
    cardCtx.font = 'bold 28px Cairo, sans-serif';
    cardCtx.textAlign = 'center';
    cardCtx.fillText(fullNameText, cardCanvas.width / 2, 335);

    cardCtx.fillStyle = '#d4af37';
    cardCtx.font = 'bold 17px Cairo, sans-serif';
    cardCtx.fillText('عضو مشارك في منظومة GITI ERP و EIDCO و Na2la', cardCanvas.width / 2, 372);

    cardCtx.fillStyle = '#93c5fd';
    cardCtx.font = 'bold 15px Cairo, sans-serif';
    cardCtx.fillText('البوابة الرسمية: https://karamegy.github.io', cardCanvas.width / 2, 420);

    cardCtx.fillStyle = '#cbd5e1';
    cardCtx.font = '14px Cairo, sans-serif';
    cardCtx.fillText('منظومة GITI التقنية | أنظمة الفواتير واللوجستيات والأمن السحابي', cardCanvas.width / 2, 490);
}

window.drawCard = drawCard;

window.loadCardImage = function(event) {
    const file = event.target.files && event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            userAvatarImg.src = e.target.result;
            userAvatarImg.onload = function() {
                isAvatarLoaded = true;
                drawCard();
            };
        };
        reader.readAsDataURL(file);
    }
};

window.downloadInvitationCard = function() {
    if (!cardCanvas) return;
    const link = document.createElement('a');
    link.download = 'GITI_Member_Card.png';
    link.href = cardCanvas.toDataURL('image/png');
    link.click();
    showGitiToast('✅ تم تحميل بطاقة العضوية بنجاح!', 'success');
};

// =========================================================================
// محرك العرض السحابي الديناميكي للصفحات والأقسام والعناصر (GITI CMS Engine)
// =========================================================================
function renderCmsElementItemHTML(item) {
    if (!item || item.visible === false) return '';
    const safeTitle = escapeHtml(item.title || '');
    const rawContent = item.content || '';
    const formattedContent = escapeHtml(rawContent).replace(/\n/g, '<br>');
    const safeBtnText = escapeHtml(item.buttonText || '');
    const safeBtnUrl = sanitizeCmsUrl(item.buttonUrl || '');
    const safeImg = item.imageUrl ? escapeHtml(item.imageUrl) : '';
    const safeColor = /^#[0-9a-fA-F]{3,8}$/.test(item.accentColor || '') ? item.accentColor : '#0b2238';
    const isExternal = /^https?:\/\//i.test(safeBtnUrl);
    const targetAttr = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';

    if (item.type === 'hero_banner') {
        return `
            <div style="background: linear-gradient(135deg, var(--gov-blue-dark, #0b2238), #1e3a8a); color: #fff; padding: 24px; border-radius: 12px; margin-bottom: 16px; border-bottom: 4px solid var(--gov-gold, #d4af37); box-shadow: 0 8px 22px rgba(11,34,56,0.14);">
                <h3 style="margin: 0 0 8px 0; font-size: 1.25rem; color: var(--gov-gold, #d4af37); font-weight: 900;">${safeTitle}</h3>
                <p style="margin: 0 0 14px 0; font-size: 0.92rem; line-height: 1.8; color: #f1f5f9;">${formattedContent}</p>
                ${safeBtnText ? `<a href="${escapeHtml(safeBtnUrl)}"${targetAttr} style="display:inline-flex; align-items:center; gap:8px; background: var(--gov-gold, #d4af37); color: #0b2238; padding: 9px 18px; border-radius: 8px; font-weight: 800; font-size: 0.86rem; text-decoration: none;">${safeBtnText} <i class="fa-solid fa-arrow-left"></i></a>` : ''}
            </div>
        `;
    }

    if (item.type === 'cta_button') {
        return `
            <div style="text-align: center; margin: 14px 0;">
                <a href="${escapeHtml(safeBtnUrl)}"${targetAttr} style="display: inline-flex; align-items: center; justify-content: center; gap: 8px; background: ${safeColor}; color: #ffffff; padding: 12px 24px; border-radius: 8px; font-weight: 800; font-size: 0.92rem; text-decoration: none; box-shadow: 0 4px 12px rgba(0,0,0,0.12);">
                    <span>${safeBtnText || safeTitle}</span>
                    <i class="fa-solid fa-arrow-left"></i>
                </a>
            </div>
        `;
    }

    if (item.type === 'alert_notice') {
        return `
            <div style="background: #fffbeb; border: 1px solid #fde68a; border-right: 5px solid ${safeColor}; padding: 15px 18px; border-radius: 10px; margin-bottom: 14px;">
                <strong style="color: ${safeColor}; display: block; font-size: 0.96rem; margin-bottom: 4px;"><i class="fa-solid fa-bell"></i> ${safeTitle}</strong>
                <div style="font-size: 0.88rem; color: #334155; line-height: 1.75;">${formattedContent}</div>
            </div>
        `;
    }

    if (item.type === 'faq_item') {
        return `
            <details style="border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 10px; background: #f8fafc; overflow: hidden;">
                <summary style="padding: 13px 16px; font-weight: 800; font-size: 0.92rem; color: var(--gov-blue-dark, #0b2238); cursor: pointer; display: flex; justify-content: space-between; align-items: center;">
                    <span>${safeTitle}</span>
                    <i class="fa-solid fa-chevron-down" style="color: var(--gov-gold, #d4af37);"></i>
                </summary>
                <div style="padding: 14px 16px; font-size: 0.88rem; line-height: 1.8; color: #475569; background: #ffffff; border-top: 1px solid #e2e8f0;">
                    ${formattedContent}
                </div>
            </details>
        `;
    }

    if (item.type === 'image_block') {
        return `
            <div style="border: 1px solid var(--border-color, #e2e8f0); border-radius: 12px; overflow: hidden; margin-bottom: 16px; background: #ffffff;">
                ${safeImg ? `<img src="${safeImg}" alt="${safeTitle}" loading="lazy" style="width: 100%; max-height: 280px; object-fit: cover; display: block;">` : ''}
                <div style="padding: 16px;">
                    <h4 style="margin: 0 0 6px 0; color: var(--gov-blue-dark, #0b2238); font-size: 1.05rem; font-weight: 800;">${safeTitle}</h4>
                    <div style="margin: 0; font-size: 0.9rem; color: #475569; line-height: 1.8;">${formattedContent}</div>
                </div>
            </div>
        `;
    }

    if (item.type === 'custom_html') {
        return `<div class="giti-cms-custom-block" style="margin-bottom: 14px;">${rawContent}</div>`;
    }

    // الافتراضي: بطاقة محتوى / ميزة (info_card)
    return `
        <div style="border: 1px solid var(--border-color, #e2e8f0); border-top: 4px solid ${safeColor}; border-radius: 12px; padding: 18px; margin-bottom: 14px; background: #ffffff; box-shadow: 0 3px 10px rgba(11,34,56,0.03);">
            ${safeImg ? `<img src="${safeImg}" alt="${safeTitle}" loading="lazy" style="width: 100%; max-height: 210px; object-fit: cover; border-radius: 8px; margin-bottom: 12px;">` : ''}
            <h4 style="margin: 0 0 8px 0; color: var(--gov-blue-dark, #0b2238); font-size: 1.05rem; font-weight: 800;">${safeTitle}</h4>
            <div style="margin: 0 0 ${safeBtnText ? '12px' : '0'} 0; font-size: 0.9rem; color: #475569; line-height: 1.8;">${formattedContent}</div>
            ${safeBtnText ? `<a href="${escapeHtml(safeBtnUrl)}"${targetAttr} style="display:inline-flex; align-items:center; gap:6px; background: ${safeColor}; color: #ffffff; padding: 8px 16px; border-radius: 6px; font-weight: 700; font-size: 0.84rem; text-decoration: none;">${safeBtnText} <i class="fa-solid fa-arrow-left"></i></a>` : ''}
        </div>
    `;
}

function applyGlobalCmsSettingsToUI(settings) {
    if (!settings || typeof settings !== 'object') return;

    if (settings.tickerText) {
        const tickerEl = document.querySelector('.ticker-text');
        if (tickerEl) tickerEl.textContent = settings.tickerText;
    }

    if (settings.legalBarText) {
        const legalEl = document.querySelector('.legal-disclaimer-bar');
        if (legalEl) {
            legalEl.innerHTML = `ℹ <strong>تنويه إعلامي:</strong> ${escapeHtml(settings.legalBarText)}`;
        }
    }

    const existingBanner = document.getElementById('giti-global-announcement-banner');
    if (settings.globalBannerEnabled && settings.globalBannerText) {
        let banner = existingBanner;
        if (!banner) {
            banner = document.createElement('div');
            banner.id = 'giti-global-announcement-banner';
            banner.style.cssText = 'background: linear-gradient(90deg, #0b2238, #1e3a8a); color: #ffffff; border-bottom: 2px solid #d4af37; padding: 10px 16px; text-align: center; font-size: 0.88rem; font-weight: 800; direction: rtl;';
            const headerEl = document.querySelector('header');
            if (headerEl && headerEl.parentNode) {
                headerEl.parentNode.insertBefore(banner, headerEl.nextSibling);
            } else if (document.body) {
                document.body.prepend(banner);
            }
        }
        banner.innerHTML = `<i class="fa-solid fa-bullhorn" style="color: #d4af37; margin-left: 6px;"></i> ${escapeHtml(settings.globalBannerText)}`;
    } else if (existingBanner) {
        existingBanner.remove();
    }

    if (settings.whatsappNumber) {
        const cleanWa = String(settings.whatsappNumber).replace(/[^0-9]/g, '');
        if (cleanWa) {
            document.querySelectorAll('a[href*="wa.me/201114099799"]').forEach(a => {
                a.href = a.href.replace('wa.me/201114099799', `wa.me/${cleanWa}`);
            });
        }
    }

    if (settings.supportEmail) {
        const cleanMail = String(settings.supportEmail).trim();
        if (cleanMail && cleanMail.includes('@')) {
            document.querySelectorAll('a[href^="mailto:eelkady188@gmail.com"]').forEach(a => {
                a.href = `mailto:${cleanMail}`;
                if (a.textContent.includes('eelkady188@gmail.com')) {
                    a.textContent = cleanMail;
                }
            });
        }
    }
}

function renderDynamicCmsUI() {
    applyGlobalCmsSettingsToUI(cmsGlobalSettings);

    const visiblePages = cmsPagesDatabase
        .filter(p => p && p.visible !== false)
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

    const visibleElements = cmsElementsDatabase
        .filter(el => el && el.visible !== false)
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

    // 1. حقن روابط الصفحات الجديدة في القائمة الجانبية (sidebar-links)
    const sidebarLinks = document.querySelector('.sidebar-links');
    if (sidebarLinks) {
        sidebarLinks.querySelectorAll('.giti-cms-sidebar-link').forEach(el => el.remove());

        const sidebarPages = visiblePages.filter(p => p.targetLocation === 'sidebar_and_home' || p.targetLocation === 'sidebar_only');
        const aboutAnchor = sidebarLinks.querySelector('a[href="about.html"]');

        sidebarPages.forEach(page => {
            const link = document.createElement('a');
            link.className = 'giti-cms-sidebar-link';
            link.href = `?cms_page=${encodeURIComponent(page.slug || page.id)}`;
            const safeIcon = /^fa-[a-z0-9-]+$/i.test(page.icon || '') ? page.icon : 'fa-layer-group';
            link.innerHTML = `<i class="fa-solid ${escapeHtml(safeIcon)}" style="color: var(--gov-gold);"></i> ${escapeHtml(page.title)}${page.badge ? ` <span style="background:var(--gov-gold); color:var(--gov-blue-dark); padding:1px 6px; border-radius:4px; font-size:0.68rem; font-weight:800; margin-right:4px;">${escapeHtml(page.badge)}</span>` : ''}`;
            link.addEventListener('click', (e) => {
                e.preventDefault();
                toggleSidebar(false);
                openCmsDynamicPage(page.id);
            });

            if (aboutAnchor) {
                sidebarLinks.insertBefore(link, aboutAnchor);
            } else {
                sidebarLinks.appendChild(link);
            }
        });
    }

    // 2. حقن الأقسام الجديدة والعناصر المميزة في الصفحة الرئيسية (index.html)
    const articlesContainer = document.getElementById('articles-container');
    if (articlesContainer) {
        let homeRoot = document.getElementById('giti-cms-home-root');
        if (!homeRoot) {
            homeRoot = document.createElement('div');
            homeRoot.id = 'giti-cms-home-root';
            homeRoot.style.cssText = 'margin-bottom: 24px;';
            const parentSection = articlesContainer.closest('section, .card') || articlesContainer;
            parentSection.parentNode.insertBefore(homeRoot, parentSection);
        }

        let homeHtml = '';

        // أ) العناصر المميزة المثبتة في الرئيسية (home_featured)
        const homeFeaturedItems = visibleElements.filter(el => el.pageId === 'home_featured');
        if (homeFeaturedItems.length > 0) {
            homeHtml += `<div style="margin-bottom: 20px;">`;
            homeFeaturedItems.forEach(el => {
                homeHtml += renderCmsElementItemHTML(el);
            });
            homeHtml += `</div>`;
        }

        // ب) الأقسام والصفحات المخصصة للظهور في الرئيسية
        const homePages = visiblePages.filter(p => p.targetLocation === 'sidebar_and_home' || p.targetLocation === 'home_section');
        homePages.forEach(page => {
            const pageElements = visibleElements.filter(el => el.pageId === page.id);
            const safeIcon = /^fa-[a-z0-9-]+$/i.test(page.icon || '') ? page.icon : 'fa-layer-group';
            const jsSafePageId = escapeJsAttr(page.id);

            homeHtml += `
                <section id="cms-sec-${escapeHtml(page.slug || page.id)}" class="card" style="padding: 24px; border-top: 5px solid var(--gov-gold, #d4af37); margin-bottom: 22px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 10px;">
                        <h2 style="margin: 0; font-size: 1.3rem; color: var(--gov-blue-dark, #0b2238); font-weight: 900; display: flex; align-items: center; gap: 8px;">
                            <i class="fa-solid ${escapeHtml(safeIcon)}" style="color: var(--gov-gold, #d4af37);"></i>
                            <span>${escapeHtml(page.title)}</span>
                            ${page.badge ? `<span class="badge badge-paid" style="font-size: 0.72rem;">${escapeHtml(page.badge)}</span>` : ''}
                        </h2>
                        <button type="button" onclick="openCmsDynamicPage('${jsSafePageId}')" style="background: #f1f5f9; color: var(--gov-blue-dark, #0b2238); border: 1px solid #cbd5e1; padding: 6px 12px; border-radius: 6px; font-size: 0.8rem; font-weight: 700; cursor: pointer;">
                            عرض الصفحة كاملة <i class="fa-solid fa-up-right-from-square"></i>
                        </button>
                    </div>
                    ${page.description ? `<p style="font-size: 0.9rem; color: #64748b; line-height: 1.8; margin: 0 0 14px 0;">${escapeHtml(page.description)}</p>` : ''}
                    <div>
                        ${pageElements.map(renderCmsElementItemHTML).join('')}
                    </div>
                </section>
            `;
        });

        homeRoot.innerHTML = homeHtml;
    }

    // 3. حقن العناصر الإضافية في دليل التطبيقات (apps.html)
    const appsGrid = document.getElementById('apps-directory-container');
    if (appsGrid) {
        const appsFeaturedItems = visibleElements.filter(el => el.pageId === 'apps_featured');
        let appsRoot = document.getElementById('giti-cms-apps-root');
        if (appsFeaturedItems.length > 0) {
            if (!appsRoot) {
                appsRoot = document.createElement('div');
                appsRoot.id = 'giti-cms-apps-root';
                appsRoot.style.cssText = 'margin-bottom: 26px;';
                appsGrid.parentNode.insertBefore(appsRoot, appsGrid.nextSibling);
            }
            appsRoot.innerHTML = appsFeaturedItems.map(renderCmsElementItemHTML).join('');
        } else if (appsRoot) {
            appsRoot.innerHTML = '';
        }
    }

    // 4. فتح الصفحة الديناميكية تلقائياً إذا كان الرابط يحتوي على ?cms_page=slug
    checkUrlForDynamicCmsPage();
}

function injectCmsPageModalHTML() {
    if (!document.body || document.getElementById('giti-cms-page-modal')) return;
    const modalHTML = `
        <div id="giti-cms-page-modal" style="display: none; position: fixed; inset: 0; background: rgba(11, 34, 56, 0.88); z-index: 12020; overflow-y: auto; padding: 18px;">
            <div class="card" style="max-width: 820px; margin: 30px auto; position: relative; padding: 28px; border-top: 5px solid var(--gov-gold, #d4af37); text-align: right; direction: rtl;">
                <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 16px; border-bottom: 1px solid #e2e8f0; padding-bottom: 12px;">
                    <button type="button" id="cms-modal-share-btn" style="background: #f1f5f9; color: var(--gov-blue-dark, #0b2238); border: 1px solid #cbd5e1; padding: 6px 12px; border-radius: 6px; cursor: pointer; font-weight: 700; font-size: 0.8rem;">
                        <i class="fa-solid fa-link"></i> نسخ رابط الصفحة
                    </button>
                    <button type="button" onclick="closeCmsDynamicPage()" style="background: var(--primary-red, #dc2626); color: #fff; border: none; padding: 6px 14px; border-radius: 6px; cursor: pointer; font-weight: 800; font-size: 0.84rem;">✕ إغلاق الصفحة</button>
                </div>
                <div id="giti-cms-page-modal-body"></div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

window.openCmsDynamicPage = function(idOrSlug) {
    injectCmsPageModalHTML();
    const modal = document.getElementById('giti-cms-page-modal');
    const body = document.getElementById('giti-cms-page-modal-body');
    const shareBtn = document.getElementById('cms-modal-share-btn');
    if (!modal || !body) return;

    const page = cmsPagesDatabase.find(p => p.id === idOrSlug || p.slug === idOrSlug);
    if (!page) {
        showGitiToast('⚠️ الصفحة المطلوبة غير متوفرة حالياً.', 'warn');
        return;
    }

    const pageElements = cmsElementsDatabase
        .filter(el => el && el.visible !== false && el.pageId === page.id)
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

    const safeIcon = /^fa-[a-z0-9-]+$/i.test(page.icon || '') ? page.icon : 'fa-layer-group';

    body.innerHTML = `
        <div style="margin-bottom: 18px;">
            <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 8px;">
                <span style="width: 38px; height: 38px; border-radius: 10px; background: var(--gov-blue-dark, #0b2238); color: var(--gov-gold, #d4af37); display: inline-flex; align-items: center; justify-content: center; font-size: 1.1rem;">
                    <i class="fa-solid ${escapeHtml(safeIcon)}"></i>
                </span>
                <h2 style="margin: 0; font-size: 1.45rem; color: var(--gov-blue-dark, #0b2238); font-weight: 900;">${escapeHtml(page.title)}</h2>
                ${page.badge ? `<span class="badge badge-paid">${escapeHtml(page.badge)}</span>` : ''}
            </div>
            ${page.description ? `<p style="font-size: 0.94rem; color: #475569; line-height: 1.85; margin: 0;">${escapeHtml(page.description)}</p>` : ''}
        </div>
        <div>
            ${pageElements.length > 0 ? pageElements.map(renderCmsElementItemHTML).join('') : '<p style="text-align:center; color:#64748b; padding: 24px; background: #f8fafc; border-radius: 8px;">لا توجد عناصر منشورة داخل هذه الصفحة حالياً.</p>'}
        </div>
    `;

    if (shareBtn) {
        const shareUrl = `${window.location.origin}${window.location.pathname}?cms_page=${encodeURIComponent(page.slug || page.id)}`;
        shareBtn.onclick = () => {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(shareUrl).then(() => showGitiToast('📋 تم نسخ رابط الصفحة المباشر!', 'success'));
            } else {
                showGitiToast(shareUrl, 'info');
            }
        };
    }

    try {
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.set('cms_page', page.slug || page.id);
        window.history.replaceState({}, '', nextUrl.toString());
    } catch (e) {}

    modal.style.display = 'block';
};

window.closeCmsDynamicPage = function() {
    const modal = document.getElementById('giti-cms-page-modal');
    if (modal) modal.style.display = 'none';
    try {
        const nextUrl = new URL(window.location.href);
        if (nextUrl.searchParams.has('cms_page')) {
            nextUrl.searchParams.delete('cms_page');
            window.history.replaceState({}, '', nextUrl.toString());
        }
    } catch (e) {}
};

let hasCheckedUrlCmsParam = false;
function checkUrlForDynamicCmsPage() {
    if (hasCheckedUrlCmsParam) return;
    try {
        const params = new URLSearchParams(window.location.search);
        const targetSlug = params.get('cms_page');
        if (targetSlug && cmsPagesDatabase.length > 0) {
            hasCheckedUrlCmsParam = true;
            openCmsDynamicPage(targetSlug);
        }
    } catch (e) {}
}

async function initDynamicCmsEngine() {
    // 1. التحميل الفوري من التخزين المحلي (Offline-First)
    const cachedPages = safeStorageGet('giti_cached_cms_pages', null);
    const cachedElements = safeStorageGet('giti_cached_cms_elements', null);
    const cachedSettings = safeStorageGet('giti_cached_cms_settings', null);

    if (Array.isArray(cachedPages)) cmsPagesDatabase = cachedPages;
    if (Array.isArray(cachedElements)) cmsElementsDatabase = cachedElements;
    if (cachedSettings && typeof cachedSettings === 'object') cmsGlobalSettings = cachedSettings;

    if (cmsPagesDatabase.length > 0 || cmsElementsDatabase.length > 0 || Object.keys(cmsGlobalSettings).length > 0) {
        renderDynamicCmsUI();
    }

    // 2. المزامنة مع سحابة Firebase
    if (!window.db) {
        if (cmsRetryCount < 10) {
            cmsRetryCount++;
            setTimeout(initDynamicCmsEngine, 350);
        }
        return;
    }

    const getDocsFn = window.firebaseModules?.getDocs || window.getDocs;
    const getDocFn = window.firebaseModules?.getDoc || window.getDoc;
    const docFn = window.firebaseModules?.doc || window.doc;
    const collectionFn = window.firebaseModules?.collection || window.collection;

    if (typeof getDocsFn !== 'function' || typeof collectionFn !== 'function') return;

    try {
        const [pagesSnap, elementsSnap] = await Promise.all([
            getDocsFn(collectionFn(window.db, 'cms_pages')),
            getDocsFn(collectionFn(window.db, 'cms_elements'))
        ]);

        const freshPages = [];
        pagesSnap.forEach(d => freshPages.push({ id: d.id, ...d.data() }));

        const freshElements = [];
        elementsSnap.forEach(d => freshElements.push({ id: d.id, ...d.data() }));

        cmsPagesDatabase = freshPages;
        cmsElementsDatabase = freshElements;

        safeStorageSet('giti_cached_cms_pages', freshPages);
        safeStorageSet('giti_cached_cms_elements', freshElements);

        if (typeof getDocFn === 'function' && typeof docFn === 'function') {
            try {
                const settingsSnap = await getDocFn(docFn(window.db, 'cms_settings', 'global'));
                if (settingsSnap.exists()) {
                    cmsGlobalSettings = settingsSnap.data();
                    safeStorageSet('giti_cached_cms_settings', cmsGlobalSettings);
                }
            } catch (err) {}
        }

        renderDynamicCmsUI();
    } catch (err) {
        console.warn("CMS Sync Info:", err);
    }
}

// --- عرض المقالات في الواجهة (يدعم البيانات السحابية والكاش المحلي) ---
function renderArticlesFeed(container) {
    if (!container) return;
    const ids = Object.keys(articlesDatabase).sort((a, b) => {
        const timeA = articlesDatabase[a]?.createdAtSeconds || 0;
        const timeB = articlesDatabase[b]?.createdAtSeconds || 0;
        return timeB - timeA;
    });

    if (ids.length === 0) {
        container.innerHTML = "<p style='text-align:center; color:#64748b; padding:30px; background:#fff; border-radius:8px;'>لا توجد مقالات منشورة حالياً.</p>";
        return;
    }

    let html = "";
    ids.forEach((id) => {
        const art = articlesDatabase[id];
        const safeCat = escapeHtml(art.category || 'عام');
        const safeTitle = escapeHtml(art.title || 'بدون عنوان');
        const safeImg = art.imageUrl ? escapeHtml(art.imageUrl) : '';
        const rawExcerpt = art.content ? art.content.substring(0, 160) + (art.content.length > 160 ? '...' : '') : '';
        const safeExcerpt = escapeHtml(rawExcerpt);
        const jsSafeId = escapeJsAttr(id);

        html += `
            <article class="card article-item" data-category="${safeCat}" data-id="${escapeHtml(id)}" style="margin-bottom: 20px; padding: 20px;">
                ${safeImg ? `<img src="${safeImg}" alt="${safeTitle}" loading="lazy" style="width: 100%; height: 190px; border-radius: 8px; object-fit: cover; margin-bottom: 12px; border: 1px solid var(--border-color);">` : ''}
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <span class="badge badge-paid">${safeCat}</span>
                    <span style="font-size: 0.8rem; color: #64748b;"><i class="fa-regular fa-clock"></i> 3 دقائق</span>
                </div>
                <h2 style="font-size: 1.25rem; color: var(--gov-blue-dark); margin: 8px 0; font-weight: 800;">${safeTitle}</h2>
                <p style="color: #64748b; font-size: 0.8rem; margin-bottom: 12px;">نشر سحابياً عبر GITI CMS • ${escapeHtml(art.date)}</p>
                <div style="font-size: 0.92rem; line-height: 1.8; color: var(--text-dark);">
                    <p>${safeExcerpt}</p>
                </div>
                <div style="margin-top: 15px; display: flex; gap: 10px; align-items: center; justify-content: space-between; flex-wrap: wrap; border-top: 1px dashed #e2e8f0; padding-top: 12px;">
                    <div style="display: flex; gap: 10px;">
                        <button type="button" onclick="openFullArticle('${jsSafeId}')" class="submit-btn" style="width: auto; padding: 8px 18px; font-size: 0.85rem;">قراءة المقال كاملاً</button>
                        <button type="button" onclick="toggleBookmark('${jsSafeId}')" style="background: #f1f5f9; border: 1px solid #cbd5e1; padding: 8px 12px; border-radius: 6px; cursor: pointer; font-weight: 700;" title="حفظ المقال">🔖 حفظ</button>
                    </div>
                    <span style="font-size: 0.8rem; color: var(--gov-gold); font-weight: 700;">⭐ 5.0 / 5</span>
                </div>
            </article>
        `;
    });

    container.innerHTML = html;
    renderBookmarks();
}
window.renderArticlesFeed = renderArticlesFeed;

// --- جلب المقالات ديناميكياً من سحابة Firebase مع دعم Offline-First ---
let articlesRetryCount = 0;

async function initDynamicArticles() {
    const container = document.getElementById('articles-container');
    if (!container) return;

    const cached = safeStorageGet('giti_cached_articles', null);
    if (cached && typeof cached === 'object' && Object.keys(cached).length > 0) {
        articlesDatabase = cached;
        window.articlesDatabase = articlesDatabase;
        renderArticlesFeed(container);
    }

    if (!window.db) {
        if (articlesRetryCount < 10) {
            articlesRetryCount++;
            setTimeout(initDynamicArticles, 350);
        } else {
            renderArticlesFeed(container);
        }
        return;
    }

    try {
        const getDocsFn = window.firebaseModules?.getDocs || window.getDocs;
        const collectionFn = window.firebaseModules?.collection || window.collection;
        if (typeof getDocsFn !== 'function' || typeof collectionFn !== 'function') {
            renderArticlesFeed(container);
            return;
        }
        const querySnapshot = await getDocsFn(collectionFn(window.db, "articles"));
        
        if (!querySnapshot.empty) {
            articlesDatabase = {};
            querySnapshot.forEach((docSnap) => {
                const data = docSnap.data();
                const id = docSnap.id;
                const sec = data.createdAt?.seconds || (typeof data.createdAt === 'number' ? data.createdAt : 0);
                
                articlesDatabase[id] = {
                    title: data.title || 'بدون عنوان',
                    category: data.category || 'عام',
                    createdAtSeconds: sec,
                    date: sec ? new Date(sec * 1000).toLocaleDateString('ar-EG') : "حديثاً",
                    content: data.content || '',
                    imageUrl: data.imageUrl || ""
                };
            });
            window.articlesDatabase = articlesDatabase;
            safeStorageSet('giti_cached_articles', articlesDatabase);
        }

        renderArticlesFeed(container);
    } catch (err) {
        console.error("Error loading articles:", err);
        renderArticlesFeed(container);
    }
}

window.filterCategory = function(category) {
    const articles = document.querySelectorAll('.article-item');
    articles.forEach(article => {
        if (category === 'all' || article.getAttribute('data-category') === category) {
            article.style.display = 'block';
        } else {
            article.style.display = 'none';
        }
    });

    const catButtons = document.querySelectorAll('.cat-btn');
    catButtons.forEach(btn => {
        if (btn.getAttribute('data-cat') === category) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
};

window.openFullArticle = function(id) {
    currentActiveArticleId = id;
    const modal = document.getElementById('article-modal');
    const area = document.getElementById('modal-content-area');
    const articleData = articlesDatabase[id];

    if (articleData && modal && area) {
        const safeImg = articleData.imageUrl ? escapeHtml(articleData.imageUrl) : '';
        const safeTitle = escapeHtml(articleData.title);
        const safeCat = escapeHtml(articleData.category);
        const safeDate = escapeHtml(articleData.date);
        const formattedContent = escapeHtml(articleData.content).replace(/\n/g, '<br>');

        area.innerHTML = `
            ${safeImg ? `<img src="${safeImg}" alt="${safeTitle}" style="width: 100%; height: 240px; border-radius: 8px; object-fit: cover; margin-bottom: 15px; border: 1px solid var(--border-color);">` : ''}
            <span class="badge badge-paid" style="margin-bottom: 10px; display: inline-block;">${safeCat}</span>
            <h2 style="font-size: 1.35rem; color: var(--gov-blue-dark); margin-bottom: 8px; font-weight: 900;">${safeTitle}</h2>
            <p style="font-size: 0.8rem; color: #64748b; margin-bottom: 20px;">تاريخ النشر: ${safeDate}</p>
            <div style="font-size: 0.96rem; line-height: 1.95; color: var(--text-dark);">${formattedContent}</div>
        `;

        const feedback = document.getElementById('rating-feedback');
        if (feedback) {
            const savedRatings = safeStorageGet('giti_article_ratings', {});
            if (savedRatings[id]) {
                feedback.innerHTML = `⭐ تقييمك السابق لهذا المقال: (${savedRatings[id]} نجوم)`;
                feedback.style.color = '#15803d';
            } else {
                feedback.innerHTML = '';
            }
        }

        modal.style.display = 'block';
        loadFirebaseComments(id);
    }
};

window.closeFullArticle = function() {
    const modal = document.getElementById('article-modal');
    if (modal) modal.style.display = 'none';
    if (typeof unsubscribeArticleComments === 'function') {
        unsubscribeArticleComments();
        unsubscribeArticleComments = null;
    }
    currentActiveArticleId = null;
};

window.toggleBookmark = function(id) {
    let bookmarks = safeStorageGet('giti_bookmarks', []);
    if (!Array.isArray(bookmarks)) bookmarks = [];
    if (bookmarks.includes(id)) {
        bookmarks = bookmarks.filter(b => b !== id);
        showGitiToast('📌 تم إزالة المقال من المحفوظات.', 'info');
    } else {
        bookmarks.push(id);
        showGitiToast('🔖 تم حفظ المقال في قائمتك بنجاح!', 'success');
    }
    safeStorageSet('giti_bookmarks', bookmarks);
    renderBookmarks();
};

function getBookmarksListHTML() {
    const bookmarks = safeStorageGet('giti_bookmarks', []);
    if (!Array.isArray(bookmarks) || bookmarks.length === 0) {
        return `<p style="color: #64748b;">لا توجد مقالات محفوظة حالياً.</p>`;
    }

    let items = '';
    bookmarks.forEach(id => {
        if (articlesDatabase[id]) {
            const jsSafeId = escapeJsAttr(id);
            items += `<li><a href="#" onclick="closeUserProfile(); openFullArticle('${jsSafeId}'); return false;" style="color: var(--gov-blue-dark); font-weight:700; text-decoration: none;">${escapeHtml(articlesDatabase[id].title)}</a></li>`;
        }
    });

    if (!items) {
        return `<p style="color: #64748b;">لا توجد مقالات محفوظة حالياً.</p>`;
    }
    return `<ul style="padding-right: 18px; display: flex; flex-direction: column; gap: 8px; margin: 0;">${items}</ul>`;
}

function renderBookmarks() {
    const listEl = document.getElementById('saved-bookmarks-list');
    if (!listEl) return;
    listEl.innerHTML = getBookmarksListHTML();
}

window.rateArticle = function(stars) {
    const feedback = document.getElementById('rating-feedback');
    if (currentActiveArticleId) {
        const savedRatings = safeStorageGet('giti_article_ratings', {});
        savedRatings[currentActiveArticleId] = stars;
        safeStorageSet('giti_article_ratings', savedRatings);
    }
    if (feedback) {
        feedback.innerHTML = `✅ شكراً لك! تم تسجيل تقييمك (${stars} نجوم) بنجاح.`;
        feedback.style.color = '#15803d';
    }
    showGitiToast(`⭐ تم تسجيل تقييمك (${stars} نجوم)`, 'success');
};

window.addCommentToFirebase = async function(e) {
    e.preventDefault();
    if (!window.db || !currentActiveArticleId) return;

    const user = window.auth?.currentUser;
    if (!user) {
        showGitiToast("⚠️ يجب تسجيل الدخول بحساب جوجل أولاً من أعلى الصفحة لإضافة تعليق!", 'warn');
        return;
    }

    const textInput = document.getElementById('comment-text');
    if (!textInput) return;
    const text = textInput.value.trim();
    if (!text) return;

    try {
        const addDocFn = window.firebaseModules?.addDoc || window.addDoc;
        const collectionFn = window.firebaseModules?.collection || window.collection;
        const serverTimestampFn = window.firebaseModules?.serverTimestamp || window.serverTimestamp;

        await addDocFn(collectionFn(window.db, "article_comments"), {
            articleId: currentActiveArticleId,
            uid: user.uid,
            author: user.displayName || "عضو المنصة",
            avatar: user.photoURL || "logo.png",
            text: text,
            timestamp: serverTimestampFn ? serverTimestampFn() : new Date()
        });

        textInput.value = '';
        showGitiToast('✅ تم نشر تعليقك بنجاح!', 'success');
    } catch (err) {
        showGitiToast('❌ حدث خطأ أثناء إرسال التعليق: ' + err.message, 'error');
    }
};

function loadFirebaseComments(articleId) {
    const commentsList = document.getElementById('comments-list');
    if (!commentsList) return;

    if (typeof unsubscribeArticleComments === 'function') {
        unsubscribeArticleComments();
        unsubscribeArticleComments = null;
    }

    if (!window.db) {
        commentsList.innerHTML = '<p>قاعدة البيانات غير متصلة حالياً.</p>';
        return;
    }

    try {
        const queryFn = window.firebaseModules?.query || window.query;
        const whereFn = window.firebaseModules?.where || window.where;
        const onSnapshotFn = window.firebaseModules?.onSnapshot || window.onSnapshot;
        const collectionFn = window.firebaseModules?.collection || window.collection;

        if (typeof queryFn !== 'function' || typeof whereFn !== 'function' || typeof onSnapshotFn !== 'function' || typeof collectionFn !== 'function') {
            commentsList.innerHTML = '<p style="color:#64748b;">التعليقات غير متاحة حالياً.</p>';
            return;
        }

        const q = queryFn(collectionFn(window.db, "article_comments"), whereFn("articleId", "==", articleId));
        
        unsubscribeArticleComments = onSnapshotFn(
            q,
            (snapshot) => {
                if (snapshot.empty) {
                    commentsList.innerHTML = '<p style="color: #64748b;">لا توجد تعليقات بعد. كن أول المعلقين!</p>';
                    return;
                }

                let html = '';
                snapshot.forEach(docSnap => {
                    const data = docSnap.data();
                    html += `
                        <div style="background: #f8fafc; padding: 10px; border-radius: 6px; margin-bottom: 8px; border: 1px solid #e2e8f0; display: flex; align-items: flex-start; gap: 10px;">
                            <img src="${escapeHtml(data.avatar || 'logo.png')}" alt="Avatar" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover;">
                            <div style="flex: 1;">
                                <strong style="color: var(--gov-blue-dark); font-size: 0.9rem;">${escapeHtml(data.author || 'زائر')}</strong>
                                <p style="margin-top: 2px; color: #1e293b; font-size: 0.88rem;">${escapeHtml(data.text || '')}</p>
                            </div>
                        </div>
                    `;
                });
                commentsList.innerHTML = html;
            },
            () => {
                commentsList.innerHTML = '<p style="color: #64748b;">تعذر تحميل التعليقات حالياً.</p>';
            }
        );
    } catch (e) {
        commentsList.innerHTML = '<p>تعسّر تحميل التعليقات.</p>';
    }
}

window.handleFormSubmit = async function(event) {
    event.preventDefault();
    const submitBtn = document.getElementById('submitBtn');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جاري إرسال الطلب سحابياً...';
    }

    const formData = {
        fullname: document.getElementById('fullname')?.value.trim() || '',
        email: document.getElementById('email')?.value.trim() || '',
        phone: document.getElementById('phone')?.value.trim() || '',
        serviceType: document.getElementById('governorate')?.value || '',
        message: document.getElementById('proposal')?.value.trim() || '',
        createdAt: (window.serverTimestamp ? window.serverTimestamp() : (window.firebaseModules?.serverTimestamp ? window.firebaseModules.serverTimestamp() : new Date())),
        date: new Date().toLocaleString('ar-EG')
    };

    try {
        const addDocFn = window.addDoc || window.firebaseModules?.addDoc;
        const collectionFn = window.collection || window.firebaseModules?.collection;

        if (window.db && addDocFn && collectionFn) {
            await addDocFn(collectionFn(window.db, "app_inquiries"), formData);
            if (document.getElementById('forumForm')) document.getElementById('forumForm').style.display = 'none';
            if (document.getElementById('successBox')) document.getElementById('successBox').style.display = 'block';
            showGitiToast('✅ تم حفظ طلبك في السحابة بنجاح!', 'success');
        } else {
            throw new Error("قاعدة بيانات فايربيس غير متصلة.");
        }
    } catch (error) {
        console.error("Firebase Sync Error:", error);
        showGitiToast("❌ فشل الحفظ في قاعدة البيانات: " + error.message, 'error');
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'إرسال الطلب إلى فريق GITI';
        }
    }
};

function injectProfileModalHTML() {
    if (!document.body || document.getElementById('user-profile-modal')) return;
    const modalHTML = `
        <div id="user-profile-modal" style="display: none; position: fixed; inset: 0; background: rgba(11, 34, 56, 0.85); z-index: 12000; overflow-y: auto; padding: 20px;">
            <div class="card" style="max-width: 600px; margin: 50px auto; position: relative; padding: 30px; border-top: 5px solid var(--gov-gold); text-align: center;">
                <button type="button" onclick="closeUserProfile()" style="position: absolute; top: 15px; left: 15px; background: var(--primary-red); color: #fff; border: none; padding: 6px 14px; border-radius: 6px; cursor: pointer; font-weight: bold;">✕ إغلاق</button>
                <img id="profile-avatar" src="logo.png" alt="صورة العضو" style="width: 90px; height: 90px; border-radius: 50%; object-fit: cover; border: 3px solid var(--gov-gold); margin-bottom: 15px;">
                <h3 id="profile-name" style="color: var(--gov-blue-dark); font-size: 1.4rem; font-weight: 900; margin-bottom: 5px;">اسم العضو</h3>
                <p id="profile-email" style="color: #64748b; font-size: 0.9rem; margin-bottom: 20px;">email@example.com</p>
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; text-align: right; margin-bottom: 20px;">
                    <h4 style="color: var(--gov-blue-dark); font-size: 1rem; font-weight: 800; margin-bottom: 10px;"><i class="fa-solid fa-bookmark" style="color: var(--gov-gold);"></i> مقالاتك المحفوظة:</h4>
                    <div id="profile-bookmarks-list" style="font-size: 0.88rem; color: #475569;">لا توجد مقالات محفوظة.</div>
                </div>
                <button type="button" onclick="logoutUser()" class="submit-btn" style="background: var(--primary-red); width: auto; padding: 10px 25px;">تسجيل الخروج</button>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

window.openUserProfile = function() {
    const user = window.auth?.currentUser;
    if (!user) {
        showGitiToast("⚠️ يرجى تسجيل الدخول أولاً لعرض الملف الشخصي.", 'warn');
        return;
    }
    const avatarEl = document.getElementById('profile-avatar');
    const nameEl = document.getElementById('profile-name');
    const emailEl = document.getElementById('profile-email');
    const profileBookmarksEl = document.getElementById('profile-bookmarks-list');
    const modalEl = document.getElementById('user-profile-modal');

    if (avatarEl) avatarEl.src = user.photoURL || 'logo.png';
    if (nameEl) nameEl.innerText = user.displayName || 'عضو المنصة';
    if (emailEl) emailEl.innerText = user.email || '';
    if (profileBookmarksEl) profileBookmarksEl.innerHTML = getBookmarksListHTML();
    if (modalEl) modalEl.style.display = 'block';
};

window.closeUserProfile = function() {
    const modalEl = document.getElementById('user-profile-modal');
    if (modalEl) modalEl.style.display = 'none';
};

window.scrollToTop = function() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.addEventListener('scroll', () => {
    const btn = document.getElementById('backToTop');
    if (btn) {
        if (document.body.scrollTop > 300 || document.documentElement.scrollTop > 300) {
            btn.style.display = "block";
        } else {
            btn.style.display = "none";
        }
    }
});

// ==========================================
// دوال صفحة الأمان وتطبيقات المنصة (tork.html)
// ==========================================
let globalInquiriesData = [];
let lastSubmissionTime = 0;

if (typeof window.checkPasswordStrength !== 'function') {
    window.checkPasswordStrength = function(pwd) {
        const resultEl = document.getElementById('pwd-result');
        if (!resultEl) return;
        
        if (!pwd) {
            resultEl.innerHTML = "أدخل كلمة مرور أعلاه لمعرفة تقييم أمانها...";
            resultEl.style.color = "#64748b";
            return;
        }
        
        let score = 0;
        if (pwd.length >= 8) score++;
        if (/[A-Z]/.test(pwd)) score++;
        if (/[0-9]/.test(pwd)) score++;
        if (/[^A-Za-z0-9]/.test(pwd)) score++;

        if (score <= 2) {
            resultEl.innerHTML = "🔴 ضعيفة: يفضل إضافة رموز وأرقام وحروف كبيرة لزيادة التشفير.";
            resultEl.style.color = "#dc2626";
        } else if (score === 3) {
            resultEl.innerHTML = "🟡 متوسطة: كلمة المرور مقبولة ولكن يمكن تحسينها.";
            resultEl.style.color = "#d97706";
        } else {
            resultEl.innerHTML = "🟢 قوية وممتازة: كلمة المرور مؤمنة ضد الاختراق والتشفير قوي جداً!";
            resultEl.style.color = "#15803d";
        }
    };
}

async function incrementAndFetchPageReads() {
    const pageReadsEl = document.getElementById('pageReadsCounter');
    if (!pageReadsEl) return;

    const docFn = window.firebaseModules?.doc || window.doc;
    const getDocFn = window.firebaseModules?.getDoc || window.getDoc;
    const setDocFn = window.firebaseModules?.setDoc || window.setDoc;
    const updateDocFn = window.firebaseModules?.updateDoc || window.updateDoc;
    const runTransactionFn = window.firebaseModules?.runTransaction || window.runTransaction;

    if (!window.db || typeof docFn !== 'function') {
        pageReadsEl.innerText = "4,120+";
        return;
    }

    try {
        const statsRef = docFn(window.db, 'site_metrics', 'apps_page_views');
        
        if (typeof runTransactionFn === 'function') {
            await runTransactionFn(window.db, async (transaction) => {
                const docSnap = await transaction.get(statsRef);
                let newViews = 4120;
                if (docSnap.exists()) {
                    newViews = (docSnap.data().views || 4120) + 1;
                    transaction.update(statsRef, { views: newViews });
                } else {
                    transaction.set(statsRef, { views: newViews });
                }
                pageReadsEl.innerText = newViews.toLocaleString('ar-EG');
            });
        } else if (typeof getDocFn === 'function') {
            const docSnap = await getDocFn(statsRef);
            let newViews = 4120;
            if (docSnap.exists()) {
                newViews = (docSnap.data().views || 4120) + 1;
                if (typeof updateDocFn === 'function') await updateDocFn(statsRef, { views: newViews });
            } else if (typeof setDocFn === 'function') {
                await setDocFn(statsRef, { views: newViews });
            }
            pageReadsEl.innerText = newViews.toLocaleString('ar-EG');
        } else {
            pageReadsEl.innerText = "4,120+";
        }
    } catch (e) {
        pageReadsEl.innerText = "4,120+";
    }
}

function sanitizeAndValidate(text) {
    if (!text || typeof text !== 'string') return { cleaned: '', hasBanned: false };
    const cleaned = text.trim().replace(/<[^>]*>?/gm, '');
    const bannedKeywords = ['عنف', 'قتل', 'إرهاب', 'سلاح', 'تفجير', 'كراهية', 'حرب', 'دمار', 'تحريض', 'شتم', 'سب', 'script', 'onerror', 'onload'];
    const lowerText = cleaned.toLowerCase();
    const hasBanned = bannedKeywords.some(word => lowerText.includes(word));
    return { cleaned, hasBanned };
}

window.submitInquiryToFirebase = async function(e) {
    e.preventDefault();
    if (!window.db) {
        showGitiToast('قاعدة البيانات غير متصلة حالياً.', 'warn');
        return;
    }

    const now = Date.now();
    if (now - lastSubmissionTime < 15000) {
        showAlert('⚠ يرجى الانتظار قليلاً قبل إرسال استفسار جديد لمنع الضغط على السحابة.', '#b45309', '#fef3c7');
        return;
    }

    const rawName = document.getElementById('inq-name')?.value || '';
    const rawText = document.getElementById('inq-text')?.value || '';

    const nameCheck = sanitizeAndValidate(rawName);
    const textCheck = sanitizeAndValidate(rawText);

    if (nameCheck.hasBanned || textCheck.hasBanned) {
        showAlert('🚫 عذراً، المدخلات تحتوي على عبارات غير مسموح بها وفقاً لمعايير الأمان.', '#b91c1c', '#fee2e2');
        return;
    }

    const submitBtn = document.getElementById('submit-btn');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerText = "جاري الحفظ الآمن بالسحابة...";
    }

    try {
        const addDocFn = window.firebaseModules?.addDoc || window.addDoc;
        const collectionFn = window.firebaseModules?.collection || window.collection;
        const serverTimestampFn = window.firebaseModules?.serverTimestamp || window.serverTimestamp;

        await addDocFn(collectionFn(window.db, 'app_inquiries'), {
            name: nameCheck.cleaned,
            text: textCheck.cleaned,
            timestamp: serverTimestampFn ? serverTimestampFn() : new Date()
        });

        const formEl = document.getElementById('inquiry-form');
        if (formEl) formEl.reset();
        const counterEl = document.getElementById('char-counter');
        if (counterEl) counterEl.innerText = '0';

        lastSubmissionTime = Date.now();
        fetchFirebaseInquiries();
        showAlert('✅ تم إرسال استفسارك التقني وحفظه بأمان تشفير تام في السحابة!', '#15803d', '#dcfce7');
    } catch (err) {
        showAlert('❌ حدث خطأ أثناء الاتصال بالسحابة. تأكد من اتصالك بالإنترنت.', '#b91c1c', '#fee2e2');
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerText = "إرسال الاستفسار سحابياً بأمان 📨";
        }
    }
};

function showAlert(msg, textColor, bgColor) {
    const alertBox = document.getElementById('form-alert');
    if (!alertBox) return;
    alertBox.innerText = msg;
    alertBox.style.color = textColor;
    alertBox.style.background = bgColor;
    alertBox.style.display = 'block';
    setTimeout(() => { alertBox.style.display = 'none'; }, 6000);
}

async function fetchFirebaseInquiries() {
    const listContainer = document.getElementById('firebase-inquiries-list');
    if (!listContainer) return;

    if (!window.db) {
        listContainer.innerHTML = '<p style="color: #64748b; text-align: center;">قاعدة البيانات غير متصلة.</p>';
        return;
    }

    try {
        const getDocsFn = window.firebaseModules?.getDocs || window.getDocs;
        const collectionFn = window.firebaseModules?.collection || window.collection;
        const queryFn = window.firebaseModules?.query || window.query;

        const q = queryFn(collectionFn(window.db, 'app_inquiries'));
        const snapshot = await getDocsFn(q);

        if (snapshot.empty) {
            listContainer.innerHTML = '<p style="color: #64748b; text-align: center;">لا توجد استفسارات حالياً. كن أول من يطرح استفساراً تقنياً!</p>';
            globalInquiriesData = [];
            return;
        }

        globalInquiriesData = [];
        snapshot.forEach(docSnap => {
            globalInquiriesData.push(docSnap.data());
        });
        renderInquiriesList(globalInquiriesData);
    } catch (e) {
        listContainer.innerHTML = `
          <div style="background: rgba(248, 250, 252, 0.9); border: 1px solid var(--border-color); border-right: 4px solid var(--gov-gold); padding: 15px; border-radius: 6px;">
            <h4 style="color: var(--gov-blue-dark); font-size: 1rem; font-weight: 800;">فريق الدعم الفني GITI</h4>
            <p style="font-size: 0.95rem; color: #64748b; margin: 0;">نظام الحماية السحابي وقواعد التشفير تعمل بكفاءة تامة لحماية البيانات.</p>
          </div>
        `;
    }
}

function renderInquiriesList(inquiries) {
    const listContainer = document.getElementById('firebase-inquiries-list');
    if (!listContainer) return;

    if (inquiries.length === 0) {
        listContainer.innerHTML = '<p style="color: #64748b; text-align: center;">لا توجد نتائج مطابقة للبحث.</p>';
        return;
    }

    let htmlContent = '';
    inquiries.forEach(data => {
        htmlContent += `
          <div style="background: rgba(248, 250, 252, 0.9); border: 1px solid var(--border-color); border-right: 4px solid var(--gov-gold); padding: 15px; border-radius: 6px; margin-bottom: 10px;">
            <h4 style="margin-bottom: 5px; color: var(--gov-blue-dark); font-size: 1rem; font-weight: 800;">${escapeHtml(data.name || data.fullname || 'زائر')}</h4>
            <p style="font-size: 0.95rem; color: #475569; margin: 0;">${escapeHtml(data.text || data.message || '')}</p>
          </div>
        `;
    });
    listContainer.innerHTML = htmlContent;
}

window.filterInquiries = function() {
    const searchInput = document.getElementById('inquiry-search');
    if (!searchInput) return;
    const queryStr = searchInput.value.toLowerCase();
    const filtered = globalInquiriesData.filter(i => 
        ((i.name || i.fullname) && (i.name || i.fullname).toLowerCase().includes(queryStr)) || 
        ((i.text || i.message) && (i.text || i.message).toLowerCase().includes(queryStr))
    );
    renderInquiriesList(filtered);
};

// ==========================================
// دوال صفحة اتصل بنا (contact.html)
// ==========================================
window.submitContactForm = async function(e) {
    e.preventDefault();
    
    const firestoreDb = window.db;
    if (!firestoreDb) {
        showContactAlert('⚠ قاعدة البيانات غير متصلة حالياً. حاول مرة أخرى.', '#b45309', '#fef3c7');
        return;
    }

    const name = document.getElementById('contact-name')?.value.trim() || '';
    const email = document.getElementById('contact-email')?.value.trim() || '';
    const subject = document.getElementById('contact-subject')?.value || '';
    const message = document.getElementById('contact-msg')?.value.trim() || '';

    const btn = document.getElementById('submit-contact-btn');
    if (btn) {
        btn.disabled = true;
        btn.innerText = "جاري إرسال الرسالة سحابياً...";
    }

    try {
        const addDocFn = window.firebaseModules?.addDoc || window.addDoc;
        const collectionFn = window.firebaseModules?.collection || window.collection;
        const serverTimestampFn = window.firebaseModules?.serverTimestamp || window.serverTimestamp;
        
        await addDocFn(collectionFn(firestoreDb, 'contact_messages'), {
            name: name,
            email: email,
            subject: subject,
            message: message,
            timestamp: serverTimestampFn ? serverTimestampFn() : new Date()
        });

        const formEl = document.getElementById('contact-form');
        if (formEl) formEl.reset();
        const charCountEl = document.getElementById('char-count');
        if (charCountEl) charCountEl.innerText = '0';
        
        showContactAlert('✅ شكراً لك! تم إرسال رسالتك بنجاح وحفظها في السحابة.', '#15803d', '#dcfce7');
    } catch (err) {
        console.error("Contact Error:", err);
        showContactAlert('❌ تعسّر الحفظ بالسحابة. تأكد من إعدادات قواعد أمان Firebase.', '#b91c1c', '#fee2e2');
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerText = "إرسال الرسالة إلى فريق الدعم 📨";
        }
    }
};

function showContactAlert(msg, textColor, bgColor) {
    const alertBox = document.getElementById('contact-alert');
    if (!alertBox) return;
    alertBox.innerText = msg;
    alertBox.style.color = textColor;
    alertBox.style.background = bgColor;
    alertBox.style.display = 'block';
    setTimeout(() => { alertBox.style.display = 'none'; }, 6000);
}

// --- تسجيل الـ Service Worker لدعم الـ PWA والعمل دون إنترنت ---
if ('serviceWorker' in navigator) {
    window.addEventListener('load', async () => {
        try {
            const reg = await navigator.serviceWorker.register('./sw.js?v=6.1');
            await reg.update();
            console.log('✅ تم تسجيل وتحديث ServiceWorker بنجاح: ', reg.scope);
        } catch (err) {
            console.log('❌ فشل تسجيل ServiceWorker: ', err);
        }
    });
}

// ==========================================
// نافذة عرض تفاصيل الشهادات المعتمدة من Google
// ==========================================
window.openCredentialModal = function(type) {
    const modal = document.getElementById('credential-modal');
    const body = document.getElementById('credential-modal-body');
    if (!modal || !body) return;

    if (type === 'ignite') {
        body.innerHTML = `
            <span class="badge badge-success" style="margin-bottom: 10px;">شهادة معتمدة من Google Play Academy</span>
            <h3 style="color: var(--gov-blue-dark); font-size: 1.3rem; font-weight: 900; margin-bottom: 10px;">Google Play Academy Ignite</h3>
            <p style="font-size: 0.9rem; color: #475569; line-height: 1.8; margin-bottom: 15px;">
                تُثبت هذه الوثيقة إتمام المطور <strong>كرم عجاج (كرم حمدي عبدالعظيم محمود عجاج)</strong> بنجاح لكافة متطلبات برنامج <strong>Google Play Academy Ignite</strong> المتخصص في معايير النشر، الأمان، وتطوير التطبيقات على متجر Google Play.
            </p>
            <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; font-size: 0.86rem; line-height: 1.9;">
                <div><strong>• حامل الشهادة:</strong> كرم عجاج (karam.apk)</div>
                <div><strong>• رقم الشهادة المرجعي (Certificate ID):</strong> <code>194308580</code></div>
                <div><strong>• تاريخ الإصدار:</strong> 15 سبتمبر 2026</div>
                <div><strong>• تاريخ الانتهاء:</strong> 15 سبتمبر 2027</div>
                <div><strong>• الاعتماد الرسمي:</strong> Urvi Palav — Head of Google Play Academy</div>
            </div>
        `;
    } else {
        body.innerHTML = `
            <span class="badge badge-paid" style="margin-bottom: 10px;">شهادة مهارات من Google</span>
            <h3 style="color: var(--gov-blue-dark); font-size: 1.3rem; font-weight: 900; margin-bottom: 10px;">شهادة في أساسيات التسويق الرقمي</h3>
            <p style="font-size: 0.9rem; color: #475569; line-height: 1.8; margin-bottom: 15px;">
                مُنحت للمطور <strong>كرم حمدي (كرم حمدي عبدالعظيم محمود عجاج)</strong> بعد إكمال جميع مقررات البرنامج واجتياز الاختبار النهائي بنجاح في مجال تحسين محركات البحث (SEO) والنمو الرقمي.
            </p>
            <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; font-size: 0.86rem; line-height: 1.9;">
                <div><strong>• حامل الشهادة:</strong> كرم حمدي</div>
                <div><strong>• رقم تعريف الشهادة (Credential ID):</strong> <code>BH3 UNS EE5</code></div>
                <div><strong>• تاريخ الإصدار:</strong> 22 ديسمبر 2020</div>
                <div><strong>• الجهات المانحة والمعتمدة:</strong> Google EMEA (Matt Brittin) & IAB Europe & The Open University</div>
            </div>
        `;
    }

    modal.style.display = 'block';
};

window.closeCredentialModal = function() {
    const modal = document.getElementById('credential-modal');
    if (modal) modal.style.display = 'none';
};

// ==========================================
// 🛡️ طبقة الحماية الفورية للأزرار وربط Firebase
// ==========================================
(function emergencyUiUnfreeze() {
    // 1. فك تعليق رسالة "جاري التحميل" بعد 3 ثوانٍ كحد أقصى وعرض المحتوى المحلي فوراً
    setTimeout(() => {
        const container = document.getElementById('articles-container');
        if (container && container.innerText.includes('جاري تحميل')) {
            if (typeof renderArticlesFeed === 'function') {
                renderArticlesFeed(container);
            }
        }
    }, 3000);

    // 2. ضمان استجابة زر القائمة الرئيسية وجميع الأزرار
    function bindUnfrozenButtons() {
        const menuBtns = document.querySelectorAll('[onclick*="toggleSidebar"], .menu-btn, .menu-toggle-btn, #menuToggle');
        menuBtns.forEach(btn => {
            btn.style.userSelect = 'none';
            btn.style.webkitUserSelect = 'none';
            btn.style.touchAction = 'manipulation';
            btn.style.cursor = 'pointer';
            btn.style.pointerEvents = 'auto';
        });

        const { drawer, overlay } = getSidebarElements();
        if (overlay && !drawer?.classList.contains('open')) {
            overlay.style.pointerEvents = 'none';
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindUnfrozenButtons);
    } else {
        bindUnfrozenButtons();
    }

    // 3. دالة احتياطية لتشغيل مساعد GITI الذكي
    if (typeof window.launchGITIBot !== 'function') {
        window.launchGITIBot = function() {
            toggleSidebar(false);
            if (typeof window.openGITIAssistant === 'function') {
                window.openGITIAssistant();
            } else {
                window.dispatchEvent(new CustomEvent('giti-open-assistant'));
            }
        };
    }

    // 4. دوال احتياطية لتسجيل الدخول والخروج أثناء تحميل وحدة Firebase
    if (typeof window.loginWithGoogle !== 'function') {
        window.loginWithGoogle = async function() {
            if (window.auth && window.firebaseModules?.signInWithPopup && window.firebaseModules?.GoogleAuthProvider) {
                const provider = new window.firebaseModules.GoogleAuthProvider();
                try {
                    await window.firebaseModules.signInWithPopup(window.auth, provider);
                    showGitiToast('✅ تم تسجيل الدخول بنجاح!', 'success');
                } catch (err) {
                    if (window.firebaseModules?.signInWithRedirect) {
                        await window.firebaseModules.signInWithRedirect(window.auth, provider);
                    } else {
                        showGitiToast('⚠️ تعذر إتمام الدخول: ' + err.message, 'warn');
                    }
                }
            } else {
                showGitiToast('⏳ جاري تهيئة الاتصال بالسحابة، حاول بعد ثانيتين...', 'info');
            }
        };
    }
    if (typeof window.signInWithGoogle !== 'function') {
        window.signInWithGoogle = () => window.loginWithGoogle();
    }

    if (typeof window.logoutUser !== 'function') {
        window.logoutUser = async function() {
            if (window.auth && typeof window.auth.signOut === 'function') {
                await window.auth.signOut();
                if (typeof closeUserProfile === 'function') closeUserProfile();
                showGitiToast('👋 تم تسجيل الخروج.', 'info');
            }
        };
    }
})();
