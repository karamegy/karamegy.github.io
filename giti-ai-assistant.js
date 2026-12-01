// ==========================================
// 🧠 مساعد الذكاء الاصطناعي الإدراكي لمنظومة GITI (GITI Cognitive AI Engine)
// Standalone Module: giti-ai-assistant.js (v6.1 - Always-Visible FAB & Zero-Freeze Engine)
// ==========================================
(function initGITIAssistant() {
    if (window.__GITI_AI_LOADED__) {
        if (typeof window.ensureAssistantMounted === 'function') {
            window.ensureAssistantMounted();
        }
        return;
    }
    window.__GITI_AI_LOADED__ = true;

    const SESSION_CHAT_KEY = 'giti_ai_chat_history_v3';
    const SESSION_STATE_KEY = 'giti_ai_brain_state_v3';
    const FAB_POS_KEY = 'giti_ai_fab_position_v3';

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

    function safeEscapeHtml(str) {
        if (typeof window.escapeHtml === 'function') {
            try { return window.escapeHtml(str); } catch (e) {}
        }
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function safeToast(message, type = 'info') {
        if (typeof window.showGitiToast === 'function') {
            try { window.showGitiToast(message, type); } catch (e) {}
        }
    }

    function getActiveUserName() {
        try {
            const googleUser = window.auth?.currentUser;
            if (googleUser && googleUser.displayName) {
                return googleUser.displayName.split(' ')[0];
            }
        } catch (e) {}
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
            answer: '👨‍💻 **المؤسس والمطور: كرم حمدي عبدالعظيم محمود عجاج (`karam.apk`):**\nأول مهندس ومطور مصري يبني منظومة وتطبيقات Native Capacitor بالكامل عبر الهاتف المحمول في شبرامنت، الجيزة، مصر.\n• حاصل على شهادة **Google Play Academy Ignite** (رقم `194308580`).\n• حاصل على شهادة **أساسيات التسويق الرقمي من Google** (رقم `BH3 UNS EE5`).\n• **مرشد محلي معتمد من Google (المستوى 7)** بأكثر من 2.1 مليون مشاهدة و6,500 مساهمة.',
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

    function forceFabVisible() {
        const fab = document.getElementById('giti-ai-fab');
        if (!fab) return;
        fab.style.setProperty('display', 'flex', 'important');
        fab.style.setProperty('visibility', 'visible', 'important');
        fab.style.setProperty('opacity', '1', 'important');
        fab.style.setProperty('pointer-events', 'auto', 'important');
    }

    function injectAssistantUI() {
        if (!document.body) return;

        // تنظيف أي كلاس متبقي قد يعطل ظهور الزر العائم
        document.body.classList.remove('giti-drawer-open');

        const existingFab = document.getElementById('giti-ai-fab');
        const existingWin = document.getElementById('giti-ai-window');
        if (existingFab && existingWin) {
            forceFabVisible();
            return;
        }
        if (existingFab) existingFab.remove();
        if (existingWin) existingWin.remove();

        try { localStorage.removeItem(FAB_POS_KEY); } catch (e) {}

        if (!document.getElementById('giti-ai-dynamic-style')) {
            const style = document.createElement('style');
            style.id = 'giti-ai-dynamic-style';
            style.textContent = `
                #backToTop {
                    left: 18px !important;
                    right: auto !important;
                    bottom: 75px !important;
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

                @keyframes gitiFabPulseRing {
                    0% { transform: scale(1); opacity: 0.75; }
                    70% { transform: scale(1.38); opacity: 0; }
                    100% { transform: scale(1.38); opacity: 0; }
                }

                @keyframes gitiBotNod {
                    0%, 85%, 100% { transform: rotate(0deg) scale(1); }
                    90% { transform: rotate(-12deg) scale(1.08); }
                    95% { transform: rotate(10deg) scale(1.08); }
                }

                @keyframes gitiTypingBounce {
                    0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
                    40% { transform: scale(1); opacity: 1; }
                }

                #giti-ai-fab {
                    position: fixed !important;
                    bottom: calc(22px + env(safe-area-inset-bottom, 0px)) !important;
                    right: 18px !important;
                    left: auto !important;
                    top: auto !important;
                    width: 58px !important;
                    height: 58px !important;
                    min-width: 58px !important;
                    min-height: 58px !important;
                    border-radius: 50% !important;
                    padding: 0 !important;
                    margin: 0 !important;
                    z-index: 2147483645 !important;
                    display: flex !important;
                    visibility: visible !important;
                    opacity: 1 !important;
                    pointer-events: auto !important;
                    background: radial-gradient(circle at 30% 30%, #1e3a8a, #0b2238 80%) !important;
                    color: #d4af37 !important;
                    border: 2.5px solid #d4af37 !important;
                    cursor: pointer !important;
                    box-shadow: 0 8px 24px rgba(11, 34, 56, 0.55), 0 0 15px rgba(212, 175, 55, 0.35) !important;
                    align-items: center !important;
                    justify-content: center !important;
                    touch-action: none !important;
                    user-select: none !important;
                    -webkit-user-select: none !important;
                    -webkit-tap-highlight-color: transparent !important;
                }

                #giti-ai-fab::before {
                    content: '';
                    position: absolute;
                    inset: -4px;
                    border-radius: 50%;
                    border: 2px solid #d4af37;
                    animation: gitiFabPulseRing 2.8s cubic-bezier(0.24, 0, 0.38, 1) infinite;
                    pointer-events: none;
                }

                #giti-ai-fab:active {
                    filter: brightness(1.12);
                }

                #giti-ai-fab .ai-bot-icon {
                    font-size: 1.55rem;
                    color: #d4af37;
                    filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.4));
                    animation: gitiBotNod 4.5s ease-in-out infinite;
                    pointer-events: none;
                    line-height: 1;
                }

                #giti-ai-fab .ai-online-dot {
                    position: absolute;
                    top: 2px;
                    right: 2px;
                    width: 12px;
                    height: 12px;
                    background: #10b981;
                    border: 2px solid #0b2238;
                    border-radius: 50%;
                    box-shadow: 0 0 6px #10b981;
                    pointer-events: none;
                }

                #giti-ai-window {
                    display: none;
                    position: fixed !important;
                    bottom: calc(90px + env(safe-area-inset-bottom, 0px)) !important;
                    right: 16px !important;
                    left: auto !important;
                    top: auto !important;
                    width: 365px;
                    max-width: calc(100vw - 32px);
                    height: 480px;
                    max-height: calc(100vh - 110px);
                    max-height: calc(100dvh - 110px);
                    min-height: 250px;
                    background: #ffffff !important;
                    border-radius: 16px;
                    border: 1px solid #cbd5e1;
                    border-top: 4px solid #d4af37;
                    box-shadow: 0 20px 50px rgba(11, 34, 56, 0.45);
                    z-index: 2147483647 !important;
                    pointer-events: auto !important;
                    flex-direction: column;
                    overflow: hidden;
                    font-family: 'Cairo', sans-serif;
                    direction: rtl;
                }

                @media (max-width: 480px) {
                    #giti-ai-window {
                        right: 12px !important;
                        left: 12px !important;
                        width: auto !important;
                        max-width: none !important;
                        bottom: calc(88px + env(safe-area-inset-bottom, 0px)) !important;
                        max-height: calc(100dvh - 102px);
                    }
                }

                .giti-ai-header {
                    background: linear-gradient(135deg, #0b2238, #163659);
                    color: #fff;
                    padding: 11px 14px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    flex-shrink: 0;
                }

                .giti-ai-messages {
                    flex: 1;
                    min-height: 80px;
                    padding: 12px;
                    overflow-y: auto;
                    overscroll-behavior: contain;
                    -webkit-overflow-scrolling: touch;
                    background: #f8fafc;
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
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
                    padding: 3px 8px;
                    font-size: 0.72rem;
                    font-weight: 700;
                    cursor: pointer;
                    font-family: 'Cairo', sans-serif;
                    touch-action: manipulation;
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
                    font-size: 0.82rem;
                    box-sizing: border-box;
                }
                .ai-inline-ticket button {
                    background: #0b2238;
                    color: #d4af37;
                    border: none;
                    border-radius: 6px;
                    padding: 7px 10px;
                    font-weight: 800;
                    font-size: 0.82rem;
                    cursor: pointer;
                    font-family: 'Cairo', sans-serif;
                    touch-action: manipulation;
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
                    padding: 5px 10px;
                    border-radius: 6px;
                    font-size: 0.78rem;
                    font-weight: 800;
                    text-decoration: none;
                    touch-action: manipulation;
                }

                .giti-ai-suggestions {
                    padding: 7px 10px;
                    background: #f1f5f9;
                    border-top: 1px solid #e2e8f0;
                    display: flex;
                    gap: 6px;
                    overflow-x: auto;
                    white-space: nowrap;
                    flex-shrink: 0;
                    -webkit-overflow-scrolling: touch;
                }

                .ai-chip {
                    background: #fff;
                    border: 1px solid #cbd5e1;
                    color: #0b2238;
                    border-radius: 20px;
                    padding: 5px 11px;
                    font-size: 0.76rem;
                    font-weight: 700;
                    cursor: pointer;
                    font-family: 'Cairo', sans-serif;
                    flex-shrink: 0;
                    touch-action: manipulation;
                }

                .ai-chip:active {
                    border-color: #d4af37;
                    background: #fffbeb;
                }

                .giti-ai-input-bar {
                    display: flex;
                    padding: 8px 10px;
                    background: #fff;
                    border-top: 1px solid #e2e8f0;
                    gap: 6px;
                    align-items: center;
                    flex-shrink: 0;
                }

                .giti-ai-input-bar input {
                    flex: 1;
                    min-width: 0;
                    border: 1px solid #cbd5e1;
                    border-radius: 8px;
                    padding: 8px 11px;
                    font-family: 'Cairo', sans-serif;
                    font-size: 0.9rem;
                    outline: none;
                    background: #ffffff;
                    color: #0f172a;
                }

                .giti-ai-input-bar input:focus {
                    border-color: #d4af37;
                }

                .giti-ai-input-bar button {
                    background: #0b2238;
                    color: #d4af37;
                    border: none;
                    border-radius: 8px;
                    height: 38px;
                    min-width: 38px;
                    padding: 0 12px;
                    font-weight: 800;
                    cursor: pointer;
                    font-family: 'Cairo', sans-serif;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    touch-action: manipulation;
                }

                .giti-ai-mic-btn.listening {
                    background: #dc2626 !important;
                    color: #fff !important;
                }
            `;
            document.head.appendChild(style);
        }

        const widgetHTML = `
            <button id="giti-ai-fab" type="button" title="مساعد GITI الذكي" aria-label="مساعد منظومة GITI الذكي">
                <span class="ai-online-dot"></span>
                <span class="ai-bot-icon">🤖</span>
            </button>

            <div id="giti-ai-window" role="dialog" aria-label="محادثة مساعد منظومة GITI">
                <div class="giti-ai-header">
                    <div style="display:flex; align-items:center; gap:9px;">
                        <img src="https://karamegy.github.io/logo.png" alt="GITI AI" onerror="this.style.display='none'" style="width:32px; height:32px; border-radius:50%; border:1px solid #d4af37; object-fit:contain;">
                        <div>
                            <div style="font-weight:900; font-size:0.9rem;">مساعد منظومة GITI الإدراكي</div>
                            <div id="giti-ai-status-text" style="font-size:0.7rem; color:#86efac;">● متصل • يفهم سياقك ويوجهك فوراً</div>
                        </div>
                    </div>
                    <div style="display:flex; align-items:center; gap:6px;">
                        <button type="button" id="giti-ai-clear-btn" title="بدء محادثة جديدة" style="background:rgba(255,255,255,0.14); border:none; color:#e2e8f0; font-size:0.82rem; padding:5px 9px; border-radius:6px; cursor:pointer; touch-action:manipulation;">🔄</button>
                        <button type="button" id="giti-ai-close-btn" title="إغلاق" style="background:rgba(255,255,255,0.1); border:none; color:#fff; font-size:1rem; padding:4px 9px; border-radius:6px; cursor:pointer; touch-action:manipulation;">✕</button>
                    </div>
                </div>

                <div id="giti-ai-messages" class="giti-ai-messages"></div>

                <div id="giti-ai-suggestions" class="giti-ai-suggestions"></div>

                <form id="giti-ai-form" class="giti-ai-input-bar">
                    <input type="text" id="giti-ai-input" placeholder="تحدث معي بشكل طبيعي..." autocomplete="off">
                    <button type="button" id="giti-ai-mic" class="giti-ai-mic-btn" title="تحدث بالصوت" aria-label="تحدث بالصوت" style="display:none;">🎙️</button>
                    <button type="submit" id="giti-ai-send-btn" aria-label="إرسال">➤</button>
                </form>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', widgetHTML);

        const formEl = document.getElementById('giti-ai-form');
        const clearBtn = document.getElementById('giti-ai-clear-btn');
        const closeBtn = document.getElementById('giti-ai-close-btn');
        const micBtn = document.getElementById('giti-ai-mic');

        if (formEl) {
            formEl.addEventListener('submit', (e) => window.handleGITIAssistantSubmit(e));
        }
        if (clearBtn) {
            clearBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                window.clearGITIAssistantChat();
            });
        }
        if (closeBtn) {
            closeBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                window.toggleGITIAssistant(false);
            });
        }
        if (micBtn) {
            micBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                window.startGITIVoiceInput();
            });
        }

        forceFabVisible();
        initDraggableFab();
        initVoiceButtonSupport();
        syncNetworkStatusWithBot();
        restoreOrInitChatHistory();
        startSelfHealingWatchdog();
    }

    window.ensureAssistantMounted = injectAssistantUI;

    function startSelfHealingWatchdog() {
        if (window.__GITI_AI_WATCHDOG__) return;
        window.__GITI_AI_WATCHDOG__ = true;

        try {
            const observer = new MutationObserver(() => {
                if (!document.body) return;
                if (!document.getElementById('giti-ai-fab') || !document.getElementById('giti-ai-window')) {
                    injectAssistantUI();
                } else {
                    forceFabVisible();
                }
            });
            observer.observe(document.body, { childList: true });
        } catch (e) {}

        // فحص دوري خفيف لأول 6 ثوانٍ لضمان عدم إخفائه من أي سكربت خارجي
        let checks = 0;
        const bootGuard = setInterval(() => {
            checks++;
            if (!document.getElementById('giti-ai-fab')) {
                injectAssistantUI();
            } else {
                forceFabVisible();
            }
            if (checks >= 12) clearInterval(bootGuard);
        }, 500);
    }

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
            const w = fab.offsetWidth || 58;
            const h = fab.offsetHeight || 58;
            const maxL = Math.max(margin, window.innerWidth - w - margin);
            const maxT = Math.max(margin, window.innerHeight - h - margin);
            return {
                left: Math.min(Math.max(margin, leftVal), maxL),
                top: Math.min(Math.max(margin, topVal), maxT)
            };
        };

        let isPointerDown = false;
        let isDragging = false;
        let suppressNextClick = false;
        let startX = 0, startY = 0;
        let initialLeft = 0, initialTop = 0;
        let activePointerId = null;

        fab.addEventListener('pointerdown', (e) => {
            if (e.button !== undefined && e.button !== 0 && e.button !== -1) return;
            const rect = fab.getBoundingClientRect();
            isPointerDown = true;
            isDragging = false;
            activePointerId = e.pointerId;
            startX = e.clientX;
            startY = e.clientY;
            initialLeft = rect.left;
            initialTop = rect.top;
            try { fab.setPointerCapture(e.pointerId); } catch (err) {}
        });

        fab.addEventListener('pointermove', (e) => {
            if (!isPointerDown || (activePointerId !== null && e.pointerId !== activePointerId)) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            if (!isDragging && Math.hypot(dx, dy) > 18) {
                isDragging = true;
            }
            if (!isDragging) return;

            const pos = clampToViewport(initialLeft + dx, initialTop + dy);
            fab.style.setProperty('right', 'auto', 'important');
            fab.style.setProperty('bottom', 'auto', 'important');
            fab.style.setProperty('left', pos.left + 'px', 'important');
            fab.style.setProperty('top', pos.top + 'px', 'important');
        });

        const endPointerInteraction = () => {
            if (!isPointerDown) return;
            if (activePointerId !== null) {
                try { fab.releasePointerCapture(activePointerId); } catch (err) {}
            }
            const didDrag = isDragging;
            isPointerDown = false;
            isDragging = false;
            activePointerId = null;

            if (didDrag) {
                suppressNextClick = true;
                setTimeout(() => { suppressNextClick = false; }, 350);
            }
        };

        fab.addEventListener('pointerup', endPointerInteraction);
        fab.addEventListener('pointercancel', endPointerInteraction);

        fab.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (suppressNextClick) {
                suppressNextClick = false;
                return;
            }
            window.toggleGITIAssistant();
        });

        window.addEventListener('resize', () => {
            if (fab.style.left && fab.style.left !== 'auto') {
                const rect = fab.getBoundingClientRect();
                const pos = clampToViewport(rect.left, rect.top);
                fab.style.setProperty('left', pos.left + 'px', 'important');
                fab.style.setProperty('top', pos.top + 'px', 'important');
            }
        });
    }

    function initVoiceButtonSupport() {
        try {
            const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
            const micBtn = document.getElementById('giti-ai-mic');
            if (SpeechRec && micBtn) {
                micBtn.style.display = 'inline-flex';
            }
        } catch (e) {}
    }

    window.startGITIVoiceInput = function() {
        try {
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
                const transcript = event.results?.[0]?.[0]?.transcript;
                if (transcript) {
                    askGITIAssistant(transcript);
                }
            };

            recognition.onerror = () => {
                micBtn.classList.remove('listening');
                input.placeholder = 'تحدث معي بشكل طبيعي...';
                safeToast('🎙️ تعذر تشغيل الميكروفون، تأكد من إذن الصوت أو اكتب سؤالك.', 'warn');
            };

            recognition.onend = () => {
                micBtn.classList.remove('listening');
                input.placeholder = 'تحدث معي بشكل طبيعي...';
            };

            recognition.start();
        } catch (e) {
            safeToast('🎙️ الإدخال الصوتي غير مدعوم على هذا المتصفح.', 'warn');
        }
    };

    window.speakGITIText = function(rawOrEncodedText) {
        try {
            if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
                safeToast('⚠️ متصفحك لا يدعم القراءة الصوتية.', 'warn');
                return;
            }
            window.speechSynthesis.cancel();
            window.speechSynthesis.resume();
            let textToRead = rawOrEncodedText;
            try {
                textToRead = decodeURIComponent(rawOrEncodedText);
            } catch (e) {}

            const cleanText = String(textToRead || '')
                .replace(/\*\*/g, '')
                .replace(/`/g, '')
                .replace(/[^\u0600-\u06FFa-zA-Z0-9\s.,؟!]/g, ' ');
            const utterance = new SpeechSynthesisUtterance(cleanText);
            utterance.lang = 'ar';
            utterance.rate = 1.02;
            window.speechSynthesis.speak(utterance);
        } catch (e) {
            safeToast('⚠️ تعذرت القراءة الصوتية على هذا الجهاز.', 'warn');
        }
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
        const list = (Array.isArray(chipsList) && chipsList.length > 0) ? chipsList : DEFAULT_CHIPS;
        wrap.innerHTML = '';
        list.forEach(chipText => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'ai-chip';
            btn.textContent = chipText;
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                askGITIAssistant(chipText);
            });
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

    window.openGITIAssistant = function() {
        injectAssistantUI();
        forceFabVisible();
        const win = document.getElementById('giti-ai-window');
        if (!win) return;
        win.style.setProperty('display', 'flex', 'important');
        win.style.setProperty('opacity', '1', 'important');
        win.style.setProperty('visibility', 'visible', 'important');
        win.style.setProperty('pointer-events', 'auto', 'important');
        const box = document.getElementById('giti-ai-messages');
        if (box) box.scrollTop = box.scrollHeight;
        const input = document.getElementById('giti-ai-input');
        if (input) setTimeout(() => { try { input.focus(); } catch (e) {} }, 80);
    };

    window.closeGITIAssistant = function() {
        const win = document.getElementById('giti-ai-window');
        if (win) {
            win.style.setProperty('display', 'none', 'important');
        }
        forceFabVisible();
    };

    window.toggleGITIAssistant = function(forceState) {
        injectAssistantUI();
        const win = document.getElementById('giti-ai-window');
        if (!win) return;
        if (typeof forceState === 'boolean') {
            if (forceState) window.openGITIAssistant();
            else window.closeGITIAssistant();
            return;
        }
        const computedDisplay = window.getComputedStyle(win).display;
        const isOpen = win.style.display === 'flex' || computedDisplay === 'flex';
        if (isOpen) {
            window.closeGITIAssistant();
        } else {
            window.openGITIAssistant();
        }
    };

    window.launchGITIBot = function() {
        if (typeof window.toggleSidebar === 'function') {
            try { window.toggleSidebar(false); } catch (e) {}
        }
        window.openGITIAssistant();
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
        return safeEscapeHtml(text)
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/`(.*?)`/g, '<code style="background:#f1f5f9;padding:1px 5px;border-radius:4px;color:#0b2238;">$1</code>')
            .replace(/\n/g, '<br>');
    }

    function appendAIMessage(sender, text, links = [], showTicketForm = false, persist = true, nextChips = null) {
        const box = document.getElementById('giti-ai-messages');
        if (!box) return;

        const msgDiv = document.createElement('div');
        msgDiv.className = `ai-msg ${sender === 'user' ? 'ai-msg-user' : 'ai-msg-bot'}`;
        msgDiv.innerHTML = sender === 'user' ? safeEscapeHtml(text) : formatBotText(text);

        if (Array.isArray(links) && links.length > 0) {
            const linksWrap = document.createElement('div');
            linksWrap.className = 'ai-links-wrap';
            links.forEach(item => {
                if (!item || !item.url) return;
                const a = document.createElement('a');
                a.className = 'ai-action-link';
                const isHash = item.url.startsWith('#');
                const targetExists = isHash ? Boolean(document.querySelector(item.url)) : true;
                a.href = (isHash && !targetExists) ? `https://karamegy.github.io/index.html${item.url}` : item.url;
                a.textContent = item.label || 'فتح الرابط';
                if (item.external) {
                    a.target = '_blank';
                    a.rel = 'noopener noreferrer';
                } else {
                    a.addEventListener('click', () => {
                        if (item.articleId && typeof window.openFullArticle === 'function') {
                            try { window.openFullArticle(item.articleId); } catch (e) {}
                        }
                        if (isHash && targetExists) {
                            highlightTargetSection(item.url);
                        }
                        if (window.innerWidth < 650) window.closeGITIAssistant();
                    });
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
                    <input type="text" name="t_name" placeholder="اسمك الكريم" value="${safeEscapeHtml(defaultName)}" required>
                    <textarea name="t_msg" rows="2" placeholder="اكتب رسالتك أو طلبك لإدارة GITI..." required></textarea>
                    <button type="submit">📨 إرسال مباشر للسحابة</button>
                </form>
            `;
            msgDiv.insertAdjacentHTML('beforeend', formHtml);
        }

        if (sender === 'bot' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') {
            const speakBtn = document.createElement('button');
            speakBtn.type = 'button';
            speakBtn.className = 'ai-speak-btn';
            speakBtn.innerHTML = '🔊 استمع';
            speakBtn.addEventListener('click', () => speakGITIText(text));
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
                formEl.innerHTML = `<div style="color:#15803d; font-weight:800; font-size:0.8rem;">✅ تم إرسال رسالتك وحفظها في السحابة بنجاح يا ${safeEscapeHtml(nameVal)}!</div>`;
                safeToast('✅ تم إرسال رسالتك إلى إدارة GITI!', 'success');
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
        const existingTyping = document.getElementById('giti-ai-typing');
        if (existingTyping) existingTyping.remove();
        const typingDiv = document.createElement('div');
        typingDiv.className = 'ai-msg ai-msg-bot';
        typingDiv.id = 'giti-ai-typing';
        typingDiv.innerHTML = `<div class="ai-typing-dots"><span></span><span></span><span></span></div>`;
        box.appendChild(typingDiv);
        box.scrollTop = box.scrollHeight;
        return typingDiv;
    }

    function extractUserInsights(rawText, normText) {
        const nameMatch = String(rawText || '').match(/(?:اسمي|أنا|انا)\s+([^\s،,.!؟]{2,15})/);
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

        try {
            const articlesDb = window.articlesDatabase;
            if (typeof articlesDb === 'object' && articlesDb !== null) {
                const words = q.split(/\s+/).filter(w => w.length > 2);
                for (const [id, art] of Object.entries(articlesDb)) {
                    if (!art || typeof art !== 'object') continue;
                    const fullText = normalizeArabic(`${art.title || ''} ${art.content || ''}`);
                    if (words.some(w => fullText.includes(w))) {
                        const snippet = String(art.content || '').substring(0, 140) + '...';
                        return {
                            text: `📰 وجدت لك مقالاً تقنياً في المنظومة بعنوان **"${art.title || 'مقال تقني'}"**:\n${snippet}`,
                            links: [{ label: '📖 قراءة المقال كاملاً', url: '#articles-container', articleId: id, external: false }],
                            nextChips: DEFAULT_CHIPS
                        };
                    }
                }
            }
        } catch (e) {}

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
        if (!promptText || !String(promptText).trim()) return;
        const cleanPrompt = String(promptText).trim();
        injectAssistantUI();
        appendAIMessage('user', cleanPrompt, [], false, true);
        const typingEl = showTypingIndicator();

        const delay = Math.min(260 + cleanPrompt.length * 6, 550);
        setTimeout(() => {
            try {
                if (typingEl && typingEl.parentNode) typingEl.remove();
                const reply = generateGITIResponse(cleanPrompt);
                appendAIMessage('bot', reply.text, reply.links, reply.showTicketForm || false, true, reply.nextChips);
                updateSuggestionChips(reply.nextChips);
            } catch (err) {
                console.error('GITI AI Assistant Reply Error:', err);
                const leftover = document.getElementById('giti-ai-typing');
                if (leftover) leftover.remove();
                appendAIMessage(
                    'bot',
                    'أهلاً بك! تفضل باستكشاف تطبيقات منظومة GITI أو اكتب سؤالك وسأجيبك فوراً:',
                    [{ label: '📦 كل تطبيقات المنظومة', url: '#apps-ecosystem', external: false }],
                    false,
                    false,
                    DEFAULT_CHIPS
                );
                updateSuggestionChips(DEFAULT_CHIPS);
            }
        }, delay);
    };

    window.handleGITIAssistantSubmit = function(e) {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        const input = document.getElementById('giti-ai-input');
        if (!input) return;
        const val = input.value.trim();
        if (!val) return;
        input.value = '';
        window.askGITIAssistant(val);
    };

    // الاستماع لأحداث الفتح والمصادقة القادمة من صفحات المنظومة
    window.addEventListener('giti-open-assistant', () => {
        window.openGITIAssistant();
    });

    window.addEventListener('giti-auth-changed', (e) => {
        const user = e?.detail;
        const messagesBox = document.getElementById('giti-ai-messages');
        if (user && messagesBox && messagesBox.children.length <= 1) {
            window.clearGITIAssistantChat();
        }
    });

    window.addEventListener('pageshow', () => {
        injectAssistantUI();
        forceFabVisible();
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', injectAssistantUI);
    } else {
        injectAssistantUI();
    }
    window.addEventListener('load', () => {
        injectAssistantUI();
        forceFabVisible();
    });
})();
