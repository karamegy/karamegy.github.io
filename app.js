// GITI Tech Engine - Unified Firestore Integration, Offline-First Cache & Canvas Generator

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

// --- نظام الإشعارات العائمة الأنيقة (Toast Notifications) ---
window.showGitiToast = function(message, type = 'info') {
    if (!document.body) return;
    let container = document.getElementById('giti-toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'giti-toast-container';
        container.style.cssText = 'position:fixed; bottom:86px; left:50%; transform:translateX(-50%); z-index:12050; display:flex; flex-direction:column; gap:8px; width:90%; max-width:390px; pointer-events:none;';
        document.body.appendChild(container);
    }

    const borderColors = { success: '#10b981', error: '#ef4444', warn: '#f59e0b', info: '#d4af37' };
    const accent = borderColors[type] || '#d4af37';

    const toast = document.createElement('div');
    toast.style.cssText = `background:rgba(11,34,56,0.97); color:#fff; border:1px solid ${accent}; border-right:4px solid ${accent}; padding:11px 16px; border-radius:10px; font-family:'Cairo',sans-serif; font-size:0.86rem; font-weight:700; box-shadow:0 12px 28px rgba(0,0,0,0.35); text-align:right; direction:rtl; opacity:0; transform:translateY(12px); transition:all 0.25s ease;`;
    toast.textContent = message;
    container.appendChild(toast);

    requestAnimationFrame(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateY(0)';
    });

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(12px)';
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
        document.body.classList.toggle('giti-drawer-open', isOpen);
    }
}
window.toggleSidebar = toggleSidebar;
window.openSidebar = () => toggleSidebar(true);
window.closeSidebar = () => toggleSidebar(false);

// تهيئة المقال الافتتاحي لضمان عمله الفوري حتى في وضع الأوفلاين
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
window.gitiArticlesDatabase = articlesDatabase;

let currentActiveArticleId = null;
let unsubscribeArticleComments = null;
let isSyncingArticles = false;
let articlesRetryCount = 0;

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

function initMainAppFeatures() {
    if (isMainFeaturesBooted) return;
    isMainFeaturesBooted = true;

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
            const user = window.auth?.currentUser;
            if (user) {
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
        }, 1200);
    }

    initDynamicArticles();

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
    bindBackdropClosers();
    bindGlobalDelegation();

    if (document.getElementById('pageReadsCounter')) {
        incrementAndFetchPageReads();
        fetchFirebaseInquiries();
    }
}

function bindGlobalDelegation() {
    if (document.body.dataset.gitiDelegated) return;
    document.body.dataset.gitiDelegated = '1';

    // تفويض أحداث أزرار الكروت والمودالات لضمان استجابتها حتى بعد إعادة التوليد
    document.addEventListener('click', (e) => {
        const trigger = e.target.closest('[data-giti-action]');
        if (!trigger) return;
        const action = trigger.getAttribute('data-giti-action');
        const id = trigger.getAttribute('data-article-id');

        if (action === 'open-article' && id) {
            e.preventDefault();
            window.openFullArticle(id);
        } else if (action === 'toggle-bookmark' && id) {
            e.preventDefault();
            window.toggleBookmark(id);
        } else if (action === 'calc-erp') {
            e.preventDefault();
            window.calculateERPValue();
        }
    });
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
        { id: 'credential-modal', fn: () => closeCredentialModal() }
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

// الاستجابة الفورية فور جاهزية Firebase أو تحديث الصفحة
window.addEventListener('giti-firebase-ready', () => {
    articlesRetryCount = 0;
    initDynamicArticles(true);
    if (document.getElementById('pageReadsCounter')) {
        incrementAndFetchPageReads();
        fetchFirebaseInquiries();
    }
});

// إغلاق النوافذ المنبثقة والقائمة الجانبية عند الضغط على زر Escape
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const articleModal = document.getElementById('article-modal');
        if (articleModal && articleModal.style.display === 'block') closeFullArticle();

        const profileModal = document.getElementById('user-profile-modal');
        if (profileModal && profileModal.style.display === 'block') closeUserProfile();

        const credModal = document.getElementById('credential-modal');
        if (credModal && credModal.style.display === 'block') closeCredentialModal();

        if (typeof window.toggleGITIAssistant === 'function') {
            const aiWin = document.getElementById('giti-ai-window');
            if (aiWin && aiWin.style.display === 'flex') window.toggleGITIAssistant();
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

// --- عرض المقالات في الواجهة ---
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
            <article class="card article-item" data-category="${safeCat}" data-id="${escapeHtml(id)}" style="margin-bottom: 20px; padding: 20px; position: relative; z-index: 1;">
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
                        <button type="button" data-giti-action="open-article" data-article-id="${escapeHtml(id)}" onclick="openFullArticle('${jsSafeId}')" class="submit-btn" style="width: auto; padding: 8px 18px; font-size: 0.85rem; cursor: pointer;">قراءة المقال كاملاً</button>
                        <button type="button" data-giti-action="toggle-bookmark" data-article-id="${escapeHtml(id)}" onclick="toggleBookmark('${jsSafeId}')" style="background: #f1f5f9; border: 1px solid #cbd5e1; padding: 8px 12px; border-radius: 6px; cursor: pointer; font-weight: 700;" title="حفظ المقال">🔖 حفظ</button>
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

function extractCreatedAtSeconds(createdAt) {
    if (!createdAt) return 0;
    if (typeof createdAt === 'number') return createdAt > 1e12 ? Math.floor(createdAt / 1000) : createdAt;
    if (typeof createdAt.seconds === 'number') return createdAt.seconds;
    if (typeof createdAt.toMillis === 'function') return Math.floor(createdAt.toMillis() / 1000);
    const parsed = Date.parse(createdAt);
    return Number.isNaN(parsed) ? 0 : Math.floor(parsed / 1000);
}

// --- جلب المقالات ديناميكياً من سحابة Firebase مع دعم Offline-First ---
async function initDynamicArticles(forceSync = false) {
    const container = document.getElementById('articles-container');
    if (!container) return;

    try {
        const cached = JSON.parse(localStorage.getItem('giti_cached_articles') || 'null');
        if (cached && typeof cached === 'object' && Object.keys(cached).length > 0) {
            articlesDatabase = cached;
            window.articlesDatabase = articlesDatabase;
            window.gitiArticlesDatabase = articlesDatabase;
            renderArticlesFeed(container);
        } else {
            renderArticlesFeed(container);
        }
    } catch (e) {
        renderArticlesFeed(container);
    }

    if (!window.db) {
        if (articlesRetryCount < 12) {
            articlesRetryCount++;
            setTimeout(() => initDynamicArticles(forceSync), 350);
        }
        return;
    }

    if (isSyncingArticles && !forceSync) return;
    isSyncingArticles = true;

    try {
        const getDocsFn = window.firebaseModules?.getDocs || window.getDocs;
        const collectionFn = window.firebaseModules?.collection || window.collection;
        if (typeof getDocsFn !== 'function' || typeof collectionFn !== 'function') {
            renderArticlesFeed(container);
            return;
        }

        const querySnapshot = await getDocsFn(collectionFn(window.db, "articles"));
        const syncedArticles = {};

        querySnapshot.forEach((docSnap) => {
            const data = docSnap.data() || {};
            const id = docSnap.id;
            const sec = extractCreatedAtSeconds(data.createdAt);

            syncedArticles[id] = {
                title: data.title || 'بدون عنوان',
                category: data.category || 'عام',
                createdAtSeconds: sec,
                date: sec ? new Date(sec * 1000).toLocaleDateString('ar-EG') : (data.date || "حديثاً"),
                content: data.content || '',
                imageUrl: data.imageUrl || ""
            };
        });

        if (Object.keys(syncedArticles).length > 0) {
            articlesDatabase = syncedArticles;
        } else {
            articlesDatabase = { ...DEFAULT_FALLBACK_ARTICLES };
        }

        window.articlesDatabase = articlesDatabase;
        window.gitiArticlesDatabase = articlesDatabase;

        try {
            localStorage.setItem('giti_cached_articles', JSON.stringify(articlesDatabase));
        } catch (e) {}

        renderArticlesFeed(container);
        window.dispatchEvent(new CustomEvent('giti-articles-synced', { detail: articlesDatabase }));
    } catch (err) {
        console.error("Error loading articles:", err);
        renderArticlesFeed(container);
    } finally {
        isSyncingArticles = false;
    }
}
window.syncArticlesFromFirebase = () => initDynamicArticles(true);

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

    if (!articleData) {
        showGitiToast('⚠️ لم يتم العثور على المقال المطلوب.', 'warn');
        return;
    }

    if (modal && area) {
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
            const savedRatings = JSON.parse(localStorage.getItem('giti_article_ratings') || '{}');
            if (savedRatings[id]) {
                feedback.innerHTML = `⭐ تقييمك السابق لهذا المقال: (${savedRatings[id]} نجوم)`;
                feedback.style.color = '#15803d';
            } else {
                feedback.innerHTML = '';
            }
        }

        modal.style.display = 'block';
        modal.style.pointerEvents = 'auto';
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
    let bookmarks = JSON.parse(localStorage.getItem('giti_bookmarks')) || [];
    if (bookmarks.includes(id)) {
        bookmarks = bookmarks.filter(b => b !== id);
        showGitiToast('📌 تم إزالة المقال من المحفوظات.', 'info');
    } else {
        bookmarks.push(id);
        showGitiToast('🔖 تم حفظ المقال في قائمتك بنجاح!', 'success');
    }
    localStorage.setItem('giti_bookmarks', JSON.stringify(bookmarks));
    renderBookmarks();
};

function getBookmarksListHTML() {
    const bookmarks = JSON.parse(localStorage.getItem('giti_bookmarks')) || [];
    if (bookmarks.length === 0) {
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
        const savedRatings = JSON.parse(localStorage.getItem('giti_article_ratings') || '{}');
        savedRatings[currentActiveArticleId] = stars;
        localStorage.setItem('giti_article_ratings', JSON.stringify(savedRatings));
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

        const q = queryFn(collectionFn(window.db, "article_comments"), whereFn("articleId", "==", articleId));
        
        unsubscribeArticleComments = onSnapshotFn(q, (snapshot) => {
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
        });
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
            const reg = await navigator.serviceWorker.register('./sw.js?v=5.2');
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
    setTimeout(() => {
        const container = document.getElementById('articles-container');
        if (container && container.children.length === 0 && typeof renderArticlesFeed === 'function') {
            renderArticlesFeed(container);
        }
    }, 2000);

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
