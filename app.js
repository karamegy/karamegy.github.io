// GITI Tech Engine - Unified Firestore Integration, Offline-First Cache, Canvas Generator & Cognitive AI Assistant

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function escapeJsAttr(str) {
    if (str === null || str === undefined) return '';
    return escapeHtml(String(str).replace(/\\/g, "\\\\").replace(/'/g, "\\'"));
}

// --- نظام الإشعارات العائمة الأنيقة (Toast Notifications) ---
window.showGitiToast = function(message, type = 'info') {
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
    if (typeof forceState !== 'boolean' && now - lastSidebarToggleAt < 160) return;
    lastSidebarToggleAt = now;

    const { drawer, overlay } = getSidebarElements();
    if (drawer) {
        const isOpen = typeof forceState === 'boolean' ? forceState : !drawer.classList.contains('open');
        drawer.classList.toggle('open', isOpen);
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
let currentActiveArticleId = null;
let unsubscribeArticleComments = null;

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

        // تعبئة تلقائية من حساب جوجل عند توفره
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

    if (document.getElementById('pageReadsCounter')) {
        incrementAndFetchPageReads();
        fetchFirebaseInquiries();
    }
}

function bindBackdropClosers() {
    const { drawer, overlay } = getSidebarElements();
    if (overlay && !overlay.dataset.gitiBound) {
        overlay.dataset.gitiBound = '1';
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

// الاستجابة الفورية فور جاهزية Firebase من index.html
window.addEventListener('giti-firebase-ready', () => {
    articlesRetryCount = 0;
    initDynamicArticles();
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

        const aiWin = document.getElementById('giti-ai-window');
        if (aiWin && aiWin.style.display === 'flex') toggleGITIAssistant();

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

// --- جلب المقالات ديناميكياً من سحابة Firebase مع دعم Offline-First ---
let articlesRetryCount = 0;

async function initDynamicArticles() {
    const container = document.getElementById('articles-container');
    if (!container) return;

    try {
        const cached = JSON.parse(localStorage.getItem('giti_cached_articles') || 'null');
        if (cached && Object.keys(cached).length > 0) {
            articlesDatabase = cached;
            renderArticlesFeed(container);
        }
    } catch (e) { /* تجاهل أخطاء التخزين المحلي */ }

    if (!window.db) {
        if (articlesRetryCount < 8) {
            articlesRetryCount++;
            setTimeout(initDynamicArticles, 400);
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
                const sec = data.createdAt?.seconds || 0;
                
                articlesDatabase[id] = {
                    title: data.title || 'بدون عنوان',
                    category: data.category || 'عام',
                    createdAtSeconds: sec,
                    date: sec ? new Date(sec * 1000).toLocaleDateString('ar-EG') : "حديثاً",
                    content: data.content || '',
                    imageUrl: data.imageUrl || ""
                };
            });

            try {
                localStorage.setItem('giti_cached_articles', JSON.stringify(articlesDatabase));
            } catch (e) { /* تجاهل امتلاء التخزين المحلي */ }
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
            const savedRatings = JSON.parse(localStorage.getItem('giti_article_ratings') || '{}');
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
    if (document.getElementById('user-profile-modal')) return;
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
            const reg = await navigator.serviceWorker.register('./sw.js?v=5.1');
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
// 🧠 مساعد الذكاء الاصطناعي الإدراكي لمنظومة GITI (GITI Cognitive AI Engine)
// ==========================================
(function initGITIAssistant() {
    const SESSION_CHAT_KEY = 'giti_ai_chat_history_v2';
    const SESSION_STATE_KEY = 'giti_ai_brain_state_v2';
    const FAB_POS_KEY = 'giti_ai_fab_position_v2';

    let brainState = {
        userName: '',
        userActivity: '',
        lastTopic: null,
        previousTopic: null,
        interactionCount: 0
    };

    try {
        const savedState = JSON.parse(sessionStorage.getItem(SESSION_STATE_KEY) || 'null');
        if (savedState && typeof savedState === 'object') {
            brainState = { ...brainState, ...savedState };
        }
    } catch (e) {}

    function saveBrainState() {
        try {
            sessionStorage.setItem(SESSION_STATE_KEY, JSON.stringify(brainState));
        } catch (e) {}
    }

    function getActiveUserName() {
        const googleUser = window.auth?.currentUser;
        if (googleUser && googleUser.displayName) {
            return googleUser.displayName.split(' ')[0];
        }
        return brainState.userName || '';
    }

    function normalizeArabic(text) {
        if (!text) return '';
        return String(text)
            .toLowerCase()
            .replace(/[\u064B-\u065F\u0670]/g, '')
            .replace(/[أإآٱ]/g, 'ا')
            .replace(/ة/g, 'ه')
            .replace(/[ىئ]/g, 'ي')
            .replace(/ؤ/g, 'و')
            .replace(/[^\w\s\u0600-\u06FF0-9]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    const GITI_KNOWLEDGE_BASE = [
        {
            topic: 'erp',
            title: 'GITI ERP - الفواتير والحسابات',
            keywords: ['فواتير', 'فاتوره', 'حسابات', 'مخازن', 'مخزن', 'erp', 'مبيعات', 'مشتريات', 'a5', 'pdf', 'جوجل بلاي', 'google play', 'تطبيق الفواتير', 'ton2', 'كاشير', 'محل', 'تجاره', 'عملاء', 'موردين', 'خزينه', 'ديون', 'اجل'],
            answer: '📊 **تطبيق GITI ERP - الفواتير والحسابات:**\nنظام مجاني متكامل لإدارة المبيعات والمشتريات والمخازن وحسابات العملاء والموردين والخزينة.\n• يعمل **بدون إنترنت (Offline-First)** مع مزامنة سحابية آمنة عبر Firebase UID.\n• يدعم تصدير فواتير **A5 و PDF** والطباعة الفورية ومشاركة الفواتير للعملاء.',
            links: [
                { label: '📲 تثبيت من Google Play', url: 'https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2', external: true },
                { label: '🧮 احسب توفير شركتك', url: '#tools-section', external: false },
                { label: '📜 سياسة الخصوصية', url: 'https://karamegy.github.io/7esabat/privacy.html', external: true }
            ],
            nextChips: ['🧮 احسب 500 فاتورة', '🔄 الفرق بين ERP و EIDCO', '🖨️ طباعة الفواتير بلوتوث', '☁️ كيف يحفظ بياناتي؟']
        },
        {
            topic: 'eidco',
            title: 'EIDCO Business OS',
            keywords: ['eidco', 'ايديكو', 'مؤسسات', 'nal', 'شركه', 'شركات', 'اداره اعمال', 'توزيع'],
            answer: '💼 **منصة EIDCO Business OS:**\nنظام إدارة المؤسسات السحابي للتحكم بالخزينة، حركة المخازن الفورية، وفواتير المشتريات والمبيعات عبر المتصفح والهاتف بواجهة سريعة.',
            links: [
                { label: '🌐 فتح منصة EIDCO', url: 'https://karamegy.github.io/Nal/', external: true }
            ],
            nextChips: ['🔄 الفرق بين EIDCO و GITI ERP', '📊 تطبيق الفواتير أندرويد', '🚚 منصة نقلة للشحن']
        },
        {
            topic: 'apex',
            title: 'Apex Shield AI',
            keywords: ['apex', 'shield', 'vpn', 'ايبكس', 'حمايه', 'تشفير', 'شبكات', 'امان', 'خصوصيه', 'اختراق', 'وايرجارد', 'dns', 'حظر'],
            answer: '🛡️ **تطبيق أيبكس شيلد إيه آي (Apex Shield AI):**\nتطبيق متخصص في حماية البيانات وتشفير الاتصال وفحص أمان الشبكات وتصفية النطاقات الضارة لحماية خصوصيتك وأنشطتك الرقمية.',
            links: [
                { label: '🔒 تشغيل Apex Shield AI', url: 'https://karamegy.github.io/Vpn/', external: true },
                { label: '🛡️ قسم الأمان وفحص الباسورد', url: 'tork.html', external: false }
            ],
            nextChips: ['☁️ أمان قواعد البيانات UID', '📱 كل التطبيقات', '✉️ تواصل مع الدعم']
        },
        {
            topic: 'na2la',
            title: 'منصة نقلة (Na2la)',
            keywords: ['نقله', 'na2la', 'شحن', 'لوجستي', 'لوجستيات', 'نقل', 'اساطيل', 'عربيات', 'سيارات', 'بضائع', 'سائق', 'سواق', 'طريق', 'اسطوره', 'ربع نقل', 'جامبو'],
            answer: '🚚 **منصة نقلة (Na2la) - أسطورة الطريق:**\nمنصة متخصصة في إدارة أساطيل نقل البضائع والشحن اللوجستي وتتبع الرحلات والشحنات التجارية ومجتمع السائقين في مصر.',
            links: [
                { label: '🚚 تصفح منصة نقلة', url: 'https://karamegy.github.io/Na2la/', external: true }
            ],
            nextChips: ['📊 تطبيق الفواتير للنقل', '🌾 منصة العمدة للأعلاف', '📱 كل التطبيقات']
        },
        {
            topic: 'omda',
            title: 'منصة العمدة للأعلاف والحبوب',
            keywords: ['العمده', 'عمده', 'علافه', 'اعلاف', 'علف', 'حبوب', 'طاحونه', 'الاخلاص', 'omda', 'ذره', 'رده', 'تبن', 'دواجن', 'مواشي', 'دش'],
            answer: '🌾 **منصة العمدة للأعلاف والحبوب:**\nمنصة سحابية متخصصة لطلبات الأعلاف والحبوب (الذرة الصفراء المدشوشة، الردة، التبن، وأعلاف الدواجن والمواشي) ومتابعة الشحنات والتوريدات التجارية.',
            links: [
                { label: '🌾 دخول منصة العمدة', url: 'https://karamegy.github.io/el-omda-app/', external: true }
            ],
            nextChips: ['🚚 شحن البضائع عبر نقلة', '📊 إدارة حسابات العلافة', '✉️ تواصل معنا']
        },
        {
            topic: 'pr3',
            title: 'PR3 Studio Pro',
            keywords: ['pr3', 'طباعه', 'طابعه', 'حراريه', 'بلوتوث', 'intermec', 'ايصال', 'ريسيت', 'بون', 'studio', 'ورق'],
            answer: '🖨️ **تطبيق PR3 Studio Pro:**\nتطبيق احترافي للطباعة الحرارية السريعة عبر البلوتوث (يدعم اللغة العربية بالكامل ومتعدد اللغات) ومصمم خصيصاً لطابعات **Intermec PR3 و PR2** المحمولة.',
            links: [
                { label: '🖨️ فتح PR3 Studio Pro', url: 'https://karamegy.github.io/Pr3/', external: true }
            ],
            nextChips: ['📊 تطبيق الفواتير GITI ERP', '📱 كل التطبيقات', '✉️ استفسار فني']
        },
        {
            topic: 'game',
            title: 'مكتبة ألعاب السيما والفضاء',
            keywords: ['لعبه', 'السيما', 'الفضاء', 'العاب', 'ترفيه', 'giti game', 'العب', 'تسليه', 'زهقان'],
            answer: '🎮 **مكتبة ألعاب السيما والفضاء:**\nلعبة آركيد فضائية تفاعلية تعتمد الرسوميات المتجهة (SVG) لتقديم تجربة لعب خفيفة وفائقة السرعة مباشرة من المتصفح بدون تحميل.',
            links: [
                { label: '🎮 العب الآن مباشرة', url: 'https://karamegy.github.io/giti/', external: true }
            ],
            nextChips: ['📱 باقي تطبيقات المنظومة', '👨‍💻 عن المطور']
        },
        {
            topic: 'developer',
            title: 'المطور كرم حمدي عبدالعظيم محمود عجاج',
            keywords: ['مطور', 'كرم', 'عجاج', 'مؤسس', 'شهادات', 'شهاده', 'مرشد', 'ignite', 'karam', 'مين عمل', 'صاحب', 'مبرمج', 'سيره', 'شبرامنت', 'الجيزه'],
            answer: '👨‍💻 **المؤسس والمطور: كرم حمدي عبدالعظيم محمود عجاج (`karam.apk`):**\nمؤسس ومطور منظومة GITI التقنية في شبرامنت، الجيزة، مصر.\n• حاصل على شهادة **Google Play Academy Ignite** (رقم `194308580`).\n• حاصل على شهادة **أساسيات التسويق الرقمي من Google** (رقم `BH3 UNS EE5`).\n• **مرشد محلي معتمد من Google (المستوى 7)** بأكثر من 2.1 مليون مشاهدة و6,500 مساهمة.',
            links: [
                { label: '🏅 الملف المهني والشهادات', url: '#developer-profile', external: false },
                { label: '📲 صفحة المطور على Google Play', url: 'https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2', external: true }
            ],
            nextChips: ['☁️ لماذا يعتمد على Firebase؟', '📱 كل تطبيقات المطور', '✉️ تواصل مباشر']
        },
        {
            topic: 'security',
            title: 'العمارة السحابية والأمان (Firebase UID)',
            keywords: ['فايربيس', 'firebase', 'سحابه', 'استضافه', 'uid', 'بيانات', 'انترنت', 'نت', 'offline', 'بدون نت', 'نسخه احتياطيه', 'احتياطيه', 'استعيد', 'استعاده', 'مزامنه', 'تليفون تاني', 'موبايل جديد'],
            answer: '☁️ **العمارة السحابية والأمان (Offline-First & Firebase UID):**\nتعمل تطبيقات منظومة GITI **بدون الحاجة لاتصال دائم بالإنترنت**، وتعتمد على قواعد بيانات **Google Cloud & Firebase** مع عزل كامل وتشفير لكل مستخدم عبر المعرف الفريد (`request.auth.uid`) وإمكانية استعادة النسخة الاحتياطية على أي هاتف آخر.',
            links: [
                { label: '🔒 قسم الأمان والأدوات', url: 'tork.html', external: false },
                { label: 'ℹ️ عن المنظومة', url: 'about.html', external: false }
            ],
            nextChips: ['📊 جرب GITI ERP الآن', '🛡️ تطبيق Apex Shield AI', '👨‍💻 عن المطور']
        },
        {
            topic: 'contact',
            title: 'التواصل والدعم الفني',
            keywords: ['تواصل', 'اتصل', 'دعم', 'بريد', 'ايميل', 'رساله', 'منتدي', 'استفسار', 'رقم', 'واتس', 'تذكره', 'طلب', 'الاداره', 'مقترح', 'شكوي'],
            answer: '📩 **التواصل والدعم الفني السحابي:**\nيمكنك إرسال رسالتك أو طلبك مباشرة للإدارة من هنا دون مغادرة الصفحة، أو التوجه لصفحة التواصل ومنتدى التكنولوجيا.',
            links: [
                { label: '✉️ صفحة اتصل بنا', url: 'contact.html', external: false },
                { label: '🇪🇬 منتدى التكنولوجيا', url: 'montda.html', external: false }
            ],
            showTicketForm: true,
            nextChips: ['📱 كل التطبيقات', '📊 تطبيق الفواتير']
        },
        {
            topic: 'all_apps',
            title: 'دليل تطبيقات منظومة GITI',
            keywords: ['كل التطبيقات', 'التطبيقات', 'المنصات', 'الروابط', 'دليل', 'خدمات', 'ماذا تقدم', 'برامج', 'انظمه', 'عندكم ايه'],
            answer: '🚀 **تضم منظومة GITI التقنية 7 تطبيقات ومنصات متكاملة:**\n1. **GITI ERP** للفواتير والحسابات (Android & Web).\n2. **EIDCO Business OS** لإدارة المؤسسات والخزينة.\n3. **Apex Shield AI** لأمان الشبكات والتشفير.\n4. **نقلة (Na2la)** للشحن واللوجستيات.\n5. **منصة العمدة** للأعلاف والحبوب.\n6. **PR3 Studio Pro** للطباعة الحرارية بلوتوث.\n7. **لعبة السيما والفضاء**.',
            links: [
                { label: '📦 استكشف البطاقات في الصفحة', url: '#apps-ecosystem', external: false },
                { label: '📲 تحميل GITI ERP', url: 'https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2', external: true }
            ],
            nextChips: ['💡 انصحني بالأنسب لنشاطي', '📊 تفاصيل الفواتير ERP', '🚚 تفاصيل منصة نقلة']
        }
    ];

    function injectAssistantUI() {
        if (!document.body || document.getElementById('giti-ai-widget')) return;

        const style = document.createElement('style');
        style.textContent = `
            #giti-ai-widget {
                position: static !important;
                width: 0 !important;
                height: 0 !important;
                border: none !important;
                background: transparent !important;
                box-shadow: none !important;
                overflow: visible !important;
                pointer-events: none !important;
            }

            body.giti-drawer-open #giti-ai-fab,
            body.giti-drawer-open #giti-ai-window {
                opacity: 0 !important;
                transform: scale(0.4) !important;
                pointer-events: none !important;
            }

            #backToTop {
                left: 18px !important;
                right: auto !important;
                bottom: 22px !important;
            }

            @keyframes gitiSpotlightGlow {
                0% { box-shadow: 0 0 0 0 rgba(212, 175, 55, 0.85); }
                50% { box-shadow: 0 0 0 10px rgba(212, 175, 55, 0.25); }
                100% { box-shadow: 0 0 0 0 rgba(212, 175, 55, 0); }
            }
            .giti-spotlight-active {
                animation: gitiSpotlightGlow 1.6s ease-out 2;
                border-radius: 12px;
            }

            @keyframes gitiFabFloat {
                0%, 100% { transform: translateY(0px); }
                50% { transform: translateY(-5px); }
            }

            @keyframes gitiFabPulseRing {
                0% { transform: scale(1); opacity: 0.75; }
                70% { transform: scale(1.42); opacity: 0; }
                100% { transform: scale(1.42); opacity: 0; }
            }

            @keyframes gitiBotNod {
                0%, 85%, 100% { transform: rotate(0deg) scale(1); }
                90% { transform: rotate(-12deg) scale(1.1); }
                95% { transform: rotate(10deg) scale(1.1); }
            }

            @keyframes gitiTypingBounce {
                0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
                40% { transform: scale(1); opacity: 1; }
            }

            #giti-ai-fab {
                position: fixed !important;
                bottom: 22px;
                right: 18px;
                width: 56px;
                height: 56px;
                border-radius: 50%;
                padding: 0;
                z-index: 99999 !important;
                pointer-events: auto !important;
                background: radial-gradient(circle at 30% 30%, #1e3a8a, #0b2238 80%);
                color: #d4af37;
                border: 2px solid #d4af37;
                cursor: pointer;
                box-shadow: 0 8px 22px rgba(11, 34, 56, 0.45), inset 0 0 10px rgba(212, 175, 55, 0.25);
                display: flex !important;
                align-items: center;
                justify-content: center;
                animation: gitiFabFloat 3.2s ease-in-out infinite;
                transition: opacity 0.25s ease, transform 0.25s ease, box-shadow 0.25s ease;
                touch-action: manipulation;
                user-select: none;
                -webkit-user-select: none;
                -webkit-tap-highlight-color: transparent;
            }

            #giti-ai-fab::before {
                content: '';
                position: absolute;
                inset: -3px;
                border-radius: 50%;
                border: 2px solid #d4af37;
                animation: gitiFabPulseRing 2.8s cubic-bezier(0.24, 0, 0.38, 1) infinite;
                pointer-events: none;
            }

            #giti-ai-fab:active {
                animation: none;
                transform: scale(0.94);
            }

            #giti-ai-fab .ai-bot-icon {
                font-size: 1.4rem;
                color: #d4af37;
                filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.4));
                animation: gitiBotNod 4.5s ease-in-out infinite;
                pointer-events: none;
            }

            #giti-ai-fab .ai-online-dot {
                position: absolute;
                top: 1px;
                right: 1px;
                width: 11px;
                height: 11px;
                background: #10b981;
                border: 2px solid #0b2238;
                border-radius: 50%;
                box-shadow: 0 0 6px #10b981;
                pointer-events: none;
            }

            #giti-ai-window {
                display: none;
                position: fixed;
                bottom: 86px;
                right: 16px;
                width: 365px;
                max-width: calc(100vw - 32px);
                height: 500px;
                max-height: calc(100dvh - 105px);
                background: #ffffff;
                border-radius: 16px;
                border: 1px solid #cbd5e1;
                border-top: 4px solid #d4af37;
                box-shadow: 0 20px 50px rgba(11, 34, 56, 0.35);
                z-index: 100000 !important;
                pointer-events: auto !important;
                flex-direction: column;
                overflow: hidden;
                font-family: 'Cairo', sans-serif;
                direction: rtl;
            }

            .giti-ai-header {
                background: linear-gradient(135deg, #0b2238, #163659);
                color: #fff;
                padding: 12px 15px;
                display: flex;
                align-items: center;
                justify-content: space-between;
            }

            .giti-ai-messages {
                flex: 1;
                padding: 14px;
                overflow-y: auto;
                background: #f8fafc;
                display: flex;
                flex-direction: column;
                gap: 10px;
                scroll-behavior: smooth;
            }

            .ai-msg {
                max-width: 89%;
                padding: 10px 13px;
                border-radius: 12px;
                font-size: 0.86rem;
                line-height: 1.65;
                word-wrap: break-word;
                position: relative;
            }

            .ai-msg-bot {
                background: #ffffff;
                color: #1e293b;
                border: 1px solid #e2e8f0;
                border-right: 3px solid #d4af37;
                align-self: flex-start;
                box-shadow: 0 2px 6px rgba(0, 0, 0, 0.03);
            }

            .ai-msg-user {
                background: linear-gradient(135deg, #0b2238, #1e3a8a);
                color: #ffffff;
                align-self: flex-end;
            }

            .ai-speak-btn {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                margin-top: 6px;
                background: #f1f5f9;
                border: 1px solid #cbd5e1;
                color: #475569;
                border-radius: 6px;
                padding: 2px 7px;
                font-size: 0.7rem;
                font-weight: 700;
                cursor: pointer;
                font-family: 'Cairo', sans-serif;
            }
            .ai-speak-btn:hover {
                background: #0b2238;
                color: #d4af37;
            }

            .ai-inline-ticket {
                margin-top: 9px;
                background: #f8fafc;
                border: 1px solid #cbd5e1;
                border-radius: 8px;
                padding: 9px;
                display: flex;
                flex-direction: column;
                gap: 6px;
            }
            .ai-inline-ticket input, .ai-inline-ticket textarea {
                width: 100%;
                border: 1px solid #cbd5e1;
                border-radius: 6px;
                padding: 6px 8px;
                font-family: 'Cairo', sans-serif;
                font-size: 0.8rem;
                box-sizing: border-box;
            }
            .ai-inline-ticket button {
                background: #0b2238;
                color: #d4af37;
                border: none;
                border-radius: 6px;
                padding: 6px 10px;
                font-weight: 800;
                font-size: 0.8rem;
                cursor: pointer;
                font-family: 'Cairo', sans-serif;
            }

            .ai-typing-dots {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                padding: 4px 2px;
            }

            .ai-typing-dots span {
                width: 7px;
                height: 7px;
                background: #d4af37;
                border-radius: 50%;
                animation: gitiTypingBounce 1.2s infinite ease-in-out both;
            }

            .ai-typing-dots span:nth-child(1) { animation-delay: -0.32s; }
            .ai-typing-dots span:nth-child(2) { animation-delay: -0.16s; }

            .ai-links-wrap {
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
                margin-top: 8px;
            }

            .ai-action-link {
                display: inline-block;
                background: #eff6ff;
                color: #0b2238;
                border: 1px solid #93c5fd;
                padding: 4px 10px;
                border-radius: 6px;
                font-size: 0.78rem;
                font-weight: 800;
                text-decoration: none;
                transition: background 0.15s, color 0.15s;
            }

            .ai-action-link:hover {
                background: #0b2238;
                color: #fff;
            }

            .giti-ai-suggestions {
                padding: 8px 12px;
                background: #f1f5f9;
                border-top: 1px solid #e2e8f0;
                display: flex;
                gap: 6px;
                overflow-x: auto;
                white-space: nowrap;
            }

            .ai-chip {
                background: #fff;
                border: 1px solid #cbd5e1;
                color: #0b2238;
                border-radius: 20px;
                padding: 4px 10px;
                font-size: 0.75rem;
                font-weight: 700;
                cursor: pointer;
                font-family: 'Cairo', sans-serif;
                flex-shrink: 0;
                transition: all 0.15s ease;
            }

            .ai-chip:hover {
                border-color: #d4af37;
                background: #fffbeb;
            }

            .giti-ai-input-bar {
                display: flex;
                padding: 9px 10px;
                background: #fff;
                border-top: 1px solid #e2e8f0;
                gap: 6px;
                align-items: center;
            }

            .giti-ai-input-bar input {
                flex: 1;
                border: 1px solid #cbd5e1;
                border-radius: 8px;
                padding: 8px 11px;
                font-family: 'Cairo', sans-serif;
                font-size: 0.85rem;
                outline: none;
            }

            .giti-ai-input-bar input:focus {
                border-color: #d4af37;
            }

            .giti-ai-input-bar button {
                background: #0b2238;
                color: #d4af37;
                border: none;
                border-radius: 8px;
                height: 36px;
                padding: 0 12px;
                font-weight: 800;
                cursor: pointer;
                font-family: 'Cairo', sans-serif;
                display: inline-flex;
                align-items: center;
                justify-content: center;
            }

            .giti-ai-mic-btn.listening {
                background: #dc2626 !important;
                color: #fff !important;
            }
        `;
        document.head.appendChild(style);

        const widgetHTML = `
            <div id="giti-ai-widget">
                <button id="giti-ai-fab" type="button" title="مساعد GITI الذكي (اضغط للفتح أو اسحب للتحريك)" aria-label="مساعد منظومة GITI الذكي">
                    <span class="ai-online-dot"></span>
                    <span class="ai-bot-icon">🤖</span>
                </button>

                <div id="giti-ai-window" role="dialog" aria-label="محادثة مساعد منظومة GITI">
                    <div class="giti-ai-header">
                        <div style="display:flex; align-items:center; gap:9px;">
                            <img src="logo.png" alt="GITI AI" style="width:32px; height:32px; border-radius:50%; border:1px solid #d4af37;">
                            <div>
                                <div style="font-weight:900; font-size:0.9rem;">مساعد منظومة GITI الإدراكي</div>
                                <div id="giti-ai-status-text" style="font-size:0.7rem; color:#86efac;">● متصل • يفهم سياقك ويوجهك فوراً</div>
                            </div>
                        </div>
                        <div style="display:flex; align-items:center; gap:6px;">
                            <button type="button" onclick="clearGITIAssistantChat()" title="بدء محادثة جديدة" style="background:rgba(255,255,255,0.12); border:none; color:#e2e8f0; font-size:0.78rem; padding:4px 8px; border-radius:6px; cursor:pointer;">🔄</button>
                            <button type="button" onclick="toggleGITIAssistant()" title="إغلاق" style="background:transparent; border:none; color:#fff; font-size:1.1rem; cursor:pointer;">✕</button>
                        </div>
                    </div>

                    <div id="giti-ai-messages" class="giti-ai-messages"></div>

                    <div id="giti-ai-suggestions" class="giti-ai-suggestions"></div>

                    <form class="giti-ai-input-bar" onsubmit="handleGITIAssistantSubmit(event)">
                        <input type="text" id="giti-ai-input" placeholder="تحدث معي بشكل طبيعي..." autocomplete="off">
                        <button type="button" id="giti-ai-mic" class="giti-ai-mic-btn" onclick="startGITIVoiceInput()" title="تحدث بالصوت" aria-label="تحدث بالصوت" style="display:none;">🎙️</button>
                        <button type="submit" aria-label="إرسال">➤</button>
                    </form>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', widgetHTML);

        initDraggableFab();
        initVoiceButtonSupport();
        syncNetworkStatusWithBot();
        restoreOrInitChatHistory();
    }

    window.ensureAssistantMounted = injectAssistantUI;

    function syncNetworkStatusWithBot() {
        const dot = document.querySelector('#giti-ai-fab .ai-online-dot');
        const statusText = document.getElementById('giti-ai-status-text');
        const isOnline = navigator.onLine;
        if (dot) {
            dot.style.background = isOnline ? '#10b981' : '#f59e0b';
            dot.style.boxShadow = isOnline ? '0 0 6px #10b981' : '0 0 6px #f59e0b';
        }
        if (statusText) {
            statusText.textContent = isOnline
                ? '● متصل • يفهم سياقك ويوجهك فوراً'
                : '● وضع الأوفلاين • يعمل محلياً بكفاءة';
            statusText.style.color = isOnline ? '#86efac' : '#fde68a';
        }
    }
    window.addEventListener('online', syncNetworkStatusWithBot);
    window.addEventListener('offline', syncNetworkStatusWithBot);

    function initDraggableFab() {
        const fab = document.getElementById('giti-ai-fab');
        if (!fab) return;

        const clampToViewport = (leftVal, topVal) => {
            const margin = 12;
            const w = fab.offsetWidth || 56;
            const h = fab.offsetHeight || 56;
            const maxL = Math.max(margin, window.innerWidth - w - margin);
            const maxT = Math.max(margin, window.innerHeight - h - margin);
            return {
                left: Math.min(Math.max(margin, leftVal), maxL),
                top: Math.min(Math.max(margin, topVal), maxT)
            };
        };

        try {
            const savedPos = JSON.parse(localStorage.getItem(FAB_POS_KEY) || 'null');
            if (
                savedPos &&
                Number.isFinite(savedPos.left) &&
                Number.isFinite(savedPos.top) &&
                savedPos.left > 10 &&
                savedPos.top > 60 &&
                window.innerWidth > 150 &&
                window.innerHeight > 150
            ) {
                const pos = clampToViewport(savedPos.left, savedPos.top);
                fab.style.right = 'auto';
                fab.style.bottom = 'auto';
                fab.style.left = pos.left + 'px';
                fab.style.top = pos.top + 'px';
            }
        } catch (e) {}

        let isDragging = false;
        let hasMoved = false;
        let suppressClick = false;
        let startX = 0, startY = 0;
        let initialLeft = 0, initialTop = 0;

        fab.addEventListener('pointerdown', (e) => {
            if (e.button !== undefined && e.button !== 0) return;
            const rect = fab.getBoundingClientRect();
            isDragging = true;
            hasMoved = false;
            startX = e.clientX;
            startY = e.clientY;
            initialLeft = rect.left;
            initialTop = rect.top;
            fab.style.animation = 'none';
        });

        fab.addEventListener('pointermove', (e) => {
            if (!isDragging) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            if (!hasMoved && Math.hypot(dx, dy) > 16) {
                hasMoved = true;
                try { fab.setPointerCapture(e.pointerId); } catch (err) {}
            }
            if (!hasMoved) return;

            const pos = clampToViewport(initialLeft + dx, initialTop + dy);
            fab.style.right = 'auto';
            fab.style.bottom = 'auto';
            fab.style.left = pos.left + 'px';
            fab.style.top = pos.top + 'px';
        });

        const finishDrag = (e) => {
            if (!isDragging) return;
            isDragging = false;
            fab.style.animation = '';
            if (hasMoved) {
                if (e && e.pointerId !== undefined) {
                    try { fab.releasePointerCapture(e.pointerId); } catch (err) {}
                }
                suppressClick = true;
                setTimeout(() => { suppressClick = false; }, 100);
                try {
                    const rect = fab.getBoundingClientRect();
                    localStorage.setItem(FAB_POS_KEY, JSON.stringify({ left: rect.left, top: rect.top }));
                } catch (err) {}
            }
        };

        fab.addEventListener('pointerup', finishDrag);
        fab.addEventListener('pointercancel', finishDrag);

        fab.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (suppressClick) {
                suppressClick = false;
                return;
            }
            toggleGITIAssistant();
        });

        window.addEventListener('resize', () => {
            if (fab.style.left && fab.style.left !== 'auto') {
                const rect = fab.getBoundingClientRect();
                const pos = clampToViewport(rect.left, rect.top);
                fab.style.left = pos.left + 'px';
                fab.style.top = pos.top + 'px';
            }
        });
    }

    function initVoiceButtonSupport() {
        const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
        const micBtn = document.getElementById('giti-ai-mic');
        if (SpeechRec && micBtn) {
            micBtn.style.display = 'inline-flex';
        }
    }

    window.startGITIVoiceInput = function() {
        const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
        const micBtn = document.getElementById('giti-ai-mic');
        const input = document.getElementById('giti-ai-input');
        if (!SpeechRec || !micBtn || !input) return;

        const recognition = new SpeechRec();
        recognition.lang = 'ar-EG';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        micBtn.classList.add('listening');
        input.placeholder = '🎙️ تحدث الآن... أستمع إليك';

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            if (transcript) {
                askGITIAssistant(transcript);
            }
        };

        recognition.onerror = () => {
            input.placeholder = 'تحدث معي بشكل طبيعي...';
            if (window.showGitiToast) {
                window.showGitiToast('🎙️ تعذر تشغيل الميكروفون، تأكد من إذن الصوت أو اكتب سؤالك.', 'warn');
            }
        };

        recognition.onend = () => {
            micBtn.classList.remove('listening');
            input.placeholder = 'تحدث معي بشكل طبيعي...';
        };

        recognition.start();
    };

    window.speakGITIText = function(rawOrEncodedText) {
        if (!('speechSynthesis' in window)) {
            showGitiToast('⚠️ متصفحك لا يدعم القراءة الصوتية.', 'warn');
            return;
        }
        window.speechSynthesis.cancel();
        let textToRead = rawOrEncodedText;
        try {
            textToRead = decodeURIComponent(rawOrEncodedText);
        } catch (e) {}

        const cleanText = textToRead
            .replace(/\*\*/g, '')
            .replace(/`/g, '')
            .replace(/[^\u0600-\u06FFa-zA-Z0-9\s.,؟!]/g, ' ');
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = 'ar';
        utterance.rate = 1.02;
        window.speechSynthesis.speak(utterance);
    };

    const DEFAULT_CHIPS = [
        '📱 كل التطبيقات',
        '💡 انصحني بالأنسب لنشاطي',
        '📊 تطبيق الفواتير ERP',
        '🧮 احسب 1000 فاتورة',
        '👨‍💻 عن المطور كرم عجاج',
        '📩 إرسال طلب للإدارة'
    ];

    function updateSuggestionChips(chipsList) {
        const wrap = document.getElementById('giti-ai-suggestions');
        if (!wrap) return;
        const list = (chipsList && chipsList.length > 0) ? chipsList : DEFAULT_CHIPS;
        wrap.innerHTML = '';
        list.forEach(chipText => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'ai-chip';
            btn.textContent = chipText;
            btn.onclick = () => askGITIAssistant(chipText);
            wrap.appendChild(btn);
        });
    }

    function saveMessageToSession(entry) {
        try {
            const history = JSON.parse(sessionStorage.getItem(SESSION_CHAT_KEY) || '[]');
            history.push(entry);
            if (history.length > 18) history.shift();
            sessionStorage.setItem(SESSION_CHAT_KEY, JSON.stringify(history));
        } catch (e) {}
    }

    function restoreOrInitChatHistory() {
        let history = [];
        try {
            history = JSON.parse(sessionStorage.getItem(SESSION_CHAT_KEY) || '[]');
        } catch (e) {}

        if (Array.isArray(history) && history.length > 0) {
            history.forEach(item => {
                appendAIMessage(item.sender, item.text, item.links || [], item.showTicketForm || false, false);
            });
            const lastBot = [...history].reverse().find(h => h.sender === 'bot');
            updateSuggestionChips(lastBot?.nextChips || DEFAULT_CHIPS);
        } else {
            renderWelcomeMessage();
        }
    }

    function renderWelcomeMessage() {
        const box = document.getElementById('giti-ai-messages');
        if (!box) return;
        const firstName = getActiveUserName();
        const greeting = firstName ? `👋 أهلاً بك يا **${firstName}** في **منظومة GITI التقنية**!` : `👋 أهلاً بك في **منظومة GITI التقنية**!`;

        box.innerHTML = '';
        const welcomeText = `${greeting}\nأنا مساعدك الذكي؛ أخبرني عن طبيعة عملك أو اسألني بأي أسلوب عن تطبيقات المنظومة (الفواتير، نقلة، Apex Shield، العمدة، PR3، EIDCO) وسأرشدك فوراً.`;
        const welcomeLinks = [
            { label: '📦 جميع التطبيقات', url: '#apps-ecosystem', external: false },
            { label: '📲 تطبيق الفواتير', url: 'https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2', external: true }
        ];
        appendAIMessage('bot', welcomeText, welcomeLinks, false, true, DEFAULT_CHIPS);
        updateSuggestionChips(DEFAULT_CHIPS);
    }

    window.clearGITIAssistantChat = function() {
        brainState.lastTopic = null;
        brainState.previousTopic = null;
        brainState.interactionCount = 0;
        saveBrainState();
        try { sessionStorage.removeItem(SESSION_CHAT_KEY); } catch (e) {}
        renderWelcomeMessage();
    };

    window.toggleGITIAssistant = function() {
        injectAssistantUI();
        const win = document.getElementById('giti-ai-window');
        if (!win) return;
        const isOpen = win.style.display === 'flex';
        win.style.display = isOpen ? 'none' : 'flex';
        if (!isOpen) {
            const input = document.getElementById('giti-ai-input');
            if (input) input.focus();
        }
    };

    function highlightTargetSection(hashUrl) {
        if (!hashUrl || !hashUrl.startsWith('#')) return;
        const target = document.querySelector(hashUrl);
        if (target) {
            target.classList.remove('giti-spotlight-active');
            void target.offsetWidth;
            target.classList.add('giti-spotlight-active');
        }
    }

    function formatBotText(text) {
        return escapeHtml(text)
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/`(.*?)`/g, '<code style="background:#f1f5f9;padding:1px 5px;border-radius:4px;color:#0b2238;">$1</code>')
            .replace(/\n/g, '<br>');
    }

    function appendAIMessage(sender, text, links = [], showTicketForm = false, persist = true, nextChips = null) {
        const box = document.getElementById('giti-ai-messages');
        if (!box) return;

        const msgDiv = document.createElement('div');
        msgDiv.className = `ai-msg ${sender === 'user' ? 'ai-msg-user' : 'ai-msg-bot'}`;
        msgDiv.innerHTML = sender === 'user' ? escapeHtml(text) : formatBotText(text);

        if (links && links.length > 0) {
            const linksWrap = document.createElement('div');
            linksWrap.className = 'ai-links-wrap';
            links.forEach(item => {
                const a = document.createElement('a');
                a.className = 'ai-action-link';
                const isHash = item.url && item.url.startsWith('#');
                const targetExists = isHash ? Boolean(document.querySelector(item.url)) : true;
                a.href = (isHash && !targetExists) ? `index.html${item.url}` : item.url;
                a.textContent = item.label;
                if (item.external) {
                    a.target = '_blank';
                    a.rel = 'noopener noreferrer';
                } else {
                    a.onclick = () => {
                        if (item.articleId && typeof window.openFullArticle === 'function') {
                            window.openFullArticle(item.articleId);
                        }
                        if (isHash && targetExists) {
                            highlightTargetSection(item.url);
                        }
                        if (window.innerWidth < 650) toggleGITIAssistant();
                    };
                }
                linksWrap.appendChild(a);
            });
            msgDiv.appendChild(linksWrap);
        }

        if (sender === 'bot' && showTicketForm) {
            const user = window.auth?.currentUser;
            const defaultName = user?.displayName || brainState.userName || '';
            const formHtml = `
                <form class="ai-inline-ticket" onsubmit="submitChatTicketToCloud(event, this)">
                    <input type="text" name="t_name" placeholder="اسمك الكريم" value="${escapeHtml(defaultName)}" required>
                    <textarea name="t_msg" rows="2" placeholder="اكتب رسالتك أو طلبك لإدارة GITI..." required></textarea>
                    <button type="submit">📨 إرسال مباشر للسحابة</button>
                </form>
            `;
            msgDiv.insertAdjacentHTML('beforeend', formHtml);
        }

        if (sender === 'bot' && 'speechSynthesis' in window) {
            const speakBtn = document.createElement('button');
            speakBtn.type = 'button';
            speakBtn.className = 'ai-speak-btn';
            speakBtn.innerHTML = '🔊 استمع';
            speakBtn.onclick = () => speakGITIText(text);
            msgDiv.appendChild(speakBtn);
        }

        box.appendChild(msgDiv);
        box.scrollTop = box.scrollHeight;

        if (persist) {
            saveMessageToSession({ sender, text, links, showTicketForm, nextChips });
        }
    }

    window.submitChatTicketToCloud = async function(e, formEl) {
        e.preventDefault();
        const nameVal = formEl.querySelector('[name="t_name"]').value.trim();
        const msgVal = formEl.querySelector('[name="t_msg"]').value.trim();
        const btn = formEl.querySelector('button');
        if (!nameVal || !msgVal) return;

        brainState.userName = nameVal;
        saveBrainState();

        btn.disabled = true;
        btn.textContent = '⏳ جاري الحفظ...';

        try {
            const addDocFn = window.firebaseModules?.addDoc || window.addDoc;
            const collectionFn = window.firebaseModules?.collection || window.collection;
            const serverTimestampFn = window.firebaseModules?.serverTimestamp || window.serverTimestamp;

            if (window.db && addDocFn && collectionFn) {
                await addDocFn(collectionFn(window.db, 'app_inquiries'), {
                    name: nameVal,
                    text: `[من مساعد AI]: ${msgVal}`,
                    timestamp: serverTimestampFn ? serverTimestampFn() : new Date()
                });
                formEl.innerHTML = `<div style="color:#15803d; font-weight:800; font-size:0.8rem;">✅ تم إرسال رسالتك وحفظها في السحابة بنجاح يا ${escapeHtml(nameVal)}!</div>`;
                showGitiToast('✅ تم إرسال رسالتك إلى إدارة GITI!', 'success');
            } else {
                throw new Error('offline');
            }
        } catch (err) {
            formEl.innerHTML = `<div style="color:#b45309; font-weight:800; font-size:0.8rem;">📌 تعذر الإرسال الآن لعدم توفر الشبكة؛ يمكنك المحاولة فور عودة الإنترنت.</div>`;
        }
    };

    function showTypingIndicator() {
        const box = document.getElementById('giti-ai-messages');
        if (!box) return null;
        const typingDiv = document.createElement('div');
        typingDiv.className = 'ai-msg ai-msg-bot';
        typingDiv.id = 'giti-ai-typing';
        typingDiv.innerHTML = `<div class="ai-typing-dots"><span></span><span></span><span></span></div>`;
        box.appendChild(typingDiv);
        box.scrollTop = box.scrollHeight;
        return typingDiv;
    }

    function extractUserInsights(rawText, normText) {
        const nameMatch = rawText.match(/(?:اسمي|أنا|انا)\s+([^\s،,.!؟]{2,15})/);
        const ignoredWords = ['عايز', 'محتاج', 'بدور', 'عندي', 'شغال', 'سائق', 'تاجر', 'بسال', 'ممكن', 'جاي', 'هنا'];
        if (nameMatch && !ignoredWords.includes(normalizeArabic(nameMatch[1]))) {
            brainState.userName = nameMatch[1];
        }

        if (normText.includes('محل') || normText.includes('سوبر ماركت') || normText.includes('ملابس') || normText.includes('مخزن') || normText.includes('كاشير')) {
            brainState.userActivity = 'retail';
        } else if (normText.includes('عربيه') || normText.includes('نقل') || normText.includes('شحن') || normText.includes('سائق') || normText.includes('اسطول')) {
            brainState.userActivity = 'logistics';
        } else if (normText.includes('علف') || normText.includes('اعلاف') || normText.includes('حبوب') || normText.includes('مزرعه') || normText.includes('طاحونه')) {
            brainState.userActivity = 'feed';
        } else if (normText.includes('شركه') || normText.includes('مؤسسه')) {
            brainState.userActivity = 'enterprise';
        }
        saveBrainState();
    }

    function setTopicMemory(newTopic) {
        if (newTopic && newTopic !== brainState.lastTopic) {
            brainState.previousTopic = brainState.lastTopic;
            brainState.lastTopic = newTopic;
            saveBrainState();
        }
    }

    function generateGITIResponse(rawQuestion) {
        brainState.interactionCount++;
        const q = normalizeArabic(rawQuestion);
        extractUserInsights(rawQuestion, q);
        const firstName = getActiveUserName() || 'صديقي';

        if (/^(اسمي|انا)\s+\S+$/.test(q) && brainState.userName) {
            return {
                text: `تشرفت بمعرفتك يا **${brainState.userName}**! 🤝\nأهلاً بك في منظومة GITI. كيف أقدر أساعدك اليوم؟ هل تبحث عن برنامج حسابات وفواتير، أم نظام شحن وإدارة أعمال؟`,
                links: [{ label: '📦 استكشف جميع التطبيقات', url: '#apps-ecosystem', external: false }],
                nextChips: ['📊 تطبيق الفواتير ERP', '🚚 منصة نقلة للشحن', '💡 انصحني بالأنسب لنشاطي']
            };
        }

        if (/^(السلام|سلام|اهلا|مرحبا|ازيك|عامل ايه|صباح|مساء|هاي|هلو)/.test(q)) {
            const greetings = [
                `أهلاً وسهلاً بك يا **${firstName}**! 🌹 منوّر منظومة GITI التقنية. أخبرني ما الذي يدور في ذهنك وسأساعدك فوراً.`,
                `مرحباً بك يا **${firstName}**! 🌟 يسعدني الحديث معك. هل تبحث عن تطبيق معين لإدارة عملك أم لديك استفسار تقني؟`
            ];
            return {
                text: greetings[brainState.interactionCount % greetings.length],
                links: [
                    { label: '📦 استكشف التطبيقات', url: '#apps-ecosystem', external: false },
                    { label: '📲 تطبيق GITI ERP', url: 'https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2', external: true }
                ],
                nextChips: ['💡 انصحني بالأنسب لنشاطي', '📊 تطبيق الفواتير ERP', '👨‍💻 عن المطور']
            };
        }

        if (/^(شكرا|تسلم|جزاك|بارك|ممتاز|تمام|رائع|باي|مع السلامه)/.test(q)) {
            return {
                text: `العفو يا **${firstName}**، هذا واجبي! 🌟 يسعدني دائماً خدمتك. إذا احتجت لأي استشارة أو رابط في أي وقت أنا موجود هنا.`,
                links: [],
                nextChips: DEFAULT_CHIPS
            };
        }

        if (q.includes('انت مين') || q.includes('من انت') || q.includes('ذكاء اصطناعي') || q.includes('انسان') || q.includes('بشري') || q.includes('بتفهم')) {
            return {
                text: `أنا **مساعد منظومة GITI الذكي**، تم تطويري بواسطة المهندس **كرم حمدي عبدالعظيم (`karam.apk`)** لأكون دليلك الشخصي داخل المنظومة.\nأفهم احتياجات عملك، أتذكر سياق حديثنا، وأربطك مباشرة بالتطبيق أو الأداة المناسبة لك في ثوانٍ!`,
                links: [{ label: '👨‍💻 تعرّف على المطور', url: '#developer-profile', external: false }],
                nextChips: ['💡 انصحني بالأنسب لنشاطي', '📱 كل التطبيقات', '📩 إرسال طلب للإدارة']
            };
        }

        if (q.includes('الفرق') || q.includes('مقارنه') || q.includes('ايهما افضل') || q.includes('احسن')) {
            if ((q.includes('erp') || q.includes('فواتير') || brainState.lastTopic === 'erp') && (q.includes('eidco') || q.includes('ايديكو') || brainState.lastTopic === 'eidco')) {
                return {
                    text: '⚖️ **الفرق بين GITI ERP و EIDCO Business OS:**\n• **GITI ERP:** تطبيق أندرويد وويب خفيف وسريع موجه للمتاجر والمحلات والتجار لإصدار الفواتير (A5/PDF) وحسابات العملاء والمخازن **بدون إنترنت**.\n• **EIDCO Business OS:** نظام تشغيل سحابي متكامل للشركات والمؤسسات للتحكم في الخزينة وحركة التوريدات والمخازن الكبيرة من أي متصفح.\n💡 *يمكنك استخدام الاثنين معاً حسب حجم عملك!*',
                    links: [
                        { label: '📲 حمّل GITI ERP', url: 'https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2', external: true },
                        { label: '🌐 افتح EIDCO OS', url: 'https://karamegy.github.io/Nal/', external: true }
                    ],
                    nextChips: ['🧮 احسب 500 فاتورة', '🖨️ تطبيق الطباعة PR3', '📱 كل التطبيقات']
                };
            }
        }

        if (q.includes('مشكله') || q.includes('مش شغال') || q.includes('عطل') || q.includes('خطا') || q.includes('بايظ') || q.includes('مفقود') || q.includes('ضاع')) {
            return {
                text: `لا تقلق أبداً يا **${firstName}**، نحن هنا لحل أي عقبة تواجهك! 🛠️\n• إذا كنت تستخدم **GITI ERP** وغيرت هاتفك، يمكنك استعادة بياناتك فوراً عبر **زر السحابة** بنفس حساب جوجل.\n• وإذا كانت لديك مشكلة محددة، اكتبها في النموذج بالأسفل وسيتابعها المطور شخصياً:`,
                links: [{ label: '🔒 قسم الدعم والأمان', url: 'tork.html', external: false }],
                showTicketForm: true,
                nextChips: ['☁️ كيف أستعيد نسختي الاحتياطية؟', '📱 كل التطبيقات']
            };
        }

        const numMatch = q.match(/(\d+)/);
        if (numMatch && (q.includes('احسب') || q.includes('فاتور') || q.includes('معامل') || q.includes('توفير') || q.includes('عملي'))) {
            const count = parseInt(numMatch[1], 10);
            if (count > 0) {
                setTopicMemory('erp');
                const savedHours = Math.round((count * 3) / 60);
                const savedMoney = Math.round(count * 4.5);
                return {
                    text: `🧮 **تحليل التوفير الشهري لـ ${count.toLocaleString('ar-EG')} معاملة يا ${firstName}:**\n• ⏱️ ستوفر حوالي **${savedHours} ساعة عمل** من الإدخال اليدوي.\n• 💰 ستحمي نشاطك من أخطاء الفواتير والهدر بقيمة تقديرية **${savedMoney.toLocaleString('ar-EG')} ج.م** شهرياً مع **GITI ERP**.`,
                    links: [
                        { label: '📲 حمّل GITI ERP مجاناً', url: 'https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2', external: true }
                    ],
                    nextChips: ['🖨️ طابعة بلوتوث للفواتير', '🔄 الفرق بين ERP و EIDCO', '📱 كل التطبيقات']
                };
            }
        }

        if (q.includes('تنصح') || q.includes('انسب') || q.includes('محتار') || q.includes('ابدا بايه') || (q.includes('عندي') && brainState.userActivity)) {
            if (brainState.userActivity === 'logistics') {
                setTopicMemory('na2la');
                return {
                    text: `🚚 بناءً على عملك في **النقل واللوجستيات** يا **${firstName}**، أنصحك بـ:\n1. **منصة نقلة (Na2la):** لإدارة الرحلات والشحنات والأسطول.\n2. **GITI ERP:** لتسجيل حسابات العملاء ومصاريف التشغيل والرحلات بدون إنترنت.`,
                    links: [
                        { label: '🚚 افتح منصة نقلة', url: 'https://karamegy.github.io/Na2la/', external: true },
                        { label: '📊 تطبيق GITI ERP', url: 'https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2', external: true }
                    ],
                    nextChips: ['🖨️ طباعة بوليصة شحن PR3', '📱 كل التطبيقات']
                };
            }
            if (brainState.userActivity === 'feed') {
                setTopicMemory('omda');
                return {
                    text: `🌾 بما أن نشاطك مرتبط بـ **الأعلاف والحبوب** يا **${firstName}**، أنصحك بـ:\n1. **منصة العمدة للأعلاف:** لمتابعة توريدات الذرة الصفراء والردة والتبن والأعلاف.\n2. **GITI ERP:** لإصدار فواتير التجار والمزارع ومتابعة الآجل والخزينة.`,
                    links: [
                        { label: '🌾 دخول منصة العمدة', url: 'https://karamegy.github.io/el-omda-app/', external: true },
                        { label: '📊 تطبيق GITI ERP', url: 'https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2', external: true }
                    ],
                    nextChips: ['🚚 شحن البضائع عبر نقلة', '📱 كل التطبيقات']
                };
            }
            setTopicMemory('erp');
            return {
                text: `💡 **ترشيحي الذكي لك يا ${firstName}:**\nابدأ بتطبيق **GITI ERP** على هاتفك لإدارة المبيعات والمخازن وحسابات العملاء بدون إنترنت، وإذا كنت تطبع إيصالات للعملاء أضف معه **PR3 Studio Pro** للطباعة الحرارية بالبلوتوث.`,
                links: [
                    { label: '📊 تطبيق GITI ERP', url: 'https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2', external: true },
                    { label: '🖨️ تطبيق PR3 للطباعة', url: 'https://karamegy.github.io/Pr3/', external: true }
                ],
                nextChips: ['🧮 احسب 500 فاتورة', '🔄 الفرق بين ERP و EIDCO', '📱 كل التطبيقات']
            };
        }

        if (q.includes('بكام') || q.includes('سعر') || q.includes('مجاني') || q.includes('مجان') || q.includes('اشتراك') || q.includes('فلوس')) {
            return {
                text: `💎 **بشرى سارة يا ${firstName}: جميع تطبيقات منظومة GITI متاحة مجاناً!**\nيمكنك تحميل **GITI ERP للفواتير والحسابات** مباشرة من متجر Google Play مجاناً والعمل عليه بدون إنترنت وبدون أي رسوم خفية.`,
                links: [
                    { label: '📲 تثبيت التطبيق مجاناً', url: 'https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2', external: true }
                ],
                nextChips: ['📊 مميزات GITI ERP', '📱 كل التطبيقات']
            };
        }

        let bestMatch = null;
        let maxScore = 0;

        for (const item of GITI_KNOWLEDGE_BASE) {
            let score = 0;
            for (const kw of item.keywords) {
                const normKw = normalizeArabic(kw);
                if (q.includes(normKw)) {
                    score += normKw.length * 2;
                }
            }
            if (score > maxScore) {
                maxScore = score;
                bestMatch = item;
            }
        }

        if (bestMatch && maxScore > 0) {
            setTopicMemory(bestMatch.topic);
            return {
                text: bestMatch.answer,
                links: bestMatch.links,
                showTicketForm: bestMatch.showTicketForm || false,
                nextChips: bestMatch.nextChips || DEFAULT_CHIPS
            };
        }

        if (brainState.lastTopic && (q.includes('تحميل') || q.includes('احمل') || q.includes('رابط') || q.includes('لينك') || q.includes('افتح') || q.includes('مميزات') || q.includes('تفاصيل') || q.includes('اكتر') || q.includes('ازاي'))) {
            const contextItem = GITI_KNOWLEDGE_BASE.find(i => i.topic === brainState.lastTopic);
            if (contextItem) {
                return {
                    text: `إليك التفاصيل والروابط المباشرة لـ **${contextItem.title}** كما طلبت يا **${firstName}**:\n${contextItem.answer}`,
                    links: contextItem.links,
                    nextChips: contextItem.nextChips || DEFAULT_CHIPS
                };
            }
        }

        if (typeof articlesDatabase === 'object' && articlesDatabase !== null) {
            const words = q.split(/\s+/).filter(w => w.length > 2);
            for (const [id, art] of Object.entries(articlesDatabase)) {
                const fullText = normalizeArabic(`${art.title} ${art.content}`);
                if (words.some(w => fullText.includes(w))) {
                    const snippet = (art.content || '').substring(0, 140) + '...';
                    return {
                        text: `📰 وجدت لك مقالاً تقنياً في المنظومة بعنوان **"${art.title}"**:\n${snippet}`,
                        links: [{ label: '📖 قراءة المقال كاملاً', url: '#articles-container', articleId: id, external: false }],
                        nextChips: DEFAULT_CHIPS
                    };
                }
            }
        }

        return {
            text: `سؤال رائع يا **${firstName}**! 🤔 أستطيع مساعدتك فوراً في أي تطبيق من تطبيقات **منظومة GITI**، أو يمكنك كتابة رسالتك في النموذج بالأسفل لإرسالها مباشرة إلى فريق الدعم والمطور:`,
            links: [
                { label: '📊 تطبيق الفواتير ERP', url: 'https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2', external: true },
                { label: '📦 كل تطبيقات المنظومة', url: '#apps-ecosystem', external: false }
            ],
            showTicketForm: true,
            nextChips: ['📱 كل التطبيقات', '💡 انصحني بالأنسب لنشاطي', '👨‍💻 عن المطور']
        };
    }

    window.askGITIAssistant = function(promptText) {
        if (!promptText || !promptText.trim()) return;
        appendAIMessage('user', promptText, [], false, true);
        const typingEl = showTypingIndicator();

        const delay = Math.min(280 + promptText.length * 8, 650);
        setTimeout(() => {
            if (typingEl) typingEl.remove();
            const reply = generateGITIResponse(promptText);
            appendAIMessage('bot', reply.text, reply.links, reply.showTicketForm || false, true, reply.nextChips);
            updateSuggestionChips(reply.nextChips);
        }, delay);
    };

    window.handleGITIAssistantSubmit = function(e) {
        e.preventDefault();
        const input = document.getElementById('giti-ai-input');
        if (!input) return;
        const val = input.value.trim();
        if (!val) return;
        input.value = '';
        askGITIAssistant(val);
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', injectAssistantUI);
    } else {
        injectAssistantUI();
    }
})();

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

    // 2. ضمان استجابة زر القائمة الرئيسية وجميع الأزرار وأيقونة البوت الذكي
    function bindUnfrozenButtons() {
        const menuBtns = document.querySelectorAll('[onclick*="toggleSidebar"], .menu-btn, .menu-toggle-btn, #menuToggle');
        menuBtns.forEach(btn => {
            btn.style.userSelect = 'none';
            btn.style.webkitUserSelect = 'none';
            btn.style.touchAction = 'manipulation';
            btn.style.cursor = 'pointer';
            btn.style.pointerEvents = 'auto';
        });

        const { overlay } = getSidebarElements();
        if (overlay && !overlay.classList.contains('active')) {
            overlay.style.pointerEvents = 'none';
        }

        if (!document.getElementById('giti-ai-fab') && typeof window.ensureAssistantMounted === 'function') {
            window.ensureAssistantMounted();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindUnfrozenButtons);
    } else {
        bindUnfrozenButtons();
    }

    // 3. دوال احتياطية لتسجيل الدخول والخروج أثناء تحميل وحدة Firebase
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
