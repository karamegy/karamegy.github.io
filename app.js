// GITI Tech Engine - Unified Firestore Integration, Persistent Auth Sync, Dynamic CMS Engine, Offline-First Cache, Self-Evolving Smart Guide & Canvas Generator (v6.5)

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

function safeStorageRemove(key) {
    try {
        localStorage.removeItem(key);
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

// =========================================================================
// 🔐 نظام استمرار جلسة الدخول ومزامنة السحابة عند تحديث المتصفح (Persistent Auth)
// =========================================================================
let lastSyncedUid = null;
let isAuthObserverAttached = false;

function getActiveOrCachedUser() {
    if (window.auth?.currentUser) return window.auth.currentUser;
    const cached = safeStorageGet('giti_cached_auth_user', null);
    if (cached && cached.uid) return cached;
    return null;
}

async function syncUserCloudProfileAndBookmarks(user) {
    if (!user || !user.uid || !window.db) return;

    const docFn = window.firebaseModules?.doc || window.doc;
    const getDocFn = window.firebaseModules?.getDoc || window.getDoc;
    const setDocFn = window.firebaseModules?.setDoc || window.setDoc;
    const serverTimestampFn = window.firebaseModules?.serverTimestamp || window.serverTimestamp;

    if (typeof docFn !== 'function' || typeof setDocFn !== 'function') return;

    try {
        const userRef = docFn(window.db, 'users', user.uid);
        const localBookmarks = safeStorageGet('giti_bookmarks', []);
        let mergedBookmarks = Array.isArray(localBookmarks) ? [...localBookmarks] : [];

        if (typeof getDocFn === 'function') {
            const snap = await getDocFn(userRef);
            if (snap.exists()) {
                const cloudData = snap.data();
                if (Array.isArray(cloudData.bookmarks)) {
                    mergedBookmarks = Array.from(new Set([...mergedBookmarks, ...cloudData.bookmarks]));
                    safeStorageSet('giti_bookmarks', mergedBookmarks);
                    renderBookmarks();
                }
            }
        }

        await setDocFn(userRef, {
            uid: user.uid,
            displayName: user.displayName || '',
            email: user.email || '',
            photoURL: user.photoURL || '',
            bookmarks: mergedBookmarks,
            lastSyncAt: serverTimestampFn ? serverTimestampFn() : new Date().toISOString()
        }, { merge: true });
    } catch (err) {
        console.warn("User Cloud Sync Info:", err);
    }
}

async function applyVerifiedUserSession(user, forceCloudReload = false) {
    if (user && user.uid) {
        const serializedUser = {
            uid: user.uid,
            displayName: user.displayName || '',
            email: user.email || '',
            photoURL: user.photoURL || ''
        };
        safeStorageSet('giti_cached_auth_user', serializedUser);

        if (typeof window.updateAuthUI === 'function') {
            window.updateAuthUI(user);
        }

        syncCardWithUser(user);

        if (forceCloudReload || lastSyncedUid !== user.uid) {
            lastSyncedUid = user.uid;
            articlesRetryCount = 0;
            cmsRetryCount = 0;
            initDynamicArticles();
            initDynamicCmsEngine();
            await syncUserCloudProfileAndBookmarks(user);
            if (typeof window.syncGITIBrain === 'function') {
                window.syncGITIBrain();
            }
        }
    } else {
        lastSyncedUid = null;
        safeStorageRemove('giti_cached_auth_user');
        if (typeof window.updateAuthUI === 'function') {
            window.updateAuthUI(null);
        }
    }
}

async function restoreAuthSessionOnReload() {
    // 1. استعادة فورية للشريط العلوي من الكاش أثناء انتظار استيقاظ IndexedDB بعد التحديث
    const cachedUser = safeStorageGet('giti_cached_auth_user', null);
    if (cachedUser && cachedUser.uid && typeof window.updateAuthUI === 'function') {
        window.updateAuthUI(cachedUser);
        syncCardWithUser(cachedUser);
    }

    // 2. انتظار جاهزية Firebase Auth وتأكيد الجلسة الحية بعد إعادة تحميل الصفحة
    if (window.auth) {
        if (!isAuthObserverAttached && typeof window.auth.onAuthStateChanged === 'function') {
            isAuthObserverAttached = true;
            window.auth.onAuthStateChanged((liveUser) => {
                applyVerifiedUserSession(liveUser, false);
            });
        }

        if (typeof window.auth.authStateReady === 'function') {
            try {
                await window.auth.authStateReady();
            } catch (e) {}
        }

        if (window.auth.currentUser) {
            await applyVerifiedUserSession(window.auth.currentUser, true);
        } else if (!cachedUser) {
            if (typeof window.updateAuthUI === 'function') {
                window.updateAuthUI(null);
            }
        }
    }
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
    }

    // استعادة الجلسة ومزامنة الحساب فور تحميل الصفحة أو تحديثها
    restoreAuthSessionOnReload();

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

    if (typeof window.syncGITIBrain === 'function') {
        window.syncGITIBrain();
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
    restoreAuthSessionOnReload();
    initDynamicArticles();
    initDynamicCmsEngine();
    if (document.getElementById('pageReadsCounter')) {
        incrementAndFetchPageReads();
        fetchFirebaseInquiries();
    }
});

// مزامنة الحساب وبطاقة العضوية والمحفوظات عند تسجيل الدخول أو الخروج
window.addEventListener('giti-auth-changed', (e) => {
    const user = e?.detail || window.auth?.currentUser || null;
    applyVerifiedUserSession(user, true);
});

// إعادة التحقق من الجلسة عند العودة للتبويب أو استعادة الصفحة من ذاكرة المتصفح (bfcache)
window.addEventListener('pageshow', () => {
    restoreAuthSessionOnReload();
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

    // 1. حقن روابط الصفحات الجديدة في القائمة الجانبية وقائمة سطح المكتب
    const sidebarLinks = document.querySelector('.sidebar-links');
    const desktopNav = document.querySelector('.desktop-nav');
    const sidebarPages = visiblePages.filter(p => p.targetLocation === 'sidebar_and_home' || p.targetLocation === 'sidebar_only');

    if (sidebarLinks) {
        sidebarLinks.querySelectorAll('.giti-cms-sidebar-link').forEach(el => el.remove());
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

    if (desktopNav) {
        desktopNav.querySelectorAll('.giti-cms-desktop-link').forEach(el => el.remove());
        const desktopAboutAnchor = desktopNav.querySelector('a[href="about.html"]');

        sidebarPages.forEach(page => {
            const link = document.createElement('a');
            link.className = 'giti-cms-desktop-link';
            link.href = `?cms_page=${encodeURIComponent(page.slug || page.id)}`;
            const safeIcon = /^fa-[a-z0-9-]+$/i.test(page.icon || '') ? page.icon : 'fa-layer-group';
            link.innerHTML = `<i class="fa-solid ${escapeHtml(safeIcon)}" style="color: var(--gov-gold);"></i> ${escapeHtml(page.title)}`;
            link.addEventListener('click', (e) => {
                e.preventDefault();
                openCmsDynamicPage(page.id);
            });

            if (desktopAboutAnchor) {
                desktopNav.insertBefore(link, desktopAboutAnchor);
            } else {
                desktopNav.appendChild(link);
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

    // 4. تحديث عقل البوت الذكي تلقائياً بكل ما تم إضافته من صفحات وأقسام وعناصر
    if (typeof window.syncGITIBrain === 'function') {
        window.syncGITIBrain();
    }

    // 5. فتح الصفحة الديناميكية تلقائياً إذا كان الرابط يحتوي على ?cms_page=slug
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

    if (typeof window.syncGITIBrain === 'function') {
        window.syncGITIBrain();
    }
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

    const activeUser = window.auth?.currentUser;
    if (activeUser) {
        syncUserCloudProfileAndBookmarks(activeUser);
    }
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
    const user = getActiveOrCachedUser();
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

// --- تسجيل الـ Service Worker لدعم الـ PWA وتحديث الكاش فوراً ---
if ('serviceWorker' in navigator) {
    window.addEventListener('load', async () => {
        try {
            const reg = await navigator.serviceWorker.register('./sw.js?v=6.5');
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

// =========================================================================
// 🤖 عقل منظومة GITI الذكي المترابط وزر المساعد الدائري الحر (v6.5)
// =========================================================================
(function initGitiSmartVisitorGuide() {
    const GITI_ECOSYSTEM_APPS = [
        {
            key: 'giti_erp',
            name: 'GITI - الفواتير وحسابات ERP',
            badge: 'الأكثر تحميلاً • Google Play',
            desc: 'نظام متكامل للمتاجر والشركات لإدارة فواتير المبيعات والمشتريات والمخازن وحسابات العملاء والموردين بدون إنترنت، مع طباعة A5 و PDF ومزامنة سحابية عبر Firebase UID.',
            url: 'https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2',
            btnText: 'تحميل من Google Play',
            accent: '#01875f',
            keywords: 'فاتورة فواتير erp مخازن محل مبيعات مشتريات حسابات عملاء موردين خزينة pdf a5'
        },
        {
            key: 'eidco',
            name: 'EIDCO Business OS & Logistics',
            badge: 'إدارة المؤسسات والخزينة',
            desc: 'نظام تشغيل سحابي لإدارة العمليات المؤسسية، الخزينة والموارد المالية، وحركة المخازن الفورية بصلاحيات وصول دقيقة.',
            url: 'https://karamegy.github.io/Nal/',
            btnText: 'فتح منصة EIDCO',
            accent: '#d4af37',
            keywords: 'شركة شركات مؤسسة مؤسسات خزينة ايدكو eidco nal ادارة اعمال'
        },
        {
            key: 'apex',
            name: 'Apex Shield AI الأمني',
            badge: 'الأمن والخصوصية والتشفير',
            desc: 'حماية الاتصال والبيانات وتشفير الشبكات وفحص الخصوصية بتقنيات WireGuard و DNS المشفر.',
            url: 'https://karamegy.github.io/Vpn/',
            btnText: 'استكشاف Apex Shield',
            accent: '#4f46e5',
            keywords: 'حماية امان تشفير vpn apex shield wireguard dns خصوصية شبكات'
        },
        {
            key: 'na2la',
            name: 'تطبيق نقلة (Na2la)',
            badge: 'النقل والشحن اللوجستي',
            desc: 'منصة إدارة أساطيل النقل والشحن، متابعة الرحلات، ومجتمع السائقين وعمليات التشغيل اللوجستي.',
            url: 'https://karamegy.github.io/Na2la/',
            btnText: 'تصفح منصة نقلة',
            accent: '#d97706',
            keywords: 'نقل شحن سيارة سيارات نقلة na2la لوجستيات رحلات سائقين اسطول'
        },
        {
            key: 'omda',
            name: 'منصة العمدة للأعلاف والحبوب',
            badge: 'التجارة الزراعية والأعلاف',
            desc: 'منظومة متخصصة لإدارة تجارة وتوريدات الأعلاف، الذرة الصفراء، التبن، والردة وطلبات التجار والمزارع.',
            url: 'https://karamegy.github.io/el-omda-app/',
            btnText: 'دخول منصة العمدة',
            accent: '#4d7c0f',
            keywords: 'علف اعلاف العمدة حبوب ذرة تبن ردة مزارع توريدات'
        },
        {
            key: 'pr3',
            name: 'PR3 Studio Pro للطباعة الحرارية',
            badge: 'طباعة بلوتوث بالعربية',
            desc: 'تطبيق مخصص للطباعة الحرارية الفورية باللغة العربية عبر البلوتوث على طابعات Intermec PR3 و PR2.',
            url: 'https://karamegy.github.io/Pr3/',
            btnText: 'فتح أداة الطباعة PR3',
            accent: '#0284c7',
            keywords: 'طابعة طباعة حرارية بلوتوث pr3 intermec ايصالات فواتير'
        },
        {
            key: 'games',
            name: 'مكتبة ألعاب السيما والفضاء',
            badge: 'ترفيه وألعاب خفيفة',
            desc: 'مجموعة ألعاب آركيد تفاعلية خفيفة وسريعة تعمل مباشرة على المتصفح والهواتف دون تحميل.',
            url: 'https://karamegy.github.io/giti/',
            btnText: 'العب الآن',
            accent: '#db2777',
            keywords: 'لعبة العاب ترفيه سيما فضاء اركيد'
        }
    ];

    const GITI_SMART_BRAIN = {
        nodes: [],
        lastSyncTime: 0,
        learnedQueries: safeStorageGet('giti_bot_learned_terms', {}),

        normalize(text) {
            return String(text || '')
                .toLowerCase()
                .replace(/[\u064B-\u065F\u0670]/g, '')
                .replace(/[أإآٱ]/g, 'ا')
                .replace(/ة/g, 'ه')
                .replace(/ى/g, 'ي')
                .replace(/[^\p{L}\p{N}\s_-]/gu, ' ')
                .replace(/\s+/g, ' ')
                .trim();
        },

        rebuild() {
            const nextNodes = [];
            const seenKeys = new Set();

            const pushNode = (node) => {
                if (!node || !node.title || seenKeys.has(node.id)) return;
                seenKeys.add(node.id);
                node.searchBlob = this.normalize(
                    `${node.title} ${node.badge || ''} ${node.desc || ''} ${node.keywords || ''}`
                );
                nextNodes.push(node);
            };

            GITI_ECOSYSTEM_APPS.forEach(app => {
                pushNode({
                    id: `app_${app.key}`,
                    kind: 'app',
                    title: app.name,
                    badge: app.badge,
                    desc: app.desc,
                    keywords: app.keywords,
                    accent: app.accent,
                    actionType: 'external',
                    url: app.url,
                    btnText: app.btnText
                });
            });

            const activeCmsPages = (Array.isArray(cmsPagesDatabase) ? cmsPagesDatabase : [])
                .filter(p => p && p.visible !== false)
                .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

            activeCmsPages.forEach(page => {
                const childEls = (Array.isArray(cmsElementsDatabase) ? cmsElementsDatabase : [])
                    .filter(el => el && el.visible !== false && el.pageId === page.id);
                const childSummary = childEls.map(c => `${c.title || ''} ${c.content || ''}`).join(' ');

                pushNode({
                    id: `cms_page_${page.id}`,
                    kind: 'cms_page',
                    isDynamicNew: true,
                    pageId: page.id,
                    slug: page.slug || page.id,
                    title: page.title,
                    badge: page.badge || 'قسم مضاف حديثاً ✨',
                    desc: page.description || (childEls[0]?.content ? childEls[0].content.substring(0, 150) : 'قسم تفاعلي مضاف ضمن منظومة GITI.'),
                    keywords: `${page.title} ${page.slug || ''} ${page.badge || ''} ${childSummary} قسم صفحة جديد`,
                    accent: '#d4af37',
                    actionType: 'cms_page',
                    btnText: 'فتح القسم / الصفحة'
                });
            });

            const activeCmsElements = (Array.isArray(cmsElementsDatabase) ? cmsElementsDatabase : [])
                .filter(el => el && el.visible !== false);

            activeCmsElements.forEach(el => {
                if (!el.title) return;
                const parentPage = activeCmsPages.find(p => p.id === el.pageId);
                pushNode({
                    id: `cms_el_${el.id}`,
                    kind: 'cms_element',
                    isDynamicNew: true,
                    pageId: el.pageId,
                    title: el.title,
                    badge: parentPage ? `داخل: ${parentPage.title}` : 'محتوى مميز بالمنظومة',
                    desc: (el.content || '').substring(0, 170),
                    keywords: `${el.title} ${el.content || ''} ${el.buttonText || ''}`,
                    accent: /^#[0-9a-fA-F]{3,8}$/.test(el.accentColor || '') ? el.accentColor : '#0b2238',
                    actionType: el.buttonUrl && el.buttonUrl !== '#' ? 'external' : (parentPage ? 'cms_page' : 'scroll_home'),
                    url: sanitizeCmsUrl(el.buttonUrl || '#'),
                    btnText: el.buttonText || (parentPage ? 'عرض القسم' : 'استكشاف المحتوى')
                });
            });

            if (articlesDatabase && typeof articlesDatabase === 'object') {
                Object.keys(articlesDatabase).forEach(artId => {
                    const art = articlesDatabase[artId];
                    if (!art || !art.title) return;
                    pushNode({
                        id: `article_${artId}`,
                        kind: 'article',
                        articleId: artId,
                        title: art.title,
                        badge: `مقال تقني • ${art.category || 'عام'}`,
                        desc: (art.content || '').substring(0, 160) + ((art.content || '').length > 160 ? '...' : ''),
                        keywords: `${art.title} ${art.category || ''} ${art.content || ''} مقال مقالات شرح`,
                        accent: '#1e3a8a',
                        actionType: 'article',
                        btnText: 'قراءة المقال كاملاً'
                    });
                });
            }

            pushNode({
                id: 'tool_member_card',
                kind: 'tool',
                title: 'مولد بطاقة العضوية الرقمية (GITI Card)',
                badge: 'أداة مجانية فورية',
                desc: 'أنشئ بطاقة عضوية وشريك معتمد في شبكة GITI باسمك وصورتك الشخصية وحملها بصيغة PNG عالية الدقة.',
                keywords: 'بطاقة عضوية شريك صورة تحميل png كارت عضو',
                accent: '#d4af37',
                actionType: 'scroll',
                url: '#invitationCanvas',
                btnText: 'الانتقال لمولد البطاقة'
            });

            pushNode({
                id: 'tool_erp_calc',
                kind: 'tool',
                title: 'حاسبة توفير الوقت والمال لنظام GITI ERP',
                badge: 'أداة حساب التوفير',
                desc: 'احسب عدد الساعات والمبالغ التي توفرها شهرياً عند استخدام تطبيق GITI ERP لإدارة فواتيرك ومخازنك.',
                keywords: 'حاسبة توفير فلوس وقت ساعات معاملات erp',
                accent: '#01875f',
                actionType: 'scroll',
                url: '#calc-input',
                btnText: 'الانتقال للحاسبة'
            });

            pushNode({
                id: 'tool_contact_support',
                kind: 'tool',
                title: 'التواصل المباشر وطلب أنظمة مخصصة',
                badge: 'الدعم الفني والمبيعات',
                desc: 'تواصل مع فريق GITI لطلب نسخة مخصصة لشركتك أو الاستفسار عن الربط السحابي وطباعة الفواتير.',
                keywords: 'تواصل دعم واتساب ايميل استفسار طلب نسخة مخصصة رقم هاتف',
                accent: '#0b2238',
                actionType: 'page_link',
                url: 'contact.html',
                btnText: 'فتح صفحة اتصل بنا'
            });

            if (typeof document !== 'undefined') {
                document.querySelectorAll('section[id], [data-cms-section]').forEach(sec => {
                    const secId = sec.id;
                    if (!secId || secId === 'giti-ai-window') return;
                    const heading = sec.querySelector('h1, h2, h3');
                    const titleText = heading ? heading.textContent.replace(/\s+/g, ' ').trim() : '';
                    if (!titleText || titleText.length < 3) return;
                    const para = sec.querySelector('p');
                    const descText = para ? para.textContent.replace(/\s+/g, ' ').trim().substring(0, 155) : 'قسم مباشر في الصفحة الحالية.';

                    pushNode({
                        id: `dom_sec_${secId}`,
                        kind: 'dom_section',
                        sectionId: secId,
                        title: titleText,
                        badge: 'قسم مباشر بالصفحة',
                        desc: descText,
                        keywords: `${titleText} ${descText} قسم`,
                        accent: '#0b2238',
                        actionType: 'scroll',
                        url: `#${secId}`,
                        btnText: 'الانتقال للقسم'
                    });
                });

                document.querySelectorAll('details.faq-item').forEach((faq, idx) => {
                    const qEl = faq.querySelector('summary');
                    const aEl = faq.querySelector('.faq-answer');
                    if (!qEl || !aEl) return;
                    const qText = qEl.textContent.trim();
                    const aText = aEl.textContent.replace(/\s+/g, ' ').trim();
                    pushNode({
                        id: `dom_faq_${idx}`,
                        kind: 'faq',
                        title: qText,
                        badge: 'سؤال وجواب شائع',
                        desc: aText.substring(0, 185) + (aText.length > 185 ? '...' : ''),
                        keywords: `${qText} ${aText}`,
                        accent: '#01875f',
                        actionType: 'scroll',
                        url: '#developer-profile',
                        btnText: 'عرض التفاصيل'
                    });
                });
            }

            this.nodes = nextNodes;
            this.lastSyncTime = Date.now();
            this.updateBotUIState();
        },

        search(rawQuery, recordLearning = true) {
            if (this.nodes.length === 0) this.rebuild();
            const normQ = this.normalize(rawQuery);
            if (!normQ) return [];

            const tokens = normQ.split(' ').filter(t => t.length >= 2);
            const learnedTargetId = this.learnedQueries[normQ];
            const scored = [];

            this.nodes.forEach(node => {
                let score = 0;
                const normTitle = this.normalize(node.title);

                if (learnedTargetId && node.id === learnedTargetId) score += 14;
                if (normTitle.includes(normQ)) score += 18;
                if (node.searchBlob.includes(normQ)) score += 10;

                tokens.forEach(tok => {
                    if (normTitle.includes(tok)) score += 6;
                    else if (node.searchBlob.includes(tok)) score += 2.5;
                });

                if (node.isDynamicNew && score > 0) score += 2;

                if (score > 0) {
                    scored.push({ node, score });
                }
            });

            scored.sort((a, b) => b.score - a.score);

            if (recordLearning && scored.length > 0 && normQ.length >= 3) {
                this.learnedQueries[normQ] = scored[0].node.id;
                const keys = Object.keys(this.learnedQueries);
                if (keys.length > 60) delete this.learnedQueries[keys[0]];
                safeStorageSet('giti_bot_learned_terms', this.learnedQueries);
            }

            return scored.slice(0, 5).map(s => s.node);
        },

        getDynamicSections() {
            if (this.nodes.length === 0) this.rebuild();
            return this.nodes.filter(n => n.kind === 'cms_page' || n.kind === 'cms_element' || n.kind === 'dom_section');
        },

        updateBotUIState() {
            const statusEl = document.getElementById('giti-brain-status-text');
            if (statusEl) {
                const dynamicCount = this.nodes.filter(n => n.isDynamicNew).length;
                const baseMsg = `عقل مترابط (${this.nodes.length} وحدة معرفة)`;
                statusEl.textContent = dynamicCount > 0 ? `${baseMsg} • +${dynamicCount} إضافات حية` : baseMsg;
            }

            const chipsContainer = document.getElementById('giti-guide-chips');
            if (chipsContainer) {
                const dynamicPages = this.nodes.filter(n => n.kind === 'cms_page').slice(0, 4);
                let chipsHtml = `
                    <button type="button" class="giti-chip-btn" onclick="askGITIGuide('عرض جميع التطبيقات السبعة')">📱 التطبيقات الـ 7</button>
                `;
                if (dynamicPages.length > 0) {
                    chipsHtml += `<button type="button" class="giti-chip-btn" style="border-color:#d4af37; background:#fffbeb;" onclick="askGITIGuide('الأقسام الجديدة والمضافة')">✨ الأقسام المضافة (${dynamicPages.length})</button>`;
                    dynamicPages.forEach(dp => {
                        const safeAttrTitle = escapeJsAttr(dp.title);
                        chipsHtml += `<button type="button" class="giti-chip-btn" onclick="askGITIGuide('${safeAttrTitle}')">📌 ${escapeHtml(dp.title)}</button>`;
                    });
                }
                chipsHtml += `
                    <button type="button" class="giti-chip-btn" onclick="askGITIGuide('تطبيق الفواتير والمخازن ERP')">🧾 فواتير ERP</button>
                    <button type="button" class="giti-chip-btn" onclick="askGITIGuide('نظام EIDCO للشركات')">🏢 EIDCO</button>
                    <button type="button" class="giti-chip-btn" onclick="askGITIGuide('تطبيق نقلة والأعلاف')">🚚 نقلة والعمدة</button>
                    <button type="button" class="giti-chip-btn" onclick="askGITIGuide('الأمان وطابعة PR3')">🛡️ الأمان و PR3</button>
                    <button type="button" class="giti-chip-btn" onclick="askGITIGuide('بطاقة العضوية والحاسبة')">🪪 بطاقة العضوية</button>
                    <button type="button" class="giti-chip-btn" onclick="askGITIGuide('المطور وأقسام الموقع')">👨‍💻 المطور والأقسام</button>
                `;
                chipsContainer.innerHTML = chipsHtml;
            }
        }
    };

    window.GITI_SMART_BRAIN = GITI_SMART_BRAIN;
    window.syncGITIBrain = () => GITI_SMART_BRAIN.rebuild();

    function isBotDisabledOnPage() {
        const bodyAttr = document.body ? document.body.getAttribute('data-no-bot') : null;
        const htmlAttr = document.documentElement ? document.documentElement.getAttribute('data-no-bot') : null;
        if (bodyAttr !== null && bodyAttr !== 'false') return true;
        if (htmlAttr !== null && htmlAttr !== 'false') return true;
        return false;
    }

    function injectGuideStyles() {
        if (document.getElementById('giti-guide-styles')) return;
        const style = document.createElement('style');
        style.id = 'giti-guide-styles';
        style.textContent = `
            @keyframes gitiBotPulse {
                0% { box-shadow: 0 10px 26px rgba(11, 34, 56, 0.42), 0 0 0 0 rgba(212, 175, 55, 0.45); }
                70% { box-shadow: 0 12px 30px rgba(11, 34, 56, 0.5), 0 0 0 10px rgba(212, 175, 55, 0); }
                100% { box-shadow: 0 10px 26px rgba(11, 34, 56, 0.42), 0 0 0 0 rgba(212, 175, 55, 0); }
            }
            #giti-ai-launcher {
                position: fixed;
                bottom: 22px;
                left: 18px;
                width: 56px;
                height: 56px;
                border-radius: 50%;
                padding: 0;
                z-index: 11500;
                background: radial-gradient(circle at 30% 25%, #1d4e80 0%, #0b2238 70%, #071626 100%);
                color: #ffffff;
                border: 2.5px solid #d4af37;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: grab;
                box-shadow: 0 10px 26px rgba(11, 34, 56, 0.42);
                animation: gitiBotPulse 3.2s infinite;
                transition: transform 0.18s ease, border-color 0.2s ease;
                touch-action: none;
                user-select: none;
                -webkit-user-select: none;
                -webkit-tap-highlight-color: transparent;
            }
            #giti-ai-launcher:hover {
                transform: scale(1.07);
                border-color: #fde047;
            }
            #giti-ai-launcher.giti-dragging {
                cursor: grabbing;
                transform: scale(1.12);
                animation: none;
                box-shadow: 0 16px 36px rgba(11, 34, 56, 0.58), 0 0 0 4px rgba(212, 175, 55, 0.35);
            }
            #giti-ai-launcher .giti-bot-dot {
                position: absolute;
                top: 2px;
                right: 2px;
                width: 12px;
                height: 12px;
                border-radius: 50%;
                background: #10b981;
                border: 2px solid #0b2238;
                box-shadow: 0 0 6px rgba(16, 185, 129, 0.8);
                pointer-events: none;
            }
            #giti-ai-launcher svg {
                width: 28px;
                height: 28px;
                pointer-events: none;
            }
            #giti-ai-window {
                position: fixed;
                bottom: 88px;
                left: 18px;
                width: 380px;
                max-width: calc(100vw - 24px);
                height: 520px;
                max-height: calc(100vh - 105px);
                background: #ffffff;
                border: 1px solid #cbd5e1;
                border-top: 4px solid #d4af37;
                border-radius: 18px;
                box-shadow: 0 22px 55px rgba(11, 34, 56, 0.35);
                z-index: 11550;
                display: none;
                flex-direction: column;
                overflow: hidden;
                font-family: 'Cairo', sans-serif;
                direction: rtl;
                text-align: right;
            }
            .giti-guide-header {
                background: linear-gradient(135deg, #0b2238, #133150);
                color: #ffffff;
                padding: 12px 15px;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                border-bottom: 1px solid rgba(212, 175, 55, 0.35);
            }
            .giti-guide-messages {
                flex: 1;
                overflow-y: auto;
                padding: 14px;
                background: #f8fafc;
                display: flex;
                flex-direction: column;
                gap: 10px;
            }
            .giti-msg-bot {
                background: #ffffff;
                color: #1e293b;
                border: 1px solid #e2e8f0;
                border-right: 3px solid #d4af37;
                border-radius: 14px 2px 14px 14px;
                padding: 11px 13px;
                font-size: 0.85rem;
                line-height: 1.75;
                box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
            }
            .giti-msg-user {
                align-self: flex-start;
                background: #0b2238;
                color: #ffffff;
                border-radius: 2px 14px 14px 14px;
                padding: 9px 13px;
                font-size: 0.84rem;
                line-height: 1.6;
                max-width: 85%;
            }
            .giti-app-mini-card {
                background: #f8fafc;
                border: 1px solid #e2e8f0;
                border-radius: 9px;
                padding: 9px 11px;
                margin-top: 7px;
            }
            .giti-app-mini-link {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                margin-top: 6px;
                padding: 5px 11px;
                border-radius: 6px;
                color: #ffffff;
                font-size: 0.76rem;
                font-weight: 800;
                text-decoration: none;
                border: none;
                cursor: pointer;
                font-family: inherit;
            }
            .giti-autocomplete-box {
                display: none;
                flex-direction: column;
                gap: 4px;
                padding: 6px 10px;
                background: #fffbeb;
                border-top: 1px solid #fde68a;
                max-height: 120px;
                overflow-y: auto;
            }
            .giti-autocomplete-item {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 6px;
                background: #ffffff;
                border: 1px solid #e2e8f0;
                border-radius: 6px;
                padding: 5px 9px;
                font-size: 0.77rem;
                font-weight: 700;
                color: #0b2238;
                cursor: pointer;
                text-align: right;
                font-family: inherit;
            }
            .giti-autocomplete-item:hover {
                background: #0b2238;
                color: #d4af37;
            }
            .giti-guide-chips {
                display: flex;
                gap: 6px;
                overflow-x: auto;
                padding: 8px 10px;
                background: #ffffff;
                border-top: 1px solid #e2e8f0;
                scrollbar-width: thin;
            }
            .giti-chip-btn {
                white-space: nowrap;
                background: #f1f5f9;
                color: #0b2238;
                border: 1px solid #cbd5e1;
                border-radius: 50px;
                padding: 5px 11px;
                font-family: inherit;
                font-size: 0.76rem;
                font-weight: 700;
                cursor: pointer;
                flex-shrink: 0;
                transition: 0.15s;
            }
            .giti-chip-btn:hover {
                background: #0b2238;
                color: #d4af37;
                border-color: #0b2238;
            }
            .giti-guide-input-bar {
                display: flex;
                gap: 6px;
                padding: 9px 10px;
                background: #ffffff;
                border-top: 1px solid #e2e8f0;
            }
            .giti-guide-input-bar input {
                flex: 1;
                border: 1px solid #cbd5e1;
                border-radius: 8px;
                padding: 8px 11px;
                font-family: inherit;
                font-size: 0.83rem;
                outline: none;
                color: #0f172a;
            }
            .giti-guide-input-bar input:focus {
                border-color: #0b2238;
            }
            .giti-guide-input-bar button {
                background: #0b2238;
                color: #d4af37;
                border: none;
                border-radius: 8px;
                padding: 0 14px;
                font-family: inherit;
                font-weight: 800;
                font-size: 0.82rem;
                cursor: pointer;
            }
            @media (max-width: 480px) {
                #giti-ai-launcher {
                    width: 52px;
                    height: 52px;
                }
                #giti-ai-launcher svg {
                    width: 25px;
                    height: 25px;
                }
                #giti-ai-window {
                    left: 10px;
                    right: 10px;
                    width: auto;
                    max-height: 62vh;
                }
            }
        `;
        document.head.appendChild(style);
    }

    function renderKnowledgeNodeHTML(node) {
        const accent = node.accent || '#0b2238';
        let actionHtml = '';

        if (node.actionType === 'cms_page' && node.pageId) {
            const safeId = escapeJsAttr(node.pageId);
            actionHtml = `<button type="button" onclick="closeGITIAssistant(); openCmsDynamicPage('${safeId}');" class="giti-app-mini-link" style="background:${accent};">${escapeHtml(node.btnText || 'فتح القسم')} ↗</button>`;
        } else if (node.actionType === 'article' && node.articleId) {
            const safeArtId = escapeJsAttr(node.articleId);
            actionHtml = `<button type="button" onclick="closeGITIAssistant(); openFullArticle('${safeArtId}');" class="giti-app-mini-link" style="background:${accent};">${escapeHtml(node.btnText || 'قراءة المقال')} 📖</button>`;
        } else if (node.actionType === 'scroll' && node.url) {
            const safeTarget = escapeJsAttr(node.url);
            actionHtml = `<button type="button" onclick="navigateToBotSection('${safeTarget}')" class="giti-app-mini-link" style="background:${accent};">${escapeHtml(node.btnText || 'الانتقال للقسم')} ↓</button>`;
        } else if (node.actionType === 'page_link' && node.url) {
            const safePage = escapeHtml(node.url);
            actionHtml = `<a href="${safePage}" class="giti-app-mini-link" style="background:${accent};">${escapeHtml(node.btnText || 'فتح الصفحة')} ←</a>`;
        } else if (node.url && node.url !== '#') {
            actionHtml = `<a href="${escapeHtml(node.url)}" target="_blank" rel="noopener noreferrer" class="giti-app-mini-link" style="background:${accent};">${escapeHtml(node.btnText || 'فتح الرابط')} ↗</a>`;
        }

        return `
            <div class="giti-app-mini-card" style="border-right: 3px solid ${accent};">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
                    <strong style="color:#0b2238; font-size:0.84rem;">${escapeHtml(node.title)}</strong>
                    ${node.badge ? `<span style="font-size:0.68rem; background:#e2e8f0; color:#334155; padding:1px 7px; border-radius:50px; font-weight:700;">${escapeHtml(node.badge)}</span>` : ''}
                </div>
                ${node.desc ? `<p style="margin:4px 0 0 0; font-size:0.79rem; color:#475569; line-height:1.6;">${escapeHtml(node.desc)}</p>` : ''}
                ${actionHtml}
            </div>
        `;
    }

    window.navigateToBotSection = function(selector) {
        window.closeGITIAssistant();
        const target = document.querySelector(selector);
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            if (target.tagName === 'INPUT') target.focus();
        } else {
            window.location.href = `index.html${selector}`;
        }
    };

    window.executeBotQuickAction = function(actionName) {
        window.closeGITIAssistant();
        if (actionName === 'login') {
            if (typeof window.loginWithGoogle === 'function') window.loginWithGoogle();
        } else if (actionName === 'profile') {
            if (typeof window.openUserProfile === 'function') window.openUserProfile();
        } else if (actionName === 'copy_site') {
            const siteUrl = 'https://karamegy.github.io/';
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(siteUrl).then(() => showGitiToast('📋 تم نسخ رابط البوابة الرسمية!', 'success'));
            }
        }
    };

    function getWelcomeMessageHTML() {
        GITI_SMART_BRAIN.rebuild();
        const dynamicPages = GITI_SMART_BRAIN.nodes.filter(n => n.kind === 'cms_page');
        const dynamicNotice = dynamicPages.length > 0
            ? `<div style="margin-top:6px; padding:6px 9px; background:#fffbeb; border:1px solid #fde68a; border-radius:7px; font-size:0.78rem; color:#92400e;">
                ✨ تم ربط <strong>${dynamicPages.length} قسم/صفحة جديدة</strong> تلقائياً في ذاكرتي ويمكنك سؤالـي عنها الآن!
               </div>`
            : '';

        const isLoggedIn = Boolean(getActiveOrCachedUser());
        const userActionBtn = isLoggedIn
            ? `<button type="button" onclick="executeBotQuickAction('profile')" class="giti-chip-btn" style="background:#ecfdf5; border-color:#10b981; color:#065f46;">👤 ملفي الشخصي</button>`
            : `<button type="button" onclick="executeBotQuickAction('login')" class="giti-chip-btn" style="background:#eff6ff; border-color:#3b82f6; color:#1e40af;">🔐 تسجيل الدخول</button>`;

        return `
            <div>
                <strong style="color:#0b2238; font-size:0.92rem;">أهلاً بك في عقل منظومة GITI الذكي! 🤖</strong>
                <p style="margin:5px 0 6px 0; color:#334155;">
                    أنا مساعدك الذكي المترابط؛ أتطور تلقائياً مع كل قسم أو مقال أو تطبيق يُضاف للمنظومة، وأقترح عليك الإجابات فوراً أثناء الكتابة.
                </p>
                ${dynamicNotice}
                <div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:7px;">
                    ${userActionBtn}
                    <button type="button" onclick="navigateToBotSection('#invitationCanvas')" class="giti-chip-btn">🪪 بطاقة العضوية</button>
                    <button type="button" onclick="executeBotQuickAction('copy_site')" class="giti-chip-btn">🔗 نسخ رابط المنصة</button>
                </div>
                <div style="background:#f1f5f9; border-radius:8px; padding:8px 10px; margin-top:7px; font-size:0.8rem; color:#0b2238;">
                    <strong>جرب أن تسألني عن:</strong>
                    <ul style="margin:4px 0 0 0; padding-right:18px; color:#475569;">
                        <li>التطبيقات السبعة أو أي قسم مضاف حديثاً</li>
                        <li>نظام الفواتير والمخازن ERP أو EIDCO</li>
                        <li>الشحن اللوجستي نقلة، العمدة، أو طباعة PR3</li>
                        <li>المطور، الشهادات، والمقالات التقنية</li>
                    </ul>
                </div>
            </div>
        `;
    }

    function buildSmartResponse(rawQuery) {
        GITI_SMART_BRAIN.rebuild();
        const normQ = GITI_SMART_BRAIN.normalize(rawQuery);

        if (normQ.includes('السبعه') || normQ.includes('كل التطبيقات') || normQ.includes('جميع التطبيقات') || normQ === 'apps') {
            const appNodes = GITI_SMART_BRAIN.nodes.filter(n => n.kind === 'app');
            return `
                <strong style="color:#0b2238;">🚀 تطبيقات ومنصات منظومة GITI السبعة:</strong>
                <p style="margin:4px 0 6px 0; font-size:0.81rem; color:#475569;">تعمل جميع الأنظمة بهندسة سحابية مؤمنة وتدعم احتياجات التجارة، الإدارة، النقل، والطباعة:</p>
                ${appNodes.map(renderKnowledgeNodeHTML).join('')}
            `;
        }

        if (normQ.includes('الاقسام الجديده') || normQ.includes('المضافه') || normQ.includes('جديد') || normQ.includes('احدث')) {
            const newNodes = GITI_SMART_BRAIN.nodes.filter(n => n.isDynamicNew);
            if (newNodes.length > 0) {
                return `
                    <strong style="color:#0b2238;">✨ الأقسام والصفحات المضافة حديثاً (${newNodes.length}):</strong>
                    <p style="margin:4px 0 6px 0; font-size:0.81rem; color:#475569;">تم اكتشاف هذه الأقسام وربطها تلقائياً من قاعدة البيانات:</p>
                    ${newNodes.slice(0, 6).map(renderKnowledgeNodeHTML).join('')}
                `;
            }
        }

        const smartMatches = GITI_SMART_BRAIN.search(rawQuery, true);
        if (smartMatches.length > 0) {
            return `
                <strong style="color:#0b2238;">🧠 نتائج مترابطة من ذاكرة المنظومة:</strong>
                ${smartMatches.map(renderKnowledgeNodeHTML).join('')}
            `;
        }

        const dynamicPages = GITI_SMART_BRAIN.nodes.filter(n => n.kind === 'cms_page');
        return `
            <div>
                <p style="margin:0 0 8px 0; color:#334155;">
                    لم أجد تطابقاً حرفياً لعبارتك، لكن ذاكرتي تضم حالياً <strong>${GITI_SMART_BRAIN.nodes.length} وحدة معرفة</strong> تشمل التطبيقات الـ 7 وكافة الأقسام والمقالات! اختر مساراً سريعاً:
                </p>
                <div style="display:flex; flex-wrap:wrap; gap:6px;">
                    <button type="button" class="giti-chip-btn" onclick="askGITIGuide('عرض جميع التطبيقات السبعة')">📱 التطبيقات الـ 7</button>
                    ${dynamicPages.length > 0 ? `<button type="button" class="giti-chip-btn" onclick="askGITIGuide('الأقسام الجديدة والمضافة')">✨ الأقسام المضافة (${dynamicPages.length})</button>` : ''}
                    <button type="button" class="giti-chip-btn" onclick="askGITIGuide('تطبيق الفواتير والمخازن ERP')">🧾 فواتير ERP</button>
                    <button type="button" class="giti-chip-btn" onclick="askGITIGuide('تطبيق نقلة والأعلاف')">🚚 نقلة والعمدة</button>
                    <button type="button" class="giti-chip-btn" onclick="askGITIGuide('المطور والشهادات')">👨‍💻 المطور والشهادات</button>
                </div>
            </div>
        `;
    }

    function saveChatSessionHistory() {
        const box = document.getElementById('giti-ai-messages');
        if (!box) return;
        try {
            sessionStorage.setItem('giti_bot_chat_html', box.innerHTML);
        } catch (e) {}
    }

    function appendGuideMessage(htmlContent, isUser = false) {
        const box = document.getElementById('giti-ai-messages');
        if (!box) return;
        const msg = document.createElement('div');
        msg.className = isUser ? 'giti-msg-user' : 'giti-msg-bot';
        if (isUser) {
            msg.textContent = htmlContent;
        } else {
            msg.innerHTML = htmlContent;
        }
        box.appendChild(msg);
        box.scrollTop = box.scrollHeight;
        saveChatSessionHistory();
    }

    function hideAutocompleteBox() {
        const acBox = document.getElementById('giti-ai-autocomplete');
        if (acBox) {
            acBox.style.display = 'none';
            acBox.innerHTML = '';
        }
    }

    window.handleBotLiveInput = function(val) {
        const acBox = document.getElementById('giti-ai-autocomplete');
        if (!acBox) return;
        const q = (val || '').trim();
        if (q.length < 2) {
            hideAutocompleteBox();
            return;
        }

        const matches = GITI_SMART_BRAIN.search(q, false).slice(0, 3);
        if (matches.length === 0) {
            hideAutocompleteBox();
            return;
        }

        acBox.innerHTML = matches.map(m => {
            const safeTitleAttr = escapeJsAttr(m.title);
            return `
                <button type="button" class="giti-autocomplete-item" onclick="const inp=document.getElementById('giti-ai-input'); if(inp) inp.value=''; askGITIGuide('${safeTitleAttr}');">
                    <span>🔍 ${escapeHtml(m.title)}</span>
                    <span style="font-size:0.68rem; color:#64748b;">${escapeHtml(m.badge || '')}</span>
                </button>
            `;
        }).join('');
        acBox.style.display = 'flex';
    };

    window.askGITIGuide = function(questionText) {
        const text = (questionText || '').trim();
        if (!text) return;
        hideAutocompleteBox();
        appendGuideMessage(text, true);
        setTimeout(() => {
            appendGuideMessage(buildSmartResponse(text), false);
        }, 120);
    };

    window.resetGITIGuide = function(clearStorage = false) {
        const box = document.getElementById('giti-ai-messages');
        if (!box) return;
        hideAutocompleteBox();
        if (clearStorage) {
            try { sessionStorage.removeItem('giti_bot_chat_html'); } catch (e) {}
        }
        box.innerHTML = '';
        appendGuideMessage(getWelcomeMessageHTML(), false);
    };

    function positionAssistantWindowSmartly() {
        const launcher = document.getElementById('giti-ai-launcher');
        const win = document.getElementById('giti-ai-window');
        if (!launcher || !win) return;

        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const rect = launcher.getBoundingClientRect();

        if (vw <= 480) {
            win.style.left = '10px';
            win.style.right = '10px';
            win.style.width = 'auto';
            if (rect.top > vh * 0.45) {
                win.style.top = '12px';
                win.style.bottom = 'auto';
            } else {
                win.style.top = 'auto';
                win.style.bottom = '12px';
            }
            return;
        }

        const winW = 380;
        const winH = Math.min(520, vh - 105);

        let targetLeft = rect.left;
        if (targetLeft + winW > vw - 14) {
            targetLeft = Math.max(14, vw - winW - 14);
        }
        if (targetLeft < 14) targetLeft = 14;

        let targetTop;
        if (rect.top >= winH + 18) {
            targetTop = rect.top - winH - 12;
        } else if (vh - rect.bottom >= winH + 18) {
            targetTop = rect.bottom + 12;
        } else {
            targetTop = Math.max(14, (vh - winH) / 2);
        }

        win.style.right = 'auto';
        win.style.bottom = 'auto';
        win.style.left = `${Math.round(targetLeft)}px`;
        win.style.top = `${Math.round(targetTop)}px`;
    }

    function makeLauncherFreelyDraggable(launcher) {
        if (!launcher || launcher.dataset.gitiDraggableBound) return;
        launcher.dataset.gitiDraggableBound = '1';

        const clampPosition = (left, top) => {
            const size = launcher.offsetWidth || 56;
            const maxLeft = Math.max(8, window.innerWidth - size - 8);
            const maxTop = Math.max(8, window.innerHeight - size - 8);
            return {
                left: Math.min(Math.max(8, left), maxLeft),
                top: Math.min(Math.max(8, top), maxTop)
            };
        };

        const applySavedPosition = () => {
            const saved = safeStorageGet('giti_bot_btn_pos', null);
            if (saved && typeof saved.left === 'number' && typeof saved.top === 'number') {
                const clamped = clampPosition(saved.left, saved.top);
                launcher.style.right = 'auto';
                launcher.style.bottom = 'auto';
                launcher.style.left = `${clamped.left}px`;
                launcher.style.top = `${clamped.top}px`;
            }
        };

        applySavedPosition();
        window.addEventListener('resize', () => {
            const rect = launcher.getBoundingClientRect();
            if (rect.width > 0) {
                const clamped = clampPosition(rect.left, rect.top);
                launcher.style.right = 'auto';
                launcher.style.bottom = 'auto';
                launcher.style.left = `${clamped.left}px`;
                launcher.style.top = `${clamped.top}px`;
            }
            const win = document.getElementById('giti-ai-window');
            if (win && win.style.display === 'flex') {
                positionAssistantWindowSmartly();
            }
        });

        let isDragging = false;
        let hasMoved = false;
        let startX = 0;
        let startY = 0;
        let originLeft = 0;
        let originTop = 0;

        const onDragStart = (clientX, clientY) => {
            const rect = launcher.getBoundingClientRect();
            isDragging = true;
            hasMoved = false;
            startX = clientX;
            startY = clientY;
            originLeft = rect.left;
            originTop = rect.top;
            launcher.classList.add('giti-dragging');
        };

        const onDragMove = (clientX, clientY) => {
            if (!isDragging) return;
            const dx = clientX - startX;
            const dy = clientY - startY;
            if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
                hasMoved = true;
            }
            if (!hasMoved) return;

            const next = clampPosition(originLeft + dx, originTop + dy);
            launcher.style.right = 'auto';
            launcher.style.bottom = 'auto';
            launcher.style.left = `${next.left}px`;
            launcher.style.top = `${next.top}px`;

            const win = document.getElementById('giti-ai-window');
            if (win && win.style.display === 'flex') {
                positionAssistantWindowSmartly();
            }
        };

        const onDragEnd = () => {
            if (!isDragging) return;
            isDragging = false;
            launcher.classList.remove('giti-dragging');

            if (hasMoved) {
                const rect = launcher.getBoundingClientRect();
                safeStorageSet('giti_bot_btn_pos', {
                    left: Math.round(rect.left),
                    top: Math.round(rect.top)
                });
            } else {
                window.toggleGITIAssistant();
            }
        };

        if (window.PointerEvent) {
            launcher.addEventListener('pointerdown', (e) => {
                if (e.button !== undefined && e.button !== 0) return;
                onDragStart(e.clientX, e.clientY);
                try { launcher.setPointerCapture(e.pointerId); } catch (err) {}
            });
            launcher.addEventListener('pointermove', (e) => {
                onDragMove(e.clientX, e.clientY);
            });
            launcher.addEventListener('pointerup', (e) => {
                try { launcher.releasePointerCapture(e.pointerId); } catch (err) {}
                onDragEnd();
            });
            launcher.addEventListener('pointercancel', onDragEnd);
        } else {
            launcher.addEventListener('touchstart', (e) => {
                if (e.touches && e.touches[0]) {
                    onDragStart(e.touches[0].clientX, e.touches[0].clientY);
                }
            }, { passive: true });
            launcher.addEventListener('touchmove', (e) => {
                if (e.touches && e.touches[0]) {
                    onDragMove(e.touches[0].clientX, e.touches[0].clientY);
                }
            }, { passive: true });
            launcher.addEventListener('touchend', onDragEnd);

            launcher.addEventListener('mousedown', (e) => {
                if (e.button !== 0) return;
                onDragStart(e.clientX, e.clientY);
                const onMouseMove = (ev) => onDragMove(ev.clientX, ev.clientY);
                const onMouseUp = () => {
                    window.removeEventListener('mousemove', onMouseMove);
                    window.removeEventListener('mouseup', onMouseUp);
                    onDragEnd();
                };
                window.addEventListener('mousemove', onMouseMove);
                window.addEventListener('mouseup', onMouseUp);
            });
        }
    }

    window.ensureAssistantMounted = function() {
        if (!document.body) return;

        if (isBotDisabledOnPage()) {
            const oldLauncher = document.getElementById('giti-ai-launcher');
            const oldWin = document.getElementById('giti-ai-window');
            if (oldLauncher) oldLauncher.remove();
            if (oldWin) oldWin.remove();
            return;
        }

        injectGuideStyles();

        let launcher = document.getElementById('giti-ai-launcher');
        if (!launcher) {
            launcher = document.createElement('button');
            launcher.type = 'button';
            launcher.id = 'giti-ai-launcher';
            launcher.title = 'مرشد منظومة GITI الذكي (اسحب لتحريك الزر بحرية)';
            launcher.setAttribute('aria-label', 'مرشد منظومة GITI الذكي');
            launcher.innerHTML = `
                <span class="giti-bot-dot"></span>
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M12 2V5" stroke="#d4af37" stroke-width="2" stroke-linecap="round"/>
                    <circle cx="12" cy="2" r="1.5" fill="#fde047"/>
                    <rect x="4" y="6" width="16" height="12" rx="4" fill="rgba(212,175,55,0.14)" stroke="#d4af37" stroke-width="1.8"/>
                    <circle cx="9.2" cy="11.5" r="1.5" fill="#ffffff"/>
                    <circle cx="14.8" cy="11.5" r="1.5" fill="#ffffff"/>
                    <path d="M9.5 15C10.3 15.7 13.7 15.7 14.5 15" stroke="#d4af37" stroke-width="1.7" stroke-linecap="round"/>
                    <path d="M2 10.5V13.5M22 10.5V13.5" stroke="#d4af37" stroke-width="1.8" stroke-linecap="round"/>
                </svg>
            `;
            document.body.appendChild(launcher);
        }
        makeLauncherFreelyDraggable(launcher);

        if (!document.getElementById('giti-ai-window')) {
            const win = document.createElement('div');
            win.id = 'giti-ai-window';
            win.setAttribute('role', 'dialog');
            win.setAttribute('aria-label', 'مرشد منظومة GITI الذكي');
            win.innerHTML = `
                <div class="giti-guide-header">
                    <div>
                        <div style="font-weight:900; font-size:0.92rem; color:#d4af37;">🧠 مرشد منظومة GITI الذكي</div>
                        <div id="giti-brain-status-text" style="font-size:0.71rem; color:#cbd5e1;">عقل مترابط يتطور تلقائياً مع المنظومة</div>
                    </div>
                    <div style="display:flex; align-items:center; gap:5px;">
                        <button type="button" onclick="GITI_SMART_BRAIN.rebuild(); resetGITIGuide(true);" title="مسح المحادثة وتحديث الذاكرة" style="background:rgba(255,255,255,0.14); color:#fff; border:none; border-radius:6px; padding:4px 8px; cursor:pointer; font-size:0.73rem; font-weight:700;">مسح</button>
                        <button type="button" onclick="closeGITIAssistant()" aria-label="إغلاق" style="background:#dc2626; color:#fff; border:none; border-radius:6px; padding:4px 9px; cursor:pointer; font-size:0.8rem; font-weight:800;">✕</button>
                    </div>
                </div>
                <div id="giti-ai-messages" class="giti-guide-messages"></div>
                <div id="giti-ai-autocomplete" class="giti-autocomplete-box"></div>
                <div id="giti-guide-chips" class="giti-guide-chips"></div>
                <form class="giti-guide-input-bar" onsubmit="event.preventDefault(); const inp=document.getElementById('giti-ai-input'); if(inp && inp.value.trim()){ askGITIGuide(inp.value); inp.value=''; }">
                    <input type="text" id="giti-ai-input" oninput="handleBotLiveInput(this.value)" placeholder="اكتب حرفين للاقتراح الفوري أو اسأل..." autocomplete="off">
                    <button type="submit">إرسال</button>
                </form>
            `;
            document.body.appendChild(win);

            let restoredHtml = null;
            try { restoredHtml = sessionStorage.getItem('giti_bot_chat_html'); } catch (e) {}
            const msgBox = document.getElementById('giti-ai-messages');
            if (restoredHtml && msgBox) {
                msgBox.innerHTML = restoredHtml;
            } else {
                window.resetGITIGuide(false);
            }
        }

        GITI_SMART_BRAIN.rebuild();
    };

    window.openGITIAssistant = function() {
        if (isBotDisabledOnPage()) return;
        window.ensureAssistantMounted();
        GITI_SMART_BRAIN.rebuild();
        const win = document.getElementById('giti-ai-window');
        if (win) {
            win.style.display = 'flex';
            positionAssistantWindowSmartly();
            const msgBox = document.getElementById('giti-ai-messages');
            if (msgBox) msgBox.scrollTop = msgBox.scrollHeight;
            const inp = document.getElementById('giti-ai-input');
            if (inp) setTimeout(() => inp.focus(), 60);
        }
    };

    window.closeGITIAssistant = function() {
        const win = document.getElementById('giti-ai-window');
        if (win) win.style.display = 'none';
        hideAutocompleteBox();
    };

    window.toggleGITIAssistant = function(forceState) {
        if (isBotDisabledOnPage()) return;
        window.ensureAssistantMounted();
        const win = document.getElementById('giti-ai-window');
        if (!win) return;
        const isOpen = typeof forceState === 'boolean' ? forceState : (win.style.display !== 'flex');
        if (isOpen) {
            window.openGITIAssistant();
        } else {
            window.closeGITIAssistant();
        }
    };

    window.launchGITIBot = function() {
        toggleSidebar(false);
        if (isBotDisabledOnPage()) {
            showGitiToast('ℹ️ مرشد الزوار مخفي في هذه الصفحة.', 'info');
            return;
        }
        window.openGITIAssistant();
    };

    window.addEventListener('giti-open-assistant', () => window.openGITIAssistant());

    function attachBrainMutationWatcher() {
        if (!document.body || document.body.dataset.gitiBrainObserver) return;
        document.body.dataset.gitiBrainObserver = '1';
        let debounceTimer = null;
        const ignoredIds = ['giti-ai-messages', 'giti-guide-chips', 'giti-brain-status-text', 'giti-toast-container', 'giti-ai-autocomplete'];
        const observer = new MutationObserver((mutations) => {
            const relevant = mutations.some(m => {
                const targetId = m.target && m.target.id ? m.target.id : '';
                return !ignoredIds.includes(targetId);
            });
            if (!relevant) return;
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                GITI_SMART_BRAIN.rebuild();
            }, 400);
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            window.ensureAssistantMounted();
            attachBrainMutationWatcher();
        });
    } else {
        window.ensureAssistantMounted();
        attachBrainMutationWatcher();
    }
})();

// ==========================================
// 🛡️ طبقة الحماية الفورية للأزرار وربط Firebase
// ==========================================
(function emergencyUiUnfreeze() {
    setTimeout(() => {
        const container = document.getElementById('articles-container');
        if (container && container.innerText.includes('جاري تحميل')) {
            if (typeof renderArticlesFeed === 'function') {
                renderArticlesFeed(container);
            }
        }
    }, 3000);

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

    if (typeof window.loginWithGoogle !== 'function') {
        window.loginWithGoogle = async function() {
            if (window.auth && window.firebaseModules?.signInWithPopup && window.firebaseModules?.GoogleAuthProvider) {
                const provider = new window.firebaseModules.GoogleAuthProvider();
                provider.setCustomParameters({ prompt: 'select_account' });
                try {
                    const result = await window.firebaseModules.signInWithPopup(window.auth, provider);
                    if (result?.user) {
                        await applyVerifiedUserSession(result.user, true);
                        showGitiToast('✅ تم تسجيل الدخول ومزامنة الحساب!', 'success');
                    }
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

    const originalLogout = window.logoutUser;
    window.logoutUser = async function() {
        safeStorageRemove('giti_cached_auth_user');
        lastSyncedUid = null;
        if (typeof originalLogout === 'function') {
            await originalLogout();
            return;
        }
        if (window.auth && typeof window.auth.signOut === 'function') {
            await window.auth.signOut();
            if (typeof window.updateAuthUI === 'function') window.updateAuthUI(null);
            if (typeof closeUserProfile === 'function') closeUserProfile();
            showGitiToast('👋 تم تسجيل الخروج.', 'info');
        }
    };
})();
