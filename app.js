// GITI Tech Engine - Unified Firestore Integration, Offline-First Cache, Canvas Generator & Security Tools

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function toggleSidebar() {
    const drawer = document.getElementById('sideDrawer');
    const overlay = document.getElementById('sidebarOverlay');
    if (drawer && overlay) {
        drawer.classList.toggle('open');
        overlay.classList.toggle('active');
    }
}

let articlesDatabase = {};
let currentActiveArticleId = null;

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

document.addEventListener('DOMContentLoaded', () => {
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

        const drawer = document.getElementById('sideDrawer');
        if (drawer && drawer.classList.contains('open')) toggleSidebar();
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
};

// --- عرض المقالات في الواجهة (يدعم البيانات السحابية والكاش المحلي) ---
function renderArticlesFeed(container) {
    const ids = Object.keys(articlesDatabase);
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
                        <button onclick="openFullArticle('${escapeHtml(id)}')" class="submit-btn" style="width: auto; padding: 8px 18px; font-size: 0.85rem;">قراءة المقال كاملاً</button>
                        <button onclick="toggleBookmark('${escapeHtml(id)}')" style="background: #f1f5f9; border: 1px solid #cbd5e1; padding: 8px 12px; border-radius: 6px; cursor: pointer; font-weight: 700;" title="حفظ المقال">🔖 حفظ</button>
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

    // تحميل النسخة المخبأة محلياً فوراً لتسريع العرض والعمل بدون إنترنت
    try {
        const cached = JSON.parse(localStorage.getItem('giti_cached_articles') || 'null');
        if (cached && Object.keys(cached).length > 0) {
            articlesDatabase = cached;
            renderArticlesFeed(container);
        }
    } catch (e) { /* تجاهل أخطاء التخزين المحلي */ }

    if (!window.db) {
        if (articlesRetryCount < 12) {
            articlesRetryCount++;
            setTimeout(initDynamicArticles, 500);
        }
        return;
    }

    try {
        const getDocsFn = window.firebaseModules?.getDocs || window.getDocs;
        const collectionFn = window.firebaseModules?.collection || window.collection;
        const querySnapshot = await getDocsFn(collectionFn(window.db, "articles"));
        
        articlesDatabase = {};

        querySnapshot.forEach((docSnap) => {
            const data = docSnap.data();
            const id = docSnap.id;
            
            articlesDatabase[id] = {
                title: data.title || 'بدون عنوان',
                category: data.category || 'عام',
                date: data.createdAt?.seconds ? new Date(data.createdAt.seconds * 1000).toLocaleDateString('ar-EG') : "حديثاً",
                content: data.content || '',
                imageUrl: data.imageUrl || ""
            };
        });

        try {
            localStorage.setItem('giti_cached_articles', JSON.stringify(articlesDatabase));
        } catch (e) { /* تجاهل امتلاء التخزين المحلي */ }

        renderArticlesFeed(container);
    } catch (err) {
        console.error("Error loading articles:", err);
        if (Object.keys(articlesDatabase).length === 0) {
            container.innerHTML = "<p style='color: #dc2626; text-align: center; padding: 20px; background: #fff; border-radius: 8px;'>تعسّر تحميل المقالات السحابية. تحقق من اتصال الإنترنت.</p>";
        }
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
    currentActiveArticleId = null;
};

window.toggleBookmark = function(id) {
    let bookmarks = JSON.parse(localStorage.getItem('giti_bookmarks')) || [];
    if (bookmarks.includes(id)) {
        bookmarks = bookmarks.filter(b => b !== id);
        alert('📌 تم إزالة المقال من المحفوظات.');
    } else {
        bookmarks.push(id);
        alert('🔖 تم حفظ المقال بنجاح!');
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
            items += `<li><a href="#" onclick="closeUserProfile(); openFullArticle('${escapeHtml(id)}'); return false;" style="color: var(--gov-blue-dark); font-weight:700; text-decoration: none;">${escapeHtml(articlesDatabase[id].title)}</a></li>`;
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
};

window.addCommentToFirebase = async function(e) {
    e.preventDefault();
    if (!window.db || !currentActiveArticleId) return;

    const user = window.auth?.currentUser;
    if (!user) {
        alert("⚠️ يجب تسجيل الدخول بحساب جوجل أولاً من أعلى الصفحة لإضافة تعليق!");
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
        alert('✅ تم إرسال تعليقك بنجاح!');
    } catch (err) {
        alert('❌ حدث خطأ أثناء إرسال التعليق: ' + err.message);
    }
};

function loadFirebaseComments(articleId) {
    const commentsList = document.getElementById('comments-list');
    if (!commentsList) return;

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
        
        onSnapshotFn(q, (snapshot) => {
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
        } else {
            throw new Error("قاعدة بيانات فايربيس غير متصلة.");
        }
    } catch (error) {
        console.error("Firebase Sync Error:", error);
        alert("❌ فشل الحفظ في قاعدة البيانات: " + error.message);
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'إرسال الطلب إلى فريق GITI';
        }
    }
};

function injectProfileModalHTML() {
    if (document.getElementById('user-profile-modal')) return;
    const modalHTML = `
        <div id="user-profile-modal" style="display: none; position: fixed; inset: 0; background: rgba(11, 34, 56, 0.85); backdrop-filter: blur(5px); z-index: 10000; overflow-y: auto; padding: 20px;">
            <div class="card" style="max-width: 600px; margin: 50px auto; position: relative; padding: 30px; border-top: 5px solid var(--gov-gold); text-align: center;">
                <button onclick="closeUserProfile()" style="position: absolute; top: 15px; left: 15px; background: var(--primary-red); color: #fff; border: none; padding: 6px 14px; border-radius: 6px; cursor: pointer; font-weight: bold;">✕ إغلاق</button>
                <img id="profile-avatar" src="logo.png" alt="صورة العضو" style="width: 90px; height: 90px; border-radius: 50%; object-fit: cover; border: 3px solid var(--gov-gold); margin-bottom: 15px;">
                <h3 id="profile-name" style="color: var(--gov-blue-dark); font-size: 1.4rem; font-weight: 900; margin-bottom: 5px;">اسم العضو</h3>
                <p id="profile-email" style="color: #64748b; font-size: 0.9rem; margin-bottom: 20px;">email@example.com</p>
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; text-align: right; margin-bottom: 20px;">
                    <h4 style="color: var(--gov-blue-dark); font-size: 1rem; font-weight: 800; margin-bottom: 10px;"><i class="fa-solid fa-bookmark" style="color: var(--gov-gold);"></i> مقالاتك المحفوظة:</h4>
                    <div id="profile-bookmarks-list" style="font-size: 0.88rem; color: #475569;">لا توجد مقالات محفوظة.</div>
                </div>
                <button onclick="logoutUser()" class="submit-btn" style="background: var(--primary-red); width: auto; padding: 10px 25px;">تسجيل الخروج</button>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

window.openUserProfile = function() {
    const user = window.auth?.currentUser;
    if (!user) {
        alert("⚠️ يرجى تسجيل الدخول أولاً لعرض الملف الشخصي.");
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

async function incrementAndFetchPageReads() {
    const pageReadsEl = document.getElementById('pageReadsCounter');
    if (!pageReadsEl) return;

    if (!window.db || !window.firebaseModules) {
        pageReadsEl.innerText = "4,120+";
        return;
    }

    try {
        const { doc, getDoc, setDoc, updateDoc, runTransaction } = window.firebaseModules;
        const statsRef = doc(window.db, 'site_metrics', 'apps_page_views');
        
        if (typeof runTransaction === 'function') {
            await runTransaction(window.db, async (transaction) => {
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
        } else if (typeof getDoc === 'function') {
            const docSnap = await getDoc(statsRef);
            let newViews = 4120;
            if (docSnap.exists()) {
                newViews = (docSnap.data().views || 4120) + 1;
                if (typeof updateDoc === 'function') await updateDoc(statsRef, { views: newViews });
            } else if (typeof setDoc === 'function') {
                await setDoc(statsRef, { views: newViews });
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
        alert('قاعدة البيانات غير متصلة حالياً.');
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
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then((reg) => console.log('✅ تم تسجيل الـ ServiceWorker بنجاح: ', reg.scope))
            .catch((err) => console.log('❌ فشل تسجيل الـ ServiceWorker: ', err));
    });
}

// ==========================================
// نافذة عرض تفاصيل الشهادات الرسمية المعتمدة من Google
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
// 🤖 مساعد الذكاء الاصطناعي المتكامل لمنظومة GITI (GITI Smart AI Assistant)
// ==========================================
(function initGITIAssistant() {
    const GITI_KNOWLEDGE_BASE = [
        {
            keywords: ['فواتير', 'حسابات', 'مخازن', 'erp', 'مبيعات', 'مشتريات', 'a5', 'pdf', 'جوجل بلاي', 'google play', 'تطبيق الفواتير', 'ton2'],
            answer: '📊 **تطبيق GITI ERP - الفواتير والحسابات:**\nنظام مجاني متكامل لإدارة المبيعات والمشتريات والمخازن وحسابات العملاء والموردين. يعمل **بدون إنترنت (Offline-First)** مع مزامنة سحابية آمنة عبر Firebase UID، ويدعم تصدير فواتير A5 وPDF.',
            links: [
                { label: '📲 تثبيت من Google Play', url: 'https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2', external: true },
                { label: '📜 سياسة الخصوصية', url: 'https://karamegy.github.io/7esabat/privacy.html', external: true }
            ]
        },
        {
            keywords: ['eidco', 'ايديكو', 'خزينة', 'مؤسسات', 'nal'],
            answer: '💼 **منصة EIDCO Business OS:**\nنظام إدارة المؤسسات للتحكم بالخزينة، حركة المخازن الفورية، وفواتير المشتريات والمبيعات عبر السحابة.',
            links: [
                { label: '🌐 فتح منصة EIDCO', url: 'https://karamegy.github.io/Nal/', external: true }
            ]
        },
        {
            keywords: ['apex', 'shield', 'vpn', 'ايبكس', 'أيبكس', 'حماية', 'تشفير', 'شبكات', 'امان', 'أمان'],
            answer: '🛡️ **تطبيق أيبكس شيلد إيه آي (Apex Shield AI):**\nتطبيق متخصص في حماية البيانات وتشفير الاتصال وفحص أمان الشبكات لحماية خصوصيتك وأنشطتك الرقمية.',
            links: [
                { label: '🔒 تشغيل Apex Shield AI', url: 'https://karamegy.github.io/Vpn/', external: true },
                { label: '🛡️ قسم الأمان والأدوات', url: 'tork.html', external: false }
            ]
        },
        {
            keywords: ['نقلة', 'na2la', 'شحن', 'لوجستي', 'نقل', 'اساطيل', 'أساطيل', 'عربيات', 'سيارات'],
            answer: '🚚 **منصة نقلة (Na2la) - أسطورة الطريق:**\nمنصة متخصصة في إدارة أساطيل نقل البضائع والشحن اللوجستي وتتبع الرحلات والشحنات التجارية في مصر.',
            links: [
                { label: '🚚 تصفح منصة نقلة', url: 'https://karamegy.github.io/Na2la/', external: true }
            ]
        },
        {
            keywords: ['العمدة', 'علافة', 'اعلاف', 'أعلاف', 'حبوب', 'طاحونة', 'omda'],
            answer: '🌾 **منصة العمدة للأعلاف والحبوب:**\nمنصة سحابية متخصصة لطلبات الأعلاف والحبوب ومتابعة الشحنات وتوزيع التوريدات التجارية.',
            links: [
                { label: '🌾 دخول منصة العمدة', url: 'https://karamegy.github.io/el-omda-app/', external: true }
            ]
        },
        {
            keywords: ['pr3', 'طباعة', 'طابعة', 'حرارية', 'بلوتوث', 'intermec', 'ايصال', 'إيصال'],
            answer: '🖨️ **تطبيق PR3 Studio Pro:**\nتطبيق احترافي للطباعة الحرارية السريعة عبر البلوتوث (باللغة العربية ومتعددة اللغات) لطابعات Intermec PR3 و PR2 المحمولة.',
            links: [
                { label: '🖨️ فتح PR3 Studio Pro', url: 'https://karamegy.github.io/Pr3/', external: true }
            ]
        },
        {
            keywords: ['لعبة', 'السيما', 'الفضاء', 'العاب', 'ألعاب', 'ترفيه', 'giti'],
            answer: '🎮 **مكتبة ألعاب السيما والفضاء:**\nلعبة آركيد فضائية تفاعلية تعتمد الرسوميات المتجهة (SVG) لتقديم تجربة لعب خفيفة وسريعة مباشرة من المتصفح.',
            links: [
                { label: '🎮 العب الآن مباشرة', url: 'https://karamegy.github.io/giti/', external: true }
            ]
        },
        {
            keywords: ['مطور', 'كرم', 'عجاج', 'مؤسس', 'شهادات', 'شهادة', 'مرشد', 'ignite', 'karam'],
            answer: '👨‍💻 **المؤسس والمطور: كرم حمدي عبدالعظيم محمود عجاج (`karam.apk`):**\nمؤسس ومطور منظومة GITI التقنية في شبرامنت، الجيزة، مصر.\n• حاصل على شهادة **Google Play Academy Ignite** (رقم `194308580`).\n• حاصل على شهادة **أساسيات التسويق الرقمي من Google** (رقم `BH3 UNS EE5`).\n• **مرشد محلي معتمد من Google (المستوى 7)** بأكثر من 2.1 مليون مشاهدة و6,500 مساهمة.',
            links: [
                { label: '🏅 الملف المهني والشهادات', url: '#developer-profile', external: false },
                { label: '📲 صفحة المطور على Google Play', url: 'https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2', external: true }
            ]
        },
        {
            keywords: ['فايربيس', 'firebase', 'سحابة', 'استضافة', 'uid', 'خصوصية', 'بيانات', 'انترنت', 'إنترنت', 'offline'],
            answer: '☁️ **العمارة السحابية والأمان (Offline-First & Firebase UID):**\nتعمل تطبيقات منظومة GITI بدون الحاجة لاتصال دائم بالإنترنت (Zero-Server)، وتعتمد على قواعد بيانات **Google Cloud & Firebase** مع عزل كامل للبيانات عبر المعرف الفريد المشفر للمستخدم (`request.auth.uid`).',
            links: [
                { label: '🔒 سياسة الخصوصية', url: 'privacy.html', external: false },
                { label: 'ℹ️ عن المنظومة', url: 'about.html', external: false }
            ]
        },
        {
            keywords: ['حاسبة', 'توفير', 'احسب', 'تكلفة', 'هدر'],
            answer: '🧮 **الحاسبة الذكية لتوفير GITI ERP:**\nيمكنك حساب عدد الساعات والأموال التي يوفرها نظام الفواتير لمتجرك أو شركتك شهرياً مباشرة من أداة الحاسبة في الصفحة الرئيسية.',
            links: [
                { label: '🧮 انتقل للحاسبة الآن', url: '#tools-section', external: false }
            ]
        },
        {
            keywords: ['تواصل', 'اتصل', 'دعم', 'بريد', 'ايميل', 'إيميل', 'رسالة', 'مشكلة', 'منتدى'],
            answer: '📩 **التواصل والدعم الفني:**\nيمكنك مراسلة فريق منظومة GITI مباشرة عبر صفحة التواصل السحابية أو المشاركة في منتدى التكنولوجيا.',
            links: [
                { label: '✉️ صفحة اتصل بنا', url: 'contact.html', external: false },
                { label: '🇪🇬 منتدى التكنولوجيا', url: 'montda.html', external: false }
            ]
        },
        {
            keywords: ['كل التطبيقات', 'التطبيقات', 'المنصات', 'الروابط', 'دليل', 'خدمات', 'ماذا تقدم'],
            answer: '🚀 **تضم منظومة GITI التقنية 7 تطبيقات ومنصات متكاملة:**\n1. **GITI ERP** للفواتير والحسابات.\n2. **EIDCO Business OS** لإدارة المؤسسات.\n3. **Apex Shield AI** للأمان والتشفير.\n4. **نقلة (Na2la)** للشحن واللوجستيات.\n5. **منصة العمدة** للأعلاف والحبوب.\n6. **PR3 Studio Pro** للطباعة الحرارية.\n7. **لعبة السيما والفضاء**.',
            links: [
                { label: '📦 استكشف جميع التطبيقات', url: '#apps-ecosystem', external: false },
                { label: '🗂️ دليل التطبيقات الكامل', url: 'apps.html', external: false }
            ]
        }
    ];

    function injectAssistantUI() {
        if (document.getElementById('giti-ai-widget')) return;

        const style = document.createElement('style');
        style.textContent = `
            #giti-ai-fab {
                position: fixed;
                bottom: 22px;
                right: 22px;
                z-index: 9990;
                background: linear-gradient(135deg, #0b2238, #1e3a8a);
                color: #fff;
                border: 2px solid #d4af37;
                border-radius: 50px;
                padding: 11px 18px;
                font-family: 'Cairo', sans-serif;
                font-weight: 800;
                font-size: 0.9rem;
                cursor: pointer;
                box-shadow: 0 8px 24px rgba(11, 34, 56, 0.35);
                display: flex;
                align-items: center;
                gap: 8px;
                transition: transform 0.2s ease, box-shadow 0.2s ease;
            }
            #giti-ai-fab:hover {
                transform: translateY(-3px);
                box-shadow: 0 12px 28px rgba(11, 34, 56, 0.45);
            }
            #giti-ai-fab .ai-pulse {
                width: 10px;
                height: 10px;
                background: #10b981;
                border-radius: 50%;
                box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.3);
            }
            #giti-ai-window {
                display: none;
                position: fixed;
                bottom: 82px;
                right: 22px;
                width: 365px;
                max-width: calc(100vw - 32px);
                height: 500px;
                max-height: calc(100vh - 110px);
                background: #ffffff;
                border-radius: 14px;
                border: 1px solid #cbd5e1;
                border-top: 4px solid #d4af37;
                box-shadow: 0 18px 45px rgba(11, 34, 56, 0.28);
                z-index: 9995;
                flex-direction: column;
                overflow: hidden;
                font-family: 'Cairo', sans-serif;
                direction: rtl;
            }
            .giti-ai-header {
                background: linear-gradient(135deg, #0b2238, #163659);
                color: #fff;
                padding: 13px 16px;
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
            }
            .ai-msg {
                max-width: 88%;
                padding: 10px 13px;
                border-radius: 12px;
                font-size: 0.86rem;
                line-height: 1.65;
                word-wrap: break-word;
            }
            .ai-msg-bot {
                background: #ffffff;
                color: #1e293b;
                border: 1px solid #e2e8f0;
                border-right: 3px solid #d4af37;
                align-self: flex-start;
            }
            .ai-msg-user {
                background: #0b2238;
                color: #ffffff;
                align-self: flex-end;
            }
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
                transition: background 0.15s;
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
            }
            .ai-chip:hover {
                border-color: #d4af37;
                background: #fffbeb;
            }
            .giti-ai-input-bar {
                display: flex;
                padding: 10px;
                background: #fff;
                border-top: 1px solid #e2e8f0;
                gap: 6px;
            }
            .giti-ai-input-bar input {
                flex: 1;
                border: 1px solid #cbd5e1;
                border-radius: 8px;
                padding: 8px 12px;
                font-family: 'Cairo', sans-serif;
                font-size: 0.85rem;
                outline: none;
            }
            .giti-ai-input-bar button {
                background: #0b2238;
                color: #d4af37;
                border: none;
                border-radius: 8px;
                padding: 0 14px;
                font-weight: 800;
                cursor: pointer;
                font-family: 'Cairo', sans-serif;
            }
        `;
        document.head.appendChild(style);

        const widgetHTML = `
            <div id="giti-ai-widget">
                <button id="giti-ai-fab" onclick="toggleGITIAssistant()" aria-label="مساعد منظومة GITI الذكي">
                    <span class="ai-pulse"></span>
                    <i class="fa-solid fa-robot" style="color: #d4af37;"></i>
                    <span>مساعد GITI الذكي</span>
                </button>

                <div id="giti-ai-window" role="dialog" aria-label="محادثة مساعد منظومة GITI">
                    <div class="giti-ai-header">
                        <div style="display:flex; align-items:center; gap:9px;">
                            <img src="logo.png" alt="GITI AI" style="width:32px; height:32px; border-radius:50%; border:1px solid #d4af37;">
                            <div>
                                <div style="font-weight:900; font-size:0.92rem;">مساعد منظومة GITI الذكي</div>
                                <div style="font-size:0.72rem; color:#cbd5e1;">متصل بجميع تطبيقات وروابط المنظومة</div>
                            </div>
                        </div>
                        <button onclick="toggleGITIAssistant()" style="background:transparent; border:none; color:#fff; font-size:1.1rem; cursor:pointer;">✕</button>
                    </div>

                    <div id="giti-ai-messages" class="giti-ai-messages">
                        <div class="ai-msg ai-msg-bot">
                            👋 أهلاً بك في <strong>منظومة GITI التقنية</strong>!<br>
                            أنا مساعدك الذكي؛ اسألني عن أي تطبيق في المنظومة (الفواتير، نقلة، Apex Shield، العمدة، PR3، EIDCO) أو عن المطور والشهادات وسأوجهك للرابط مباشرة.
                            <div class="ai-links-wrap">
                                <a href="#apps-ecosystem" onclick="toggleGITIAssistant()" class="ai-action-link">📦 جميع التطبيقات</a>
                                <a href="https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2" target="_blank" rel="noopener noreferrer" class="ai-action-link">📲 تطبيق الفواتير</a>
                            </div>
                        </div>
                    </div>

                    <div class="giti-ai-suggestions">
                        <button class="ai-chip" onclick="askGITIAssistant('ما هي تطبيقات المنظومة؟')">📱 كل التطبيقات</button>
                        <button class="ai-chip" onclick="askGITIAssistant('تطبيق الفواتير GITI ERP')">📊 الفواتير ERP</button>
                        <button class="ai-chip" onclick="askGITIAssistant('من هو المطور كرم عجاج؟')">👨‍💻 عن المطور</button>
                        <button class="ai-chip" onclick="askGITIAssistant('منصة نقلة للشحن')">🚚 منصة نقلة</button>
                        <button class="ai-chip" onclick="askGITIAssistant('كيف أتواصل معكم؟')">✉️ تواصل معنا</button>
                    </div>

                    <form class="giti-ai-input-bar" onsubmit="handleGITIAssistantSubmit(event)">
                        <input type="text" id="giti-ai-input" placeholder="اكتب سؤالك عن المنظومة هنا..." autocomplete="off">
                        <button type="submit" aria-label="إرسال"><i class="fa-solid fa-paper-plane"></i></button>
                    </form>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', widgetHTML);
    }

    window.toggleGITIAssistant = function() {
        const win = document.getElementById('giti-ai-window');
        if (!win) return;
        const isOpen = win.style.display === 'flex';
        win.style.display = isOpen ? 'none' : 'flex';
        if (!isOpen) {
            const input = document.getElementById('giti-ai-input');
            if (input) input.focus();
        }
    };

    function formatBotText(text) {
        return escapeHtml(text)
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/`(.*?)`/g, '<code style="background:#f1f5f9;padding:1px 4px;border-radius:4px;">$1</code>')
            .replace(/\n/g, '<br>');
    }

    function appendAIMessage(sender, text, links = []) {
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
                a.href = item.url;
                a.textContent = item.label;
                if (item.external) {
                    a.target = '_blank';
                    a.rel = 'noopener noreferrer';
                } else {
                    a.onclick = () => {
                        if (item.articleId && typeof window.openFullArticle === 'function') {
                            window.openFullArticle(item.articleId);
                        }
                        if (window.innerWidth < 600) toggleGITIAssistant();
                    };
                }
                linksWrap.appendChild(a);
            });
            msgDiv.appendChild(linksWrap);
        }

        box.appendChild(msgDiv);
        box.scrollTop = box.scrollHeight;
    }

    function generateGITIResponse(question) {
        const q = question.toLowerCase().trim();

        // 1. البحث في قاعدة معرفة المنظومة والتطبيقات
        let bestMatch = null;
        let maxScore = 0;

        for (const item of GITI_KNOWLEDGE_BASE) {
            let score = 0;
            for (const kw of item.keywords) {
                if (q.includes(kw)) score += kw.length;
            }
            if (score > maxScore) {
                maxScore = score;
                bestMatch = item;
            }
        }

        if (bestMatch && maxScore > 0) {
            return { text: bestMatch.answer, links: bestMatch.links };
        }

        // 2. البحث الذكي داخل المقالات السحابية المحمّلة من Firebase
        if (typeof articlesDatabase === 'object' && articlesDatabase !== null) {
            const words = q.split(/\s+/).filter(w => w.length > 2);
            for (const [id, art] of Object.entries(articlesDatabase)) {
                const fullText = `${art.title} ${art.content}`.toLowerCase();
                if (words.some(w => fullText.includes(w))) {
                    const snippet = (art.content || '').substring(0, 140) + '...';
                    return {
                        text: `📰 وجدت مقالاً ذا صلة في المنظومة بعنوان **"${art.title}"**:\n${snippet}`,
                        links: [{ label: '📖 قراءة المقال كاملاً', url: '#articles-container', articleId: id, external: false }]
                    };
                }
            }
        }

        // 3. رد افتراضي ذكي مع توجيه سريع
        return {
            text: 'يسعدني مساعدتك في استكشاف **منظومة GITI التقنية**! يمكنك اختيار أحد الأقسام أو التطبيقات التالية للتوجه إليه مباشرة، أو كتابة اسم التطبيق الذي تبحث عنه:',
            links: [
                { label: '📊 تطبيق الفواتير ERP', url: 'https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2', external: true },
                { label: '📦 كل تطبيقات المنظومة', url: '#apps-ecosystem', external: false },
                { label: '👨‍💻 الملف المهني للمطور', url: '#developer-profile', external: false },
                { label: '✉️ تواصل مع الدعم', url: 'contact.html', external: false }
            ]
        };
    }

    window.askGITIAssistant = function(promptText) {
        if (!promptText || !promptText.trim()) return;
        appendAIMessage('user', promptText);
        setTimeout(() => {
            const reply = generateGITIResponse(promptText);
            appendAIMessage('bot', reply.text, reply.links);
        }, 250);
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
