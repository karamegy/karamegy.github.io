(function(){
  /* =========================================================
     MODULE 1: BOOTSTRAP, HASH LOADER, PWA & CORE UTILITIES
     ========================================================= */
  if (window.location.hash && window.location.hash.indexOf("#giti_app=") === 0) {
    try {
      var b64 = decodeURIComponent(window.location.hash.slice(10));
      var bin = atob(b64);
      var bytes = new Uint8Array(bin.length);
      for (var bi = 0; bi < bin.length; bi++) bytes[bi] = bin.charCodeAt(bi);
      var decodedHtml = new TextDecoder("utf-8").decode(bytes);
      document.open();
      document.write(decodedHtml);
      document.close();
      return;
    } catch (e) {}
  }

  function genUniquePkg() {
    var ts = Date.now().toString(36).slice(-4);
    var rnd = Math.random().toString(36).replace(/[^a-z0-9]/g, "").slice(0, 5);
    return "io.github.karamegy.erp" + ts + rnd;
  }

  function sha256Mini(str) {
    var h1 = 0xdeadbeef ^ str.length, h2 = 0x41c6ce57 ^ str.length;
    for (var i = 0, ch; i < str.length; i++) {
      ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return ((4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16) + (h1 >>> 0).toString(16)).toUpperCase().slice(0, 24);
  }

  function roundMoney(v) {
    return Math.round((Number(v) || 0) * 100) / 100;
  }

  var q = new URLSearchParams(window.location.search);
  var pkgId = (q.get("pkg") || "io.github.karamegy.erp").replace(/[^a-zA-Z0-9._]/g, "");
  var appName = (q.get("name") || "GITI Enterprise ERP").trim();
  var qColor = (q.get("color") || "").trim();
  var appColor = /^#[0-9a-fA-F]{6}$/.test(qColor) ? qColor : "#f59e0b";
  var secsParam = q.get("secs");
  var featsParam = q.get("feats");
  var branchesParam = q.get("branches");
  var wizardParam = q.get("wizard") === "1";

  function haptic(ms) {
    try {
      if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics) {
        window.Capacitor.Plugins.Haptics.impact({ style: "LIGHT" });
        return;
      }
      if (navigator.vibrate) navigator.vibrate(ms || 10);
    } catch (e) {}
  }

  var snackTimer = null;
  function notify(msg) {
    haptic(14);
    var box = document.getElementById("snackBox");
    if (!box) return;
    box.textContent = msg;
    box.classList.add("show");
    clearTimeout(snackTimer);
    snackTimer = setTimeout(function() { box.classList.remove("show"); }, 3000);
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escAttrJs(s) {
    return esc(JSON.stringify(String(s == null ? "" : s)));
  }

  function normalizePhone(ph) {
    var clean = String(ph || "").replace(/[^\d+]/g, "");
    if (clean.indexOf("+20") === 0) clean = "0" + clean.slice(3);
    if (clean.indexOf("0020") === 0) clean = "0" + clean.slice(4);
    return clean;
  }

  function formatWaPhone(ph) {
    var clean = String(ph || "").replace(/\D/g, "");
    if (!clean) return "";
    if (clean.indexOf("01") === 0 && clean.length === 11) return "2" + clean;
    return clean;
  }

  function hexToRgb(hex) {
    var clean = (hex || "#f59e0b").replace("#", "");
    if (clean.length !== 6) return "245,158,11";
    var num = parseInt(clean, 16);
    return ((num >> 16) & 255) + "," + ((num >> 8) & 255) + "," + (num & 255);
  }

  function generatePngIcon(size, color, badgeTxt) {
    var c = document.createElement("canvas");
    c.width = size; c.height = size;
    var ctx = c.getContext("2d");
    var r = Math.round(size * 0.22);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(r, 0); ctx.lineTo(size - r, 0); ctx.quadraticCurveTo(size, 0, size, r);
    ctx.lineTo(size, size - r); ctx.quadraticCurveTo(size, size, size - r, size);
    ctx.lineTo(r, size); ctx.quadraticCurveTo(0, size, 0, size - r);
    ctx.lineTo(0, r); ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(7,14,27,0.28)";
    ctx.fillRect(0, Math.round(size * 0.72), size, Math.round(size * 0.28));
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold " + Math.round(size * 0.28) + "px system-ui, Tahoma, Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText((badgeTxt || "ERP").slice(0, 4), size / 2, size * 0.42);
    ctx.font = "bold " + Math.round(size * 0.12) + "px monospace";
    ctx.fillText("GITI", size / 2, size * 0.86);
    return c.toDataURL("image/png");
  }

  function updatePwaManifest() {
    try {
      var org = (state.profile && state.profile.orgName) || state.appName;
      var icTxt = state.iconCode || org.slice(0, 3).toUpperCase();
      var png192 = generatePngIcon(192, state.appColor, icTxt);
      var png512 = generatePngIcon(512, state.appColor, icTxt);
      var iconEl = document.getElementById("dynIcon");
      if (iconEl) iconEl.href = png192;
      var manifest = {
        id: "/" + state.pkgId,
        name: org,
        short_name: org.slice(0, 14),
        description: org + " - Enterprise Commercial ERP",
        start_url: window.location.href.split("#")[0],
        display: "standalone",
        orientation: "portrait",
        background_color: "#070e1b",
        theme_color: state.appColor,
        icons: [
          { src: png192, sizes: "192x192", type: "image/png", purpose: "any maskable" },
          { src: png512, sizes: "512x512", type: "image/png", purpose: "any maskable" }
        ]
      };
      var mEl = document.getElementById("dynManifest");
      if (mEl) mEl.href = "data:application/manifest+json;charset=utf-8," + encodeURIComponent(JSON.stringify(manifest));
    } catch (e) {}
  }

  var deferredInstallPrompt = null;
  window.addEventListener("beforeinstallprompt", function(e) {
    e.preventDefault();
    deferredInstallPrompt = e;
    var b = document.getElementById("installAppBtn");
    if (b) b.style.display = "inline-flex";
  });

  window.installNativeWebApk = function() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then(function() { deferredInstallPrompt = null; });
    } else {
      notify(tr("افتح قائمة المتصفح (⋮) بالأعلى واختر: تثبيت التطبيق (Install App) 📲", "Open browser menu (⋮) and tap Install App 📲"));
    }
  };

  function applyTheme(color, mode) {
    var c = /^#[0-9a-fA-F]{6}$/.test(color || "") ? color : "#f59e0b";
    var themeMode = mode === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", themeMode);
    document.documentElement.style.setProperty("--brand", c);
    document.documentElement.style.setProperty("--brand-rgb", hexToRgb(c));
    var barBg = themeMode === "dark" ? "#070e1b" : c;
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", barBg);
  }

  document.addEventListener("focusin", function(e) {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) {
      setTimeout(function() {
        try { e.target.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (err) {}
      }, 260);
    }
  });

  document.addEventListener("keydown", function(e) {
    if (e.key === "Enter" && e.target && e.target.tagName === "INPUT") {
      if (e.target.id === "skuQuickInp") {
        e.preventDefault();
        scanSkuQuick(e.target.value);
        e.target.value = "";
        return;
      }
      var inputs = Array.from(document.querySelectorAll("#mainWrap input:not([type=hidden]):not([readonly])"));
      var idx = inputs.indexOf(e.target);
      if (idx > -1 && idx < inputs.length - 1) {
        e.preventDefault();
        inputs[idx + 1].focus();
      }
    }
  });

  /* =========================================================
     MODULE 2: 8 COMMERCIAL SECTOR BLUEPRINTS & STATE ENGINE
     ========================================================= */
  var SECTOR_TEMPLATES = {
    pos: {
      labelAr: "🏪 المحلات ونقاط البيع والكاشير (POS)",
      labelEn: "🏪 Retail & POS Store",
      appName: "GITI POS كاشير ومخازن",
      iconCode: "POS",
      color: "#f59e0b",
      currency: "ج.م",
      prefix: "INV-",
      branches: ["الفرع الرئيسي", "فرع المعادي", "مخزن الجملة"],
      sections: ["العملاء", "المخزون", "المشتريات", "المصروفات", "المهام"],
      sectionTypes: { "العملاء": "people", "المخزون": "inventory", "المشتريات": "purchases", "المصروفات": "finance", "المهام": "tasks" },
      sectionRecords: {
        "العملاء": [
          { phone: "01001122334", name: "شركة النور للتجارة", category: "جملة VIP", debt: 1500, invoicesCount: 1 },
          { phone: "01112233445", name: "أ. محمود عبد العزيز", category: "تجزئة", debt: 0, invoicesCount: 0 }
        ],
        "المخزون": [
          { sku: "101", name: "منتج تجاري أساسي", qty: 48, cost: 170, price: 250, minAlert: 10 },
          { sku: "102", name: "باقة توريد متكاملة", qty: 4, cost: 600, price: 850, minAlert: 5 }
        ],
        "المشتريات": [
          { ref: "PO-01", supplier: "مؤسسة الدلتا", item: "منتج تجاري أساسي", qty: 20, cost: 3400, payStatus: "paid", date: "2026/12/01" }
        ],
        "المصروفات": [
          { title: "إيجار وكهرباء الفرع", category: "إيجار", amount: 2500, method: "نقدي", branch: "الفرع الرئيسي", date: "2026/12/01" }
        ],
        "المهام": [
          { title: "تجهيز طلبية شركة النور", customerPhone: "01001122334", due: "اليوم 05:00 م", value: 1250 }
        ]
      }
    },
    wholesale: {
      labelAr: "📦 شركات التوزيع والجملة والمناديب",
      labelEn: "📦 Wholesale & Distribution ERP",
      appName: "GITI Trade الجملة والتوزيع",
      iconCode: "WHS",
      color: "#0284c7",
      currency: "ج.م",
      prefix: "WHS-",
      branches: ["المخزن المركزي", "فرع وجه بحري", "فرع الصعيد"],
      sections: ["التجار والعملاء", "مخزن الجملة", "المشتريات", "مصروفات النقل", "خطوط التوزيع"],
      sectionTypes: { "التجار والعملاء": "people", "مخزن الجملة": "inventory", "المشتريات": "purchases", "مصروفات النقل": "finance", "خطوط التوزيع": "tasks" },
      sectionRecords: {
        "التجار والعملاء": [
          { phone: "01022334455", name: "أسواق البركة الكبرى", category: "موزع معتمد", debt: 4500, invoicesCount: 2 }
        ],
        "مخزن الجملة": [
          { sku: "201", name: "كرتونة جملة فئة أ", qty: 120, cost: 920, price: 1200, minAlert: 25 },
          { sku: "202", name: "بالتة توريد تجار", qty: 18, cost: 3800, price: 4800, minAlert: 5 }
        ],
        "المشتريات": [
          { ref: "WPO-10", supplier: "مصنع الدلتا الغذائي", item: "كرتونة جملة فئة أ", qty: 50, cost: 46000, payStatus: "credit", date: "2026/12/01" }
        ],
        "مصروفات النقل": [
          { title: "سولار وصيانة أسطول النقل", category: "تشغيل", amount: 3200, method: "نقدي", branch: "المخزن المركزي", date: "2026/12/02" }
        ],
        "خطوط التوزيع": [
          { title: "توريد خط الجيزة والهرم", customerPhone: "01022334455", due: "غداً 09:00 ص", value: 4800 }
        ]
      }
    },
    clinic: {
      labelAr: "🏥 العيادات والمراكز الطبية والصيدليات",
      labelEn: "🏥 Medical Clinic & Pharmacy",
      appName: "GITI Clinic العيادة الذكية",
      iconCode: "CLN",
      color: "#10b981",
      currency: "ج.م",
      prefix: "MED-",
      branches: ["عيادة المهندسين", "عيادة مدينة نصر"],
      sections: ["المرضى", "الأدوية والمستلزمات", "المشتريات الطبية", "مصروفات العيادة", "مواعيد الكشف"],
      sectionTypes: { "المرضى": "people", "الأدوية والمستلزمات": "inventory", "المشتريات الطبية": "purchases", "مصروفات العيادة": "finance", "مواعيد الكشف": "tasks" },
      sectionRecords: {
        "المرضى": [
          { phone: "01223344556", name: "أ. سارة محمود", category: "متابعة باطنة", debt: 200, invoicesCount: 1 }
        ],
        "الأدوية والمستلزمات": [
          { sku: "301", name: "كشف استشاري أول مرة", qty: 999, cost: 50, price: 400, minAlert: 5 },
          { sku: "302", name: "باقة مستلزمات فحص", qty: 45, cost: 80, price: 150, minAlert: 10 }
        ],
        "المشتريات الطبية": [
          { ref: "MED-PO1", supplier: "المتحدة للأدوية", item: "باقة مستلزمات فحص", qty: 30, cost: 2400, payStatus: "paid", date: "2026/12/02" }
        ],
        "مصروفات العيادة": [
          { title: "رواتب التمريض والاستقبال", category: "رواتب", amount: 8500, method: "تحويل بنكي", branch: "عيادة المهندسين", date: "2026/12/01" }
        ],
        "مواعيد الكشف": [
          { title: "كشف متابعة - أ. سارة محمود", customerPhone: "01223344556", due: "غداً 07:00 م", value: 400 }
        ]
      }
    },
    workshop: {
      labelAr: "🔧 مراكز صيانة السيارات والورش وقطع الغيار",
      labelEn: "🔧 Auto Repair & Spare Parts",
      appName: "GITI Fix مركز الصيانة",
      iconCode: "FIX",
      color: "#7c3aed",
      currency: "ج.م",
      prefix: "JOB-",
      branches: ["مركز الصيانة الرئيسي", "فرع المنطقة الصناعية"],
      sections: ["أصحاب السيارات", "مخزن قطع الغيار", "توريدات القطع", "مصروفات الورشة", "أوامر الشغل"],
      sectionTypes: { "أصحاب السيارات": "people", "مخزن قطع الغيار": "inventory", "توريدات القطع": "purchases", "مصروفات الورشة": "finance", "أوامر الشغل": "tasks" },
      sectionRecords: {
        "أصحاب السيارات": [
          { phone: "01099887766", name: "م. طارق نبيل (هيونداي توسان)", category: "صيانة دورية", debt: 650, invoicesCount: 1 }
        ],
        "مخزن قطع الغيار": [
          { sku: "401", name: "طقم فلاتر وزيوت تخليقي", qty: 32, cost: 680, price: 950, minAlert: 8 },
          { sku: "402", name: "طقم تيل فرامل أمامي أصلي", qty: 14, cost: 1050, price: 1450, minAlert: 4 }
        ],
        "توريدات القطع": [
          { ref: "PRT-12", supplier: "التوكيل المعتمد", item: "طقم فلاتر وزيوت تخليقي", qty: 15, cost: 10200, payStatus: "paid", date: "2026/12/01" }
        ],
        "مصروفات الورشة": [
          { title: "شراء عدد ومعدات هوائية", category: "تشغيل", amount: 1800, method: "نقدي", branch: "مركز الصيانة الرئيسي", date: "2026/12/02" }
        ],
        "أوامر الشغل": [
          { title: "تغيير طقم فرامل + فحص كمبيوتر", customerPhone: "01099887766", due: "اليوم 06:00 م", value: 1450 }
        ]
      }
    },
    restaurant: {
      labelAr: "🍽️ المطاعم والكافيهات والمنيو والطلبات",
      labelEn: "🍽️ Restaurant & Cafe POS",
      appName: "GITI Dine مطعم وكافيه",
      iconCode: "RST",
      color: "#e11d48",
      currency: "ج.م",
      prefix: "ORD-",
      branches: ["فرع المهندسين", "فرع التجمع الخامس", "المطبخ المركزي"],
      sections: ["عملاء الدليفري", "قائمة الطعام والخامات", "مشتريات المطبخ", "مصروفات التشغيل", "طلبات التجهيز"],
      sectionTypes: { "عملاء الدليفري": "people", "قائمة الطعام والخامات": "inventory", "مشتريات المطبخ": "purchases", "مصروفات التشغيل": "finance", "طلبات التجهيز": "tasks" },
      sectionRecords: {
        "عملاء الدليفري": [
          { phone: "01554433221", name: "أ. كريم وائل - شارع الهرم", category: "عميل مميز", debt: 0, invoicesCount: 2 }
        ],
        "قائمة الطعام والخامات": [
          { sku: "501", name: "وجبة مشويات العائلة", qty: 60, cost: 290, price: 480, minAlert: 10 },
          { sku: "502", name: "بوكس برجر وسناكس", qty: 85, cost: 120, price: 220, minAlert: 15 }
        ],
        "مشتريات المطبخ": [
          { ref: "KIT-09", supplier: "مزارع الخير", item: "وجبة مشويات العائلة", qty: 30, cost: 8700, payStatus: "paid", date: "2026/12/03" }
        ],
        "مصروفات التشغيل": [
          { title: "غاز وتغليف وعلب دليفري", category: "تشغيل", amount: 1400, method: "نقدي", branch: "فرع المهندسين", date: "2026/12/02" }
        ],
        "طلبات التجهيز": [
          { title: "توصيل 2 وجبة مشويات - الهرم", customerPhone: "01554433221", due: "خلال 35 دقيقة", value: 960 }
        ]
      }
    },
    factory: {
      labelAr: "🏭 المصانع وخطوط الإنتاج والتصنيع",
      labelEn: "🏭 Manufacturing & Factory ERP",
      appName: "GITI Factory المصانع والإنتاج",
      iconCode: "FAC",
      color: "#d97706",
      currency: "ج.م",
      prefix: "MFG-",
      branches: ["مصنع 6 أكتوبر", "مخزن التوزيع الرئيسي"],
      sections: ["العملاء والموزعون", "مخزن الإنتاج والخامات", "مشتريات الخامات", "التشغيل والطاقة", "أوامر التصنيع"],
      sectionTypes: { "العملاء والموزعون": "people", "مخزن الإنتاج والخامات": "inventory", "مشتريات الخامات": "purchases", "التشغيل والطاقة": "finance", "أوامر التصنيع": "tasks" },
      sectionRecords: {
        "العملاء والموزعون": [
          { phone: "01088776655", name: "شركة الأمل للتوريدات", category: "تعاقد سنوي", debt: 12000, invoicesCount: 3 }
        ],
        "مخزن الإنتاج والخامات": [
          { sku: "701", name: "منتج مصنّع قياسي (بالتة)", qty: 40, cost: 2800, price: 3900, minAlert: 8 }
        ],
        "مشتريات الخامات": [
          { ref: "RAW-11", supplier: "الشركة الوطنية للخامات", item: "منتج مصنّع قياسي (بالتة)", qty: 20, cost: 56000, payStatus: "credit", date: "2026/12/01" }
        ],
        "التشغيل والطاقة": [
          { title: "كهرباء وغاز خط الإنتاج", category: "تشغيل", amount: 9500, method: "تحويل بنكي", branch: "مصنع 6 أكتوبر", date: "2026/12/01" }
        ],
        "أوامر التصنيع": [
          { title: "تشغيلة إنتاج #42 - الوردية الصباحية", customerPhone: "01088776655", due: "اليوم 04:00 م", value: 7800 }
        ]
      }
    },
    realestate: {
      labelAr: "🏢 المقاولات والتطوير العقاري والوحدات",
      labelEn: "🏢 Real Estate & Contracting ERP",
      appName: "GITI Estate العقارات والمقاولات",
      iconCode: "EST",
      color: "#0d9488",
      currency: "ج.م",
      prefix: "CNT-",
      branches: ["مقر الشيخ زايد", "مقر التجمع الخامس"],
      sections: ["العملاء والمشترون", "الوحدات ومواد البناء", "توريدات المقاولين", "مصروفات المواقع", "مواعيد المعاينة والتسليم"],
      sectionTypes: { "العملاء والمشترون": "people", "الوحدات ومواد البناء": "inventory", "توريدات المقاولين": "purchases", "مصروفات المواقع": "finance", "مواعيد المعاينة والتسليم": "tasks" },
      sectionRecords: {
        "العملاء والمشترون": [
          { phone: "01044332211", name: "د. عادل فاروق", category: "حجز وحدة A3", debt: 50000, invoicesCount: 1 }
        ],
        "الوحدات ومواد البناء": [
          { sku: "801", name: "دفعة تعاقد وحدة 165م", qty: 6, cost: 180000, price: 250000, minAlert: 2 }
        ],
        "توريدات المقاولين": [
          { ref: "BLD-03", supplier: "مجموعة المهندسين للمقاولات", item: "دفعة تعاقد وحدة 165م", qty: 2, cost: 360000, payStatus: "paid", date: "2026/12/01" }
        ],
        "مصروفات المواقع": [
          { title: "إشراف هندسي وتراخيص", category: "تشغيل", amount: 15000, method: "تحويل بنكي", branch: "مقر الشيخ زايد", date: "2026/12/02" }
        ],
        "مواعيد المعاينة والتسليم": [
          { title: "معاينة موقع الحي المتميز - د. عادل", customerPhone: "01044332211", due: "الجمعة 03:00 م", value: 250000 }
        ]
      }
    },
    academy: {
      labelAr: "🎓 المدارس والأكاديميات والدورات التدريبية",
      labelEn: "🎓 Academy & Courses",
      appName: "GITI Academy الأكاديمية",
      iconCode: "EDU",
      color: "#0284c7",
      currency: "ج.م",
      prefix: "STU-",
      branches: ["مقر الدقي", "مقر مدينة نصر"],
      sections: ["الطلاب وأولياء الأمور", "الكورسات والمذكرات", "طباعة وتوريدات", "مصروفات الأكاديمية", "جدول المحاضرات"],
      sectionTypes: { "الطلاب وأولياء الأمور": "people", "الكورسات والمذكرات": "inventory", "طباعة وتوريدات": "purchases", "مصروفات الأكاديمية": "finance", "جدول المحاضرات": "tasks" },
      sectionRecords: {
        "الطلاب وأولياء الأمور": [
          { phone: "01033445566", name: "عمر أحمد حسن", category: "دبلومة البرمجة", debt: 1000, invoicesCount: 1 }
        ],
        "الكورسات والمذكرات": [
          { sku: "601", name: "دورة تطوير تطبيقات الأندرويد", qty: 50, cost: 600, price: 2000, minAlert: 5 },
          { sku: "602", name: "ملزمة التدريبات العملية", qty: 120, cost: 65, price: 150, minAlert: 20 }
        ],
        "طباعة وتوريدات": [
          { ref: "PRN-04", supplier: "مطبعة النجاح", item: "ملزمة التدريبات العملية", qty: 100, cost: 6500, payStatus: "paid", date: "2026/12/01" }
        ],
        "مصروفات الأكاديمية": [
          { title: "مكافآت المحاضرين", category: "رواتب", amount: 12000, method: "محفظة", branch: "مقر الدقي", date: "2026/12/01" }
        ],
        "جدول المحاضرات": [
          { title: "ورشة تطبيق عملي - مجموعة أ", customerPhone: "01033445566", due: "السبت 02:00 م", value: 2000 }
        ]
      }
    }
  };

  var STORE_PREFIX = "giti_enterprise_erp_v6_";
  function getStoreKey(id) {
    return STORE_PREFIX + (id || pkgId);
  }

  var state = null;
  try { state = JSON.parse(localStorage.getItem(getStoreKey(pkgId))); } catch (e) {}

  function createDefaultState(tplKey, customPkg, customTitle, customColor) {
    var tpl = SECTOR_TEMPLATES[tplKey || "pos"] || SECTOR_TEMPLATES.pos;
    var finalPkg = customPkg || pkgId;
    var finalName = customTitle || (tplKey ? tpl.appName : appName);
    var finalColor = customColor || (tplKey ? tpl.color : appColor);
    var defaultBranches = branchesParam ? branchesParam.split(",").map(function(s){ return s.trim(); }).filter(Boolean) : tpl.branches.slice();
    var defaultSecs = secsParam ? secsParam.split(",").map(function(s){ return s.trim(); }).filter(Boolean) : tpl.sections.slice();
    var defaultTypes = Object.assign({}, tpl.sectionTypes);
    var defaultRecords = JSON.parse(JSON.stringify(tpl.sectionRecords));

    defaultSecs.forEach(function(s, i) {
      if (!defaultTypes[s]) {
        if (s.indexOf("مرتجع") !== -1 || s.toLowerCase().indexOf("return") !== -1) defaultTypes[s] = "returns";
        else if (s.indexOf("عملاء") !== -1 || s.indexOf("مرضى") !== -1 || s.indexOf("طلاب") !== -1 || i === 0) defaultTypes[s] = "people";
        else if (s.indexOf("مخزون") !== -1 || s.indexOf("منتجات") !== -1 || s.indexOf("قطع") !== -1 || i === 1) defaultTypes[s] = "inventory";
        else if (s.indexOf("مشتريات") !== -1 || s.indexOf("توريد") !== -1) defaultTypes[s] = "purchases";
        else if (s.indexOf("مهام") !== -1 || s.indexOf("طلبات") !== -1 || s.indexOf("مواعيد") !== -1) defaultTypes[s] = "tasks";
        else defaultTypes[s] = "finance";
      }
      if (!Array.isArray(defaultRecords[s])) defaultRecords[s] = [];
    });

    var seedSha = sha256Mini(finalPkg + "|" + finalName + "|" + Date.now());
    var firstStock = (defaultRecords[defaultSecs[1]] && defaultRecords[defaultSecs[1]][0]) || { name: "منتج تجاري أساسي", cost: 170, price: 250 };
    var firstPrice = Number(firstStock.price) || 250;
    return {
      appName: finalName,
      pkgId: finalPkg,
      sha256: seedSha,
      appColor: finalColor,
      iconCode: tpl.iconCode || "ERP",
      theme: "dark",
      lang: "ar",
      branches: defaultBranches,
      activeBranch: defaultBranches[0] || "الفرع الرئيسي",
      sections: defaultSecs,
      sectionTypes: defaultTypes,
      sectionCustomCols: {},
      sectionRecords: defaultRecords,
      features: featsParam ? featsParam.split(",").map(function(s){ return s.trim(); }).filter(Boolean) : ["ضريبة 14% VAT", "رمز QR للفاتورة", "خصم VIP 10%", "حساب هامش الربح الفعلي", "إدارة الفروع المتعددة"],
      extraFields: [],
      supplierPayments: [],
      savedInvoices: [
        {
          number: (tpl.prefix || "INV-") + "1000",
          branch: defaultBranches[0] || "الفرع الرئيسي",
          customer: (defaultRecords[defaultSecs[0]] && defaultRecords[defaultSecs[0]][0] && defaultRecords[defaultSecs[0]][0].name) || "عميل نقدي",
          customerPhone: (defaultRecords[defaultSecs[0]] && defaultRecords[defaultSecs[0]][0] && defaultRecords[defaultSecs[0]][0].phone) || "01001122334",
          payStatus: "paid",
          payMethod: "نقدي",
          paidAmount: firstPrice,
          dueDate: "",
          date: new Date().toLocaleDateString("ar-EG"),
          items: [{
            name: firstStock.name,
            qty: 1,
            cost: Number(firstStock.cost) || 0,
            price: firstPrice
          }],
          customVals: {},
          discount: 0,
          vat: 0,
          subtotal: firstPrice,
          cogs: Number(firstStock.cost) || 0,
          total: firstPrice,
          hasVat: false,
          hasQr: true
        }
      ],
      profile: {
        orgName: finalName,
        currency: tpl.currency || "ج.م",
        taxRate: 14,
        invPrefix: tpl.prefix || "INV-",
        phone: "",
        taxId: "",
        cloudWebhook: "",
        pinCode: "",
        provisioned: !wizardParam
      },
      syncLog: [{ ts: new Date().toLocaleTimeString("ar-EG"), msg: "تفعيل النظام التجاري المستقل: " + finalName }]
    };
  }

  function normalizeState(st) {
    var base = createDefaultState("pos");
    st = Object.assign({}, base, st || {});
    st.theme = st.theme === "light" ? "light" : "dark";
    st.branches = Array.isArray(st.branches) && st.branches.length ? st.branches : base.branches;
    if (!st.activeBranch) st.activeBranch = st.branches[0];
    st.sections = Array.isArray(st.sections) && st.sections.length ? st.sections : base.sections;
    st.sectionTypes = st.sectionTypes || {};
    st.sectionCustomCols = st.sectionCustomCols || {};
    st.sectionRecords = st.sectionRecords || {};
    st.sections.forEach(function(s, i) {
      if (s.indexOf("مرتجع") !== -1 || s.toLowerCase().indexOf("return") !== -1) st.sectionTypes[s] = "returns";
      else if (!st.sectionTypes[s]) st.sectionTypes[s] = i === 0 ? "people" : (i === 1 ? "inventory" : "finance");
      if (!Array.isArray(st.sectionRecords[s])) st.sectionRecords[s] = [];
    });
    st.features = Array.isArray(st.features) ? st.features : base.features;
    st.extraFields = Array.isArray(st.extraFields) ? st.extraFields : [];
    st.savedInvoices = Array.isArray(st.savedInvoices) ? st.savedInvoices : [];
    st.supplierPayments = Array.isArray(st.supplierPayments) ? st.supplierPayments : [];
    st.profile = Object.assign({}, base.profile, st.profile || {});
    st.syncLog = Array.isArray(st.syncLog) ? st.syncLog : base.syncLog;
    if (!st.sha256) st.sha256 = sha256Mini(st.pkgId + "|" + st.appName);
    return st;
  }

  state = normalizeState(state);
  applyTheme(state.appColor, state.theme);
  updatePwaManifest();

  function persist() {
    try { localStorage.setItem(getStoreKey(state.pkgId), JSON.stringify(state)); } catch (e) {}
    if (state.profile.cloudWebhook) {
      try {
        fetch(state.profile.cloudWebhook, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(state)
        });
      } catch (e) {}
    }
  }

  function logSync(msg) {
    state.syncLog.unshift({ ts: new Date().toLocaleTimeString(state.lang === "en" ? "en-US" : "ar-EG"), msg: msg });
    if (state.syncLog.length > 35) state.syncLog.length = 35;
  }

  /* =========================================================
     MODULE 3: NAVIGATION, PREFERENCES & BRANCH MANAGEMENT
     ========================================================= */
  var tab = state.profile.provisioned ? 0 : 3;
  var invTab = "write";
  var activeSec = state.sections[0] || "";
  var prevInv = null;
  var secSearch = "";
  var invSearch = "";
  var invStatusFilter = "all";
  var editingInvIdx = null;
  var editingSecRecIdx = null;
  var calcOpen = false, calcExpr = "";
  var unlocked = !state.profile.pinCode;

  try {
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
      window.Capacitor.Plugins.App.addListener("backButton", function() {
        if (document.getElementById("modalContainer").innerHTML) { closeModal(); return; }
        if (calcOpen) { toggleCalc(); return; }
        if (tab === 1 && invTab !== "write") { setInvTab("write"); return; }
        if (tab !== 0) { setTab(0); return; }
        window.Capacitor.Plugins.App.exitApp();
      });
    }
  } catch (e) {}

  function getFirstStockItem() {
    var stk = getAllStock();
    return stk.length
      ? { name: stk[0].name, qty: 1, cost: stk[0].cost, price: stk[0].price }
      : { name: tr("منتج / خدمة", "Product / Service"), qty: 1, cost: 150, price: 250 };
  }

  function makeFreshDraft() {
    var firstIt = getFirstStockItem();
    return {
      number: (state.profile.invPrefix || "INV-") + (1000 + state.savedInvoices.length + 1),
      customerPhone: "",
      customer: "",
      payStatus: "paid",
      payMethod: "نقدي",
      paidAmount: Number(firstIt.price) || 0,
      dueDate: "",
      discount: 0,
      customVals: {},
      items: [firstIt]
    };
  }

  var draft = makeFreshDraft();

  function tr(ar, en) { return state.lang === "en" ? en : ar; }
  function cur() { return state.profile.currency || (state.lang === "en" ? "USD" : "ج.م"); }
  function taxPct() { return Number(state.profile.taxRate) || 0; }
  function hasVat() { return state.features.some(function(f){ return f.indexOf("ضريبة") !== -1 || f.toLowerCase().indexOf("vat") !== -1; }); }
  function hasQr() { return state.features.some(function(f){ return f.toLowerCase().indexOf("qr") !== -1 || f.indexOf("رمز") !== -1; }); }
  function hasVip() { return state.features.some(function(f){ return f.toLowerCase().indexOf("vip") !== -1 || f.indexOf("خصم") !== -1; }); }
  function hasLowAlertFeature() { return !state.features.some(function(f){ return f === "__NO_LOW_ALERT__"; }); }

  function renderBranchSelector() {
    var sel = document.getElementById("branchSelect");
    if (!sel) return;
    var opts = '<option value="ALL"' + (state.activeBranch === "ALL" ? ' selected' : '') + '>🌐 ' + esc(tr("كل الفروع (مجمع)", "All Branches (Consolidated)")) + '</option>' +
      state.branches.map(function(b) {
        return '<option value="' + esc(b) + '"' + (state.activeBranch === b ? ' selected' : '') + '>🏢 ' + esc(b) + '</option>';
      }).join("");
    sel.innerHTML = opts;
  }

  window.switchBranch = function(val) {
    haptic(10);
    state.activeBranch = val || state.branches[0];
    persist();
    render();
    notify("🏢 " + (state.activeBranch === "ALL" ? tr("عرض كافة الفروع المجمعة", "Viewing All Branches") : (tr("الفرع النشط: ", "Active Branch: ") + state.activeBranch)));
  };

  function currentWorkingBranch() {
    return (state.activeBranch && state.activeBranch !== "ALL") ? state.activeBranch : (state.branches[0] || "الفرع الرئيسي");
  }

  window.toggleTheme = function() {
    haptic(10);
    state.theme = state.theme === "dark" ? "light" : "dark";
    applyTheme(state.appColor, state.theme);
    persist();
    notify(state.theme === "dark" ? tr("تم تفعيل وضع بلاك روم 🌙", "Black Room Mode enabled 🌙") : tr("تم تفعيل الوضع النهاري ☀️", "Daylight Mode enabled ☀️"));
  };

  function applyLangDir() {
    var isEn = state.lang === "en";
    document.documentElement.lang = isEn ? "en" : "ar";
    document.documentElement.dir = isEn ? "ltr" : "rtl";
    document.getElementById("langToggleBtn").textContent = isEn ? "🌐 عربي" : "🌐 EN";
    document.getElementById("nav0Txt").textContent = isEn ? "Dashboard" : "الرئيسية";
    document.getElementById("nav1Txt").textContent = isEn ? "Invoices" : "الفواتير";
    document.getElementById("nav2Txt").textContent = isEn ? "Modules" : "جداول الأقسام";
    document.getElementById("nav3Txt").textContent = isEn ? "ERP Builder" : "صانع النظام";
    var subEl = document.getElementById("appSubTitle");
    if (subEl) subEl.textContent = isEn ? "Commercial POS, Inventory & Accounting ERP" : "منظومة إدارة المبيعات والمخازن والحسابات";
    var bl = document.getElementById("branchLbl");
    if (bl) bl.textContent = isEn ? "🏢 Active Branch:" : "🏢 الفرع النشط:";
    var zr = document.getElementById("zRepBtnTxt");
    if (zr) zr.textContent = isEn ? "Shift Z-Report" : "تقرير الوردية Z-Report";
    renderBranchSelector();
  }

  var langBtn = document.getElementById("langToggleBtn");
  if (langBtn) {
    langBtn.onclick = function() {
      haptic(10);
      state.lang = (state.lang === "en") ? "ar" : "en";
      applyLangDir();
      persist();
      render();
    };
  }

  /* =========================================================
     MODULE 4: CUSTOMER LINKING, STOCK, PAYMENT SYSTEMS & ACCOUNTING
     ========================================================= */
  function findCustomerByPhone(phone) {
    var clean = normalizePhone(phone);
    if (!clean) return null;
    var found = null;
    state.sections.forEach(function(s) {
      if (state.sectionTypes[s] === "people" && !found) {
        (state.sectionRecords[s] || []).forEach(function(r) {
          if (normalizePhone(r.phone) === clean) {
            found = { record: r, section: s };
          }
        });
      }
    });
    return found;
  }

  function findCustomerByName(name) {
    var cleanName = String(name || "").trim().toLowerCase();
    if (!cleanName || cleanName === "عميل نقدي" || cleanName === "cash customer") return null;
    var found = null;
    state.sections.forEach(function(s) {
      if (state.sectionTypes[s] === "people" && !found) {
        (state.sectionRecords[s] || []).forEach(function(r) {
          if (String(r.name || r.title || "").trim().toLowerCase() === cleanName) {
            found = { record: r, section: s };
          }
        });
      }
    });
    return found;
  }

  function getAllPeople() {
    var list = [];
    state.sections.forEach(function(s) {
      if (state.sectionTypes[s] === "people") {
        (state.sectionRecords[s] || []).forEach(function(r) {
          list.push({
            phone: r.phone || "",
            name: r.name || r.title || "",
            debt: roundMoney(r.debt != null ? r.debt : r.amount),
            category: r.category || r.meta || ""
          });
        });
      }
    });
    return list;
  }

  function getAllStock() {
    var list = [];
    state.sections.forEach(function(s) {
      if (state.sectionTypes[s] === "inventory") {
        (state.sectionRecords[s] || []).forEach(function(r) {
          list.push({
            name: r.name || r.title || "",
            sku: r.sku || "",
            qty: Number(r.qty != null ? r.qty : r.amount) || 0,
            cost: Number(r.cost) || 0,
            price: Number(r.price != null ? r.price : r.meta) || 0,
            minAlert: Number(r.minAlert) || 5
          });
        });
      }
    });
    return list;
  }

  function getLowStockItems() {
    return getAllStock().filter(function(item) { return item.qty <= item.minAlert; });
  }

  function updateCustomerLookupBanner() {
    var box = document.getElementById("custLookupBanner");
    if (!box) return;
    var clean = normalizePhone(draft.customerPhone);
    if (!clean) { box.style.display = "none"; return; }
    var match = findCustomerByPhone(clean);
    var linkedInvs = state.savedInvoices.filter(function(iv) { return normalizePhone(iv.customerPhone) === clean; });
    box.style.display = "flex";
    if (match) {
      var r = match.record;
      var debt = roundMoney(r.debt != null ? r.debt : r.amount);
      box.innerHTML =
        '<div><b style="color:#38bdf8">🔗 ' + esc(tr("عميل مسجل برقم الهاتف:", "Linked Customer:")) + ' ' + esc(r.name || r.title) + '</b><br>' +
        '<small style="color:var(--muted)">' + esc(tr("فواتير سابقة:", "Past Invoices:")) + ' <b>' + linkedInvs.length + '</b> • ' + esc(tr("الرصيد الآجل:", "Credit Balance:")) + ' <b style="color:' + (debt > 0 ? "#f59e0b" : "#10b981") + '">' + debt.toLocaleString() + ' ' + esc(cur()) + '</b></small></div>' +
        '<button type="button" class="btn-sm" onclick="openCustomerStatement(' + escAttrJs(clean) + ')">📄 ' + esc(tr("كشف حساب", "Statement")) + '</button>';
    } else {
      box.innerHTML = '<div><b style="color:#10b981">✨ ' + esc(tr("رقم هاتف جديد — سيتم حفظ العميل تلقائياً عند إصدار الفاتورة", "New Phone — Customer auto-saves on invoice creation")) + '</b></div>';
    }
  }

  window.updDraftPhone = function(v) {
    draft.customerPhone = v;
    var match = findCustomerByPhone(v);
    if (match) {
      var r = match.record;
      draft.customer = r.name || r.title || draft.customer;
      var cInp = document.getElementById("draftCustNameInp");
      if (cInp) cInp.value = draft.customer;
    }
    updateCustomerLookupBanner();
  };

  window.selectSavedCustomerByPhone = function(ph) {
    if (!ph) return;
    haptic(8);
    draft.customerPhone = ph;
    var match = findCustomerByPhone(ph);
    if (match) draft.customer = match.record.name || match.record.title || "";
    render();
  };

  window.updDraftCust = function(v) { draft.customer = v; };
  window.updDraftNum = function(v) { draft.number = v; };
  window.updDraftDisc = function(v) { draft.discount = Math.max(0, Number(v) || 0); updateTotalsDom(); };
  window.updItemName = function(i, v) {
    if (draft.items[i]) {
      draft.items[i].name = v;
      var match = getAllStock().find(function(x) { return x.name === v; });
      if (match) draft.items[i].cost = match.cost;
    }
  };
  window.updItemQty = function(i, v) { if (draft.items[i]) { draft.items[i].qty = Number(v) || 0; updateTotalsDom(); } };
  window.updItemPrice = function(i, v) { if (draft.items[i]) { draft.items[i].price = Number(v) || 0; updateTotalsDom(); } };
  window.updCustomVal = function(i, v) { var k = state.extraFields[i]; if (k) draft.customVals[k] = v; };
  window.updSecSearch = function(v) { secSearch = v; renderSecTableAndForm(true); };
  window.updInvSearch = function(v) { invSearch = v; renderSavedInvoicesList(); };
  window.setInvStatusFilter = function(st) { haptic(6); invStatusFilter = st; render(); };

  function totals() {
    var s = 0, cogs = 0;
    draft.items.forEach(function(i) {
      var qn = Number(i.qty) || 0;
      s += qn * (Number(i.price) || 0);
      cogs += qn * (Number(i.cost) || 0);
    });
    s = roundMoney(s);
    cogs = roundMoney(cogs);
    var d = roundMoney(Math.max(0, Number(draft.discount) || 0));
    var a = roundMoney(Math.max(0, s - d));
    var v = hasVat() ? roundMoney(a * (taxPct() / 100)) : 0;
    var t = roundMoney(a + v);
    return { s: s, d: d, v: v, t: t, cogs: cogs, profit: roundMoney(a - cogs) };
  }

  function getDraftPaidAndDue() {
    var tt = totals();
    var st = draft.payStatus || "paid";
    if (st === "credit") {
      return { paid: 0, remaining: tt.t };
    }
    if (st === "partial") {
      var p = roundMoney(Math.min(tt.t, Math.max(0, Number(draft.paidAmount) || 0)));
      return { paid: p, remaining: roundMoney(Math.max(0, tt.t - p)) };
    }
    return { paid: tt.t, remaining: 0 };
  }

  window.changeDraftPayStatus = function(st) {
    haptic(8);
    draft.payStatus = st;
    var tt = totals();
    if (st === "paid") {
      draft.paidAmount = tt.t;
    } else if (st === "credit") {
      draft.paidAmount = 0;
    } else if (st === "partial") {
      if (!draft.paidAmount || draft.paidAmount <= 0 || draft.paidAmount >= tt.t) {
        draft.paidAmount = roundMoney(tt.t * 0.5);
      }
    }
    renderPaymentSystemBox();
  };

  window.updDraftPaidAmount = function(v) {
    var tt = totals();
    var val = roundMoney(Math.min(tt.t, Math.max(0, Number(v) || 0)));
    draft.paidAmount = val;
    var remEl = document.getElementById("partialRemVal");
    if (remEl) remEl.textContent = roundMoney(Math.max(0, tt.t - val)).toLocaleString() + " " + cur();
  };

  window.updDraftPayMethod = function(v) { draft.payMethod = v; };
  window.updDraftDueDate = function(v) { draft.dueDate = v; };

  function renderPaymentSystemBox() {
    var box = document.getElementById("paySystemBox");
    if (!box) return;
    var tt = totals();
    var st = draft.payStatus || "paid";
    var pd = getDraftPaidAndDue();
    var methods = [
      { v: "نقدي", l: tr("نقدي (الخزينة)", "Cash Drawer") },
      { v: "تحويل بنكي / InstaPay", l: tr("تحويل بنكي / InstaPay", "Bank / InstaPay") },
      { v: "محفظة إلكترونية", l: tr("محفظة إلكترونية", "E-Wallet") },
      { v: "بطاقة بنكية", l: tr("بطاقة بنكية POS", "Card / POS") }
    ];
    var methodOpts = methods.map(function(m) {
      return '<option value="' + esc(m.v) + '"' + (draft.payMethod === m.v ? ' selected' : '') + '>' + esc(m.l) + '</option>';
    }).join("");

    if (st === "paid") {
      box.innerHTML =
        '<div class="row2">' +
          '<div><label class="lbl">💳 ' + esc(tr("طريقة التحصيل (مدفوع بالكامل)", "Payment Method (Paid in Full)")) + '</label><select class="inp" onchange="updDraftPayMethod(this.value)">' + methodOpts + '</select></div>' +
          '<div style="display:flex;flex-direction:column;justify-content:center;background:rgba(16,185,129,.12);border:1px solid rgba(16,185,129,.35);border-radius:10px;padding:7px 10px">' +
            '<small style="color:#10b981;font-weight:800">✅ ' + esc(tr("يُضاف بالكامل للخزينة:", "Credited to Drawer:")) + '</small>' +
            '<b style="font-size:14px;color:#10b981" id="paidFullDisp">' + tt.t.toLocaleString() + ' ' + esc(cur()) + '</b>' +
          '</div>' +
        '</div>';
    } else if (st === "partial") {
      box.innerHTML =
        '<div class="row3">' +
          '<div><label class="lbl">💵 ' + esc(tr("المبلغ المدفوع مقدماً *", "Upfront Paid Amount *")) + '</label><input type="number" class="inp" id="partialPaidInp" inputmode="decimal" value="' + pd.paid + '" oninput="updDraftPaidAmount(this.value)"></div>' +
          '<div style="display:flex;flex-direction:column;justify-content:center;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.35);border-radius:10px;padding:7px 10px">' +
            '<small style="color:#ef4444;font-weight:800">⏳ ' + esc(tr("المتبقي آجل (ذمم):", "Remaining Credit:")) + '</small>' +
            '<b style="font-size:13.5px;color:#ef4444" id="partialRemVal">' + pd.remaining.toLocaleString() + ' ' + esc(cur()) + '</b>' +
          '</div>' +
          '<div><label class="lbl">📅 ' + esc(tr("موعد سداد المتبقي", "Due Date")) + '</label><input type="date" class="inp" value="' + esc(draft.dueDate || "") + '" onchange="updDraftDueDate(this.value)"></div>' +
        '</div>' +
        '<div><label class="lbl">💳 ' + esc(tr("طريقة تحصيل الدفعة المقدمة", "Upfront Payment Method")) + '</label><select class="inp" onchange="updDraftPayMethod(this.value)">' + methodOpts + '</select></div>';
    } else {
      box.innerHTML =
        '<div class="row2">' +
          '<div style="display:flex;flex-direction:column;justify-content:center;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.35);border-radius:10px;padding:8px 11px">' +
            '<small style="color:#ef4444;font-weight:800">⏳ ' + esc(tr("فاتورة آجلة بالكامل (تُضاف لذمم العميل):", "Full Credit Invoice (Added to Client AR):")) + '</small>' +
            '<b style="font-size:14.5px;color:#ef4444" id="creditFullDisp">' + tt.t.toLocaleString() + ' ' + esc(cur()) + '</b>' +
          '</div>' +
          '<div><label class="lbl">📅 ' + esc(tr("تاريخ الاستحقاق المتفق عليه", "Agreed Due Date")) + '</label><input type="date" class="inp" value="' + esc(draft.dueDate || "") + '" onchange="updDraftDueDate(this.value)"></div>' +
        '</div>';
    }
  }

  function currentPreviewInv() {
    if (prevInv) return prevInv;
    var x = totals();
    var pd = getDraftPaidAndDue();
    return {
      number: draft.number,
      branch: currentWorkingBranch(),
      customer: draft.customer || tr("عميل نقدي", "Cash Customer"),
      customerPhone: draft.customerPhone || "",
      payStatus: draft.payStatus || "paid",
      payMethod: draft.payMethod || "نقدي",
      paidAmount: pd.paid,
      dueDate: draft.dueDate || "",
      date: new Date().toLocaleDateString(state.lang === "en" ? "en-US" : "ar-EG"),
      items: draft.items.slice(),
      customVals: Object.assign({}, draft.customVals),
      discount: x.d,
      vat: x.v,
      subtotal: x.s,
      cogs: x.cogs,
      total: x.t,
      hasVat: hasVat(),
      hasQr: hasQr()
    };
  }

  function updateTotalsDom() {
    var tt = totals();
    if (draft.payStatus === "paid") draft.paidAmount = tt.t;
    else if (draft.payStatus === "credit") draft.paidAmount = 0;
    else if (draft.payStatus === "partial" && draft.paidAmount > tt.t) draft.paidAmount = tt.t;

    var sEl = document.getElementById("invSubVal");
    var vEl = document.getElementById("invVatVal");
    var tEl = document.getElementById("invTotVal");
    var pEl = document.getElementById("invProfVal");
    if (sEl) sEl.textContent = tt.s.toLocaleString() + " " + cur();
    if (vEl) vEl.textContent = tt.v.toLocaleString() + " " + cur();
    if (tEl) tEl.textContent = tt.t.toLocaleString() + " " + cur();
    if (pEl) pEl.textContent = tt.profit.toLocaleString() + " " + cur();

    var pfEl = document.getElementById("paidFullDisp");
    if (pfEl) pfEl.textContent = tt.t.toLocaleString() + " " + cur();
    var cfEl = document.getElementById("creditFullDisp");
    if (cfEl) cfEl.textContent = tt.t.toLocaleString() + " " + cur();
    var pInp = document.getElementById("partialPaidInp");
    if (pInp) {
      pInp.value = draft.paidAmount;
      updDraftPaidAmount(draft.paidAmount);
    }
  }

  window.addBlankItem = function() {
    haptic(8);
    var idx = draft.items.length;
    draft.items.push({ name: "", qty: 1, cost: 0, price: 100 });
    var box = document.getElementById("itemsContainer");
    if (box) {
      var rowHtml = '<div class="item-row" id="itemRow_' + idx + '">' +
        '<input class="inp" id="itName_' + idx + '" enterkeyhint="next" placeholder="' + esc(tr("اسم الصنف", "Item name")) + '" oninput="updItemName(' + idx + ',this.value)">' +
        '<input class="inp" type="number" inputmode="numeric" enterkeyhint="next" value="1" oninput="updItemQty(' + idx + ',this.value)">' +
        '<input class="inp" type="number" inputmode="decimal" enterkeyhint="done" value="100" oninput="updItemPrice(' + idx + ',this.value)">' +
        '<button type="button" class="del" onclick="delDraftItem(' + idx + ')">×</button>' +
      '</div>';
      box.insertAdjacentHTML("beforeend", rowHtml);
      updateTotalsDom();
      var inp = document.getElementById("itName_" + idx);
      if (inp) inp.focus();
    } else {
      render();
    }
  };

  window.delDraftItem = function(i) {
    if (draft.items.length > 1) {
      haptic(10);
      draft.items.splice(i, 1);
      render();
    }
  };

  window.applyVipDisc = function() {
    haptic(12);
    draft.discount = roundMoney(totals().s * 0.1);
    var dInp = document.getElementById("discInp");
    if (dInp) dInp.value = draft.discount;
    updateTotalsDom();
    notify(tr("تم تطبيق خصم VIP 10% ⭐", "VIP 10% discount applied ⭐"));
  };

  window.setTab = function(t) { haptic(8); tab = t; render(); };
  window.setInvTab = function(m) {
    haptic(8);
    invTab = m;
    if (m === "write" && editingInvIdx === null) prevInv = null;
    render();
  };
  window.openModuleTile = function(idx) {
    haptic(10);
    activeSec = state.sections[idx] || state.sections[0] || "";
    secSearch = "";
    editingSecRecIdx = null;
    tab = 2;
    render();
  };
  window.openNewInvoiceQuick = function() {
    haptic(10);
    editingInvIdx = null;
    prevInv = null;
    invTab = "write";
    tab = 1;
    render();
  };
  window.resetDraftAndWrite = function() {
    prevInv = null;
    editingInvIdx = null;
    setInvTab("write");
  };
  window.openSavedInv = function(i) {
    haptic(8);
    closeModal();
    editingInvIdx = null;
    prevInv = state.savedInvoices[i];
    invTab = "preview";
    render();
  };
  window.selectSecIdx = function(i) {
    haptic(8);
    activeSec = state.sections[i] || "";
    secSearch = "";
    editingSecRecIdx = null;
    render();
  };

  function calcInvoiceUnpaidAmount(inv) {
    if (!inv || inv.payStatus === "returned") return 0;
    var tot = roundMoney(inv.total);
    if (inv.payStatus === "paid") return 0;
    if (inv.payStatus === "credit") {
      var paidC = inv.paidAmount != null ? roundMoney(inv.paidAmount) : 0;
      return roundMoney(Math.max(0, tot - paidC));
    }
    var paidP = inv.paidAmount != null ? roundMoney(inv.paidAmount) : roundMoney(tot * 0.5);
    return roundMoney(Math.max(0, tot - paidP));
  }

  function revertInvoiceSideEffects(inv) {
    if (!inv || inv.payStatus === "returned") return;
    (inv.items || []).forEach(function(it) {
      state.sections.forEach(function(s) {
        if (state.sectionTypes[s] === "inventory") {
          (state.sectionRecords[s] || []).forEach(function(rec) {
            var rName = rec.name || rec.title;
            if (rName === it.name) {
              var curQty = Number(rec.qty != null ? rec.qty : rec.amount) || 0;
              var restored = curQty + (Number(it.qty) || 0);
              rec.qty = restored;
              rec.amount = restored;
            }
          });
        }
      });
    });

    var oldDebt = calcInvoiceUnpaidAmount(inv);
    var oldPhone = normalizePhone(inv.customerPhone);
    var existing = oldPhone ? findCustomerByPhone(oldPhone) : findCustomerByName(inv.customer);
    if (existing) {
      var rec = existing.record;
      rec.debt = roundMoney(Math.max(0, (Number(rec.debt != null ? rec.debt : rec.amount) || 0) - oldDebt));
      rec.amount = rec.debt;
      rec.invoicesCount = Math.max(0, (Number(rec.invoicesCount) || 1) - 1);
    }
  }

  window.returnSavedInv = function(i) {
    var inv = state.savedInvoices[i];
    if (!inv || inv.payStatus === "returned") return;
    haptic(12);
    revertInvoiceSideEffects(inv);
    inv.payStatus = "returned";
    inv.paidAmount = 0;

    var retSec = state.sections.find(function(s) { return state.sectionTypes[s] === "returns"; });
    if (retSec) {
      var itemsSummary = (inv.items || []).map(function(it) { return it.name + " (" + it.qty + ")"; }).join(" + ");
      state.sectionRecords[retSec].unshift({
        invNum: inv.number,
        customer: inv.customer,
        items: itemsSummary,
        amount: roundMoney(inv.total),
        date: new Date().toLocaleDateString(state.lang === "en" ? "en-US" : "ar-EG")
      });
    }

    logSync("↩️ " + tr("مرتجع مبيعات للفاتورة: ", "Sales return for invoice: ") + inv.number + " (" + inv.customer + ")");
    persist();
    render();
    notify("↩️ " + tr("تم تسجيل مرتجع المبيعات وإعادة الكميات للمخزون!", "Sales return recorded & stock restored!"));
  };

  window.openReceivePaymentModal = function(i) {
    var inv = state.savedInvoices[i];
    if (!inv) return;
    var rem = calcInvoiceUnpaidAmount(inv);
    if (rem <= 0) { notify(tr("هذه الفاتورة مسددة بالكامل بالفعل", "Invoice already fully paid")); return; }
    haptic(10);
    document.getElementById("modalContainer").innerHTML =
      '<div class="modal-bg" onclick="if(event.target===this)closeModal()">' +
        '<div class="modal-box" style="max-width:400px">' +
          '<div class="card-hdr"><b class="card-title">💵 ' + esc(tr("سند قبض وتحصيل دفعة", "Payment Receipt")) + '</b><button type="button" class="btn-sm" onclick="closeModal()">✕</button></div>' +
          '<p style="font-size:12.5px;color:var(--muted);margin:0 0 8px">' + esc(tr("الفاتورة:", "Invoice:")) + ' <b>' + esc(inv.number) + '</b> • ' + esc(inv.customer) + '<br>' + esc(tr("المبلغ المتبقي آجل:", "Remaining Credit Balance:")) + ' <b style="color:#f59e0b">' + rem.toLocaleString() + ' ' + esc(cur()) + '</b></p>' +
          '<label class="lbl">' + esc(tr("المبلغ المحصّل الآن:", "Amount Collected Now:")) + '</label>' +
          '<input type="number" class="inp" id="payCollectInp" value="' + rem + '" max="' + rem + '">' +
          '<button type="button" class="btn btn-ok" style="margin-top:10px" onclick="confirmReceivePayment(' + i + ')">✅ ' + esc(tr("تأكيد التحصيل وتحديث الرصيد", "Confirm Collection")) + '</button>' +
        '</div>' +
      '</div>';
  };

  window.confirmReceivePayment = function(i) {
    var inv = state.savedInvoices[i];
    if (!inv) { closeModal(); return; }
    var amt = roundMoney(Math.max(0, Number(document.getElementById("payCollectInp").value) || 0));
    var rem = calcInvoiceUnpaidAmount(inv);
    var actual = roundMoney(Math.min(amt, rem));
    if (actual <= 0) { closeModal(); return; }

    var prevPaid = inv.paidAmount != null ? roundMoney(inv.paidAmount) : (inv.payStatus === "credit" ? 0 : roundMoney((Number(inv.total) || 0) * 0.5));
    inv.paidAmount = roundMoney(prevPaid + actual);
    inv.payStatus = (inv.paidAmount >= roundMoney(inv.total)) ? "paid" : "partial";

    var ph = normalizePhone(inv.customerPhone);
    var match = ph ? findCustomerByPhone(ph) : findCustomerByName(inv.customer);
    if (match) {
      var rec = match.record;
      rec.debt = roundMoney(Math.max(0, (Number(rec.debt != null ? rec.debt : rec.amount) || 0) - actual));
      rec.amount = rec.debt;
    }

    logSync("💵 " + tr("سند قبض للفاتورة ", "Payment receipt for ") + inv.number + ": +" + actual + " " + cur());
    persist();
    closeModal();
    render();
    notify("💵 " + tr("تم تسجيل التحصيل وتحديث الخزينة وكشف حساب العميل!", "Payment collected & drawer/client updated!"));
  };

  window.editSavedInv = function(i) {
    var inv = state.savedInvoices[i];
    if (!inv) return;
    haptic(10);
    editingInvIdx = i;
    prevInv = null;
    var st = inv.payStatus === "returned" ? "paid" : (inv.payStatus || "paid");
    var tot = roundMoney(inv.total);
    var pAmt = inv.paidAmount != null ? roundMoney(inv.paidAmount) : (st === "credit" ? 0 : (st === "partial" ? roundMoney(tot * 0.5) : tot));
    draft = {
      number: inv.number,
      customerPhone: inv.customerPhone || "",
      customer: inv.customer || "",
      payStatus: st,
      payMethod: inv.payMethod || "نقدي",
      paidAmount: pAmt,
      dueDate: inv.dueDate || "",
      discount: Number(inv.discount) || 0,
      customVals: Object.assign({}, inv.customVals || {}),
      items: JSON.parse(JSON.stringify(inv.items && inv.items.length ? inv.items : [getFirstStockItem()]))
    };
    tab = 1;
    invTab = "write";
    render();
    notify("✏️ " + tr("وضع تعديل الفاتورة: ", "Editing invoice: ") + inv.number);
  };

  window.cancelEditInv = function() {
    haptic(8);
    editingInvIdx = null;
    draft = makeFreshDraft();
    render();
    notify(tr("تم إلغاء التعديل", "Edit cancelled"));
  };

  window.askDeleteSavedInv = function(i) {
    var inv = state.savedInvoices[i];
    if (!inv) return;
    haptic(12);
    document.getElementById("modalContainer").innerHTML =
      '<div class="modal-bg" onclick="if(event.target===this)closeModal()">' +
        '<div class="modal-box" style="max-width:400px;text-align:center">' +
          '<div style="font-size:34px;margin-bottom:6px">🗑️</div>' +
          '<h3 style="margin:0 0 6px">' + esc(tr("تأكيد حذف الفاتورة", "Confirm Delete Invoice")) + '</h3>' +
          '<p style="font-size:13px;color:var(--muted);margin:0 0 12px">' +
            esc(tr("هل أنت متأكد من حذف الفاتورة", "Are you sure you want to delete invoice")) +
            ' <b style="color:var(--brand)">' + esc(inv.number) + '</b> (' + esc(inv.customer) + ')؟<br>' +
            '<small>' + esc(tr("سيتم إعادة الكميات للمخزون وتحديث رصيد العميل تلقائياً.", "Stock quantities and customer balance will be restored automatically.")) + '</small>' +
          '</p>' +
          '<div class="row2">' +
            '<button type="button" class="btn btn-del" onclick="confirmDeleteSavedInv(' + i + ')">🗑️ ' + esc(tr("نعم، احذف", "Yes, Delete")) + '</button>' +
            '<button type="button" class="btn btn-sec" onclick="closeModal()">' + esc(tr("إلغاء", "Cancel")) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  };

  window.confirmDeleteSavedInv = function(i) {
    var inv = state.savedInvoices[i];
    if (!inv) { closeModal(); return; }
    revertInvoiceSideEffects(inv);
    state.savedInvoices.splice(i, 1);
    if (editingInvIdx === i) { editingInvIdx = null; draft = makeFreshDraft(); }
    if (prevInv && prevInv.number === inv.number) prevInv = null;
    logSync(tr("حذف الفاتورة: ", "Deleted invoice: ") + inv.number);
    persist();
    closeModal();
    render();
    notify("🗑️ " + tr("تم حذف الفاتورة وإعادة الكميات للمخزون!", "Invoice deleted & stock restored!"));
  };

  window.toggleCalc = function() {
    haptic(8);
    calcOpen = !calcOpen;
    document.getElementById("calcBox").style.display = calcOpen ? "block" : "none";
  };
  window.calcKey = function(k) {
    haptic(6);
    if (k === "C") calcExpr = "";
    else if (k === "=") {
      try {
        var clean = calcExpr.replace(/[^0-9+\-*/.]/g, "");
        calcExpr = clean ? String(Function("return (" + clean + ")")()) : "";
      } catch (e) { calcExpr = "Error"; }
    } else calcExpr += k;
    document.getElementById("calcDisp").value = calcExpr;
  };

  window.pickStockItem = function(val) {
    if (!val) return;
    haptic(10);
    var parts = val.split("||");
    draft.items.push({ name: parts[0], qty: 1, price: Number(parts[1]) || 0, cost: Number(parts[2]) || 0 });
    render();
  };

  window.scanSkuQuick = function(code) {
    if (!code) return;
    var c = code.trim().toLowerCase();
    var found = getAllStock().find(function(x) {
      return (x.sku && x.sku.toLowerCase() === c) || x.name.toLowerCase().indexOf(c) !== -1;
    });
    if (found) {
      draft.items.push({ name: found.name, qty: 1, cost: found.cost, price: found.price });
      notify("✅ " + found.name);
      render();
    } else {
      notify(tr("لم يتم العثور على الصنف", "Item not found"));
    }
  };

  function calcFinancials() {
    var rev = 0, cogs = 0, paid = 0, credit = 0, exp = 0, retTotal = 0;
    var bFilter = state.activeBranch;
    state.savedInvoices.forEach(function(b) {
      if (bFilter && bFilter !== "ALL" && b.branch && b.branch !== bFilter) return;
      var tot = roundMoney(b.total);
      if (b.payStatus === "returned") { retTotal = roundMoney(retTotal + tot); return; }
      rev = roundMoney(rev + tot);
      cogs = roundMoney(cogs + roundMoney(b.cogs));
      var rem = calcInvoiceUnpaidAmount(b);
      var pAmt = roundMoney(Math.max(0, tot - rem));
      paid = roundMoney(paid + pAmt);
      credit = roundMoney(credit + rem);
    });
    state.sections.forEach(function(s) {
      var tp = state.sectionTypes[s] || "finance";
      if (tp === "finance") {
        (state.sectionRecords[s] || []).forEach(function(r) {
          if (bFilter && bFilter !== "ALL" && r.branch && r.branch !== bFilter) return;
          exp = roundMoney(exp + roundMoney(r.amount));
        });
      }
    });
    var grossProfit = roundMoney(rev - cogs);
    return { rev: rev, cogs: cogs, gross: grossProfit, paid: paid, credit: credit, exp: exp, net: roundMoney(grossProfit - exp), retTotal: retTotal };
  }

  window.openQuickExpenseModal = function() {
    haptic(10);
    document.getElementById("modalContainer").innerHTML =
      '<div class="modal-bg" onclick="if(event.target===this)closeModal()">' +
        '<div class="modal-box" style="max-width:410px">' +
          '<div class="card-hdr"><b class="card-title">💸 ' + esc(tr("سند صرف سريع للفرع النشط", "Quick Branch Expense")) + '</b><button type="button" class="btn-sm" onclick="closeModal()">✕</button></div>' +
          '<div style="display:flex;flex-direction:column;gap:9px">' +
            '<div><label class="lbl">' + esc(tr("بيان المصروف *", "Expense Description *")) + '</label><input type="text" class="inp" id="qExpTitle" placeholder="' + esc(tr("مثال: كهرباء / نقل / ضيافة...", "e.g. Utilities / Delivery...")) + '"></div>' +
            '<div class="row2">' +
              '<div><label class="lbl">' + esc(tr("المبلغ", "Amount")) + ' (' + esc(cur()) + ')</label><input type="number" class="inp" id="qExpAmt" inputmode="decimal" value="200"></div>' +
              '<div><label class="lbl">' + esc(tr("التصنيف", "Category")) + '</label><select class="inp" id="qExpCat"><option value="تشغيل">' + esc(tr("تشغيل", "Operations")) + '</option><option value="رواتب">' + esc(tr("رواتب", "Salaries")) + '</option><option value="إيجار">' + esc(tr("إيجار", "Rent")) + '</option><option value="نثريات">' + esc(tr("نثريات", "Misc")) + '</option></select></div>' +
            '</div>' +
            '<button type="button" class="btn btn-del" onclick="confirmQuickExpense()">💾 ' + esc(tr("تسجيل المصروف وخصمه من الخزينة", "Record Expense")) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  };

  window.confirmQuickExpense = function() {
    var title = (document.getElementById("qExpTitle").value || "").trim();
    var amt = roundMoney(Math.max(0, Number(document.getElementById("qExpAmt").value) || 0));
    var cat = document.getElementById("qExpCat").value || "تشغيل";
    if (!title || amt <= 0) { notify(tr("يرجى إدخال البيان والمبلغ", "Enter title and amount")); return; }
    var finSec = state.sections.find(function(s) { return state.sectionTypes[s] === "finance"; });
    if (!finSec) {
      finSec = tr("المصروفات", "Expenses");
      state.sections.push(finSec);
      state.sectionTypes[finSec] = "finance";
      state.sectionRecords[finSec] = [];
    }
    var br = currentWorkingBranch();
    state.sectionRecords[finSec].unshift({
      title: title, category: cat, meta: cat, amount: amt, method: "نقدي", branch: br,
      date: new Date().toLocaleDateString("ar-EG")
    });
    logSync("💸 " + tr("صرف سريع (", "Quick expense (") + br + "): " + title + " (-" + amt + ")");
    persist();
    closeModal();
    render();
    notify("💸 " + tr("تم تسجيل المصروف وتحديث صافي الربح!", "Expense recorded & profit updated!"));
  };

  window.openZReportModal = function() {
    haptic(12);
    var fin = calcFinancials();
    var brLabel = state.activeBranch === "ALL" ? tr("كافة الفروع (تقرير مجمع)", "All Branches Consolidated") : state.activeBranch;
    var activeInvs = state.savedInvoices.filter(function(b) {
      if (state.activeBranch !== "ALL" && b.branch && b.branch !== state.activeBranch) return false;
      return b.payStatus !== "returned";
    });
    var drawerCash = roundMoney(fin.paid - fin.exp);

    document.getElementById("modalContainer").innerHTML =
      '<div class="modal-bg" onclick="if(event.target===this)closeModal()">' +
        '<div class="modal-box">' +
          '<div class="card-hdr">' +
            '<b class="card-title">🔒 ' + esc(tr("تقرير إغلاق الوردية والخزينة (Z-Report)", "Shift & Cash Drawer Z-Report")) + '</b>' +
            '<button type="button" class="btn-sm" onclick="closeModal()">✕</button>' +
          '</div>' +
          '<div class="receipt" id="printArea" style="font-size:12.5px">' +
            '<div style="text-align:center;border-bottom:1px dashed #94a3b8;padding:10px 10px 8px;margin-bottom:8px">' +
              '<b style="font-size:15px">' + esc(state.profile.orgName || state.appName) + '</b><br>' +
              '<span style="color:#0284c7;font-weight:800">' + esc(brLabel) + '</span><br>' +
              '<small style="color:#64748b">' + new Date().toLocaleString(state.lang === "en" ? "en-US" : "ar-EG") + '</small>' +
            '</div>' +
            '<div style="padding:0 12px 12px">' +
              '<table class="rtable">' +
                '<tr><td>' + esc(tr("عدد الفواتير النشطة:", "Active Invoices Count:")) + '</td><td style="text-align:end"><b>' + activeInvs.length + '</b></td></tr>' +
                '<tr><td>' + esc(tr("إجمالي المبيعات:", "Gross Sales:")) + '</td><td style="text-align:end"><b>' + fin.rev.toLocaleString() + ' ' + esc(cur()) + '</b></td></tr>' +
                '<tr><td>' + esc(tr("تكلفة البضاعة (COGS):", "Cost of Goods Sold:")) + '</td><td style="text-align:end">-' + fin.cogs.toLocaleString() + ' ' + esc(cur()) + '</td></tr>' +
                '<tr><td>' + esc(tr("مجمل ربح المبيعات:", "Gross Profit:")) + '</td><td style="text-align:end;color:#059669"><b>' + fin.gross.toLocaleString() + ' ' + esc(cur()) + '</b></td></tr>' +
                '<tr><td>' + esc(tr("المبيعات المحصلة نقداً:", "Cash Collected:")) + '</td><td style="text-align:end"><b>' + fin.paid.toLocaleString() + ' ' + esc(cur()) + '</b></td></tr>' +
                '<tr><td>' + esc(tr("المبيعات الآجلة (ذمم):", "Credit Sales (AR):")) + '</td><td style="text-align:end;color:#d97706">' + fin.credit.toLocaleString() + ' ' + esc(cur()) + '</td></tr>' +
                '<tr><td>' + esc(tr("المرتجعات:", "Sales Returns:")) + '</td><td style="text-align:end">' + fin.retTotal.toLocaleString() + ' ' + esc(cur()) + '</td></tr>' +
                '<tr><td>' + esc(tr("المصروفات التشغيلية:", "Operating Expenses:")) + '</td><td style="text-align:end;color:#dc2626">-' + fin.exp.toLocaleString() + ' ' + esc(cur()) + '</td></tr>' +
              '</table>' +
              '<div style="background:#0f172a;color:#fff;padding:10px;border-radius:9px;display:flex;justify-content:space-between;font-weight:900;margin-top:6px">' +
                '<span>' + esc(tr("صافي النقدية بالدرج:", "Net Drawer Cash:")) + '</span>' +
                '<span>' + drawerCash.toLocaleString() + ' ' + esc(cur()) + '</span>' +
              '</div>' +
              '<div style="background:#ecfdf5;color:#065f46;border:1px solid #10b981;padding:8px 10px;border-radius:9px;display:flex;justify-content:space-between;font-weight:900;margin-top:6px">' +
                '<span>' + esc(tr("صافي الربح النهائي:", "Net Profit:")) + '</span>' +
                '<span>' + fin.net.toLocaleString() + ' ' + esc(cur()) + '</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="row2" style="margin-top:10px">' +
            '<button type="button" class="btn btn-dark" onclick="window.print()">🖨️ ' + esc(tr("طباعة التقرير", "Print Z-Report")) + '</button>' +
            '<button type="button" class="btn btn-wa" onclick="shareZReportWa(' + fin.rev + ',' + fin.net + ',' + drawerCash + ')">💬 ' + esc(tr("إرسال للمدير واتساب", "Send to Manager")) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  };

  window.shareZReportWa = function(rev, net, drawer) {
    var msg = "*" + (state.profile.orgName || state.appName) + " - Z-Report*\n" +
      "🏢 " + (state.activeBranch === "ALL" ? tr("كافة الفروع", "All Branches") : state.activeBranch) + "\n" +
      "📅 " + new Date().toLocaleDateString("ar-EG") + "\n---\n" +
      "💰 " + tr("إجمالي المبيعات: ", "Total Sales: ") + Number(rev).toLocaleString() + " " + cur() + "\n" +
      "💵 " + tr("صافي الخزينة: ", "Drawer Cash: ") + Number(drawer).toLocaleString() + " " + cur() + "\n" +
      "📈 " + tr("صافي الربح: ", "Net Profit: ") + Number(net).toLocaleString() + " " + cur();
    window.open("https://wa.me/?text=" + encodeURIComponent(msg), "_blank");
  };

  /* =========================================================
     MODULE 5: INVOICE ISSUANCE, CLIENT/SUPPLIER STATEMENT & EXPORT
     ========================================================= */
  window.issueInvoice = function() {
    haptic(18);
    var tt = totals();
    var pd = getDraftPaidAndDue();
    var br = currentWorkingBranch();
    var custName = (draft.customer || "").trim() || tr("عميل نقدي", "Cash Customer");
    var custPhone = normalizePhone(draft.customerPhone);
    var invNum = (draft.number || "").trim() || ((state.profile.invPrefix || "INV-") + (1000 + state.savedInvoices.length + 1));

    var validItems = draft.items.filter(function(it) {
      return (it.name && it.name.trim()) || (Number(it.price) > 0);
    }).map(function(it) {
      return {
        name: (it.name || tr("صنف عام", "General Item")).trim(),
        qty: Math.max(1, Number(it.qty) || 1),
        cost: roundMoney(it.cost),
        price: roundMoney(it.price)
      };
    });

    if (!validItems.length) {
      notify(tr("يرجى إضافة صنف واحد على الأقل", "Please add at least one item"));
      return;
    }

    if (editingInvIdx !== null && state.savedInvoices[editingInvIdx]) {
      revertInvoiceSideEffects(state.savedInvoices[editingInvIdx]);
    }

    var newInv = {
      number: invNum,
      branch: br,
      customer: custName,
      customerPhone: custPhone,
      payStatus: draft.payStatus || "paid",
      payMethod: draft.payMethod || "نقدي",
      paidAmount: pd.paid,
      dueDate: draft.dueDate || "",
      date: new Date().toLocaleDateString(state.lang === "en" ? "en-US" : "ar-EG"),
      items: validItems,
      customVals: Object.assign({}, draft.customVals),
      discount: tt.d,
      vat: tt.v,
      subtotal: tt.s,
      cogs: tt.cogs,
      total: tt.t,
      hasVat: hasVat(),
      hasQr: hasQr()
    };

    validItems.forEach(function(it) {
      state.sections.forEach(function(s) {
        if (state.sectionTypes[s] === "inventory") {
          (state.sectionRecords[s] || []).forEach(function(rec) {
            var rName = rec.name || rec.title;
            if (rName === it.name) {
              var curQty = Number(rec.qty != null ? rec.qty : rec.amount) || 0;
              var nextQty = Math.max(0, curQty - it.qty);
              rec.qty = nextQty;
              rec.amount = nextQty;
            }
          });
        }
      });
    });

    var unpaid = calcInvoiceUnpaidAmount(newInv);
    var peopleSec = state.sections.find(function(s) { return state.sectionTypes[s] === "people"; });
    if (peopleSec && (custPhone || (custName !== "عميل نقدي" && custName !== "Cash Customer"))) {
      var existing = custPhone ? findCustomerByPhone(custPhone) : findCustomerByName(custName);
      if (existing) {
        var r = existing.record;
        if (custName && custName !== "عميل نقدي" && custName !== "Cash Customer") r.name = custName;
        if (custPhone && !r.phone) r.phone = custPhone;
        r.debt = roundMoney((Number(r.debt != null ? r.debt : r.amount) || 0) + unpaid);
        r.amount = r.debt;
        r.invoicesCount = (Number(r.invoicesCount) || 0) + 1;
      } else {
        state.sectionRecords[peopleSec].unshift({
          phone: custPhone || "",
          name: custName,
          category: unpaid > 0 ? tr("عميل آجل", "Credit Client") : tr("عميل مباشر", "Direct Client"),
          debt: unpaid,
          amount: unpaid,
          invoicesCount: 1
        });
      }
    }

    if (editingInvIdx !== null && state.savedInvoices[editingInvIdx]) {
      state.savedInvoices[editingInvIdx] = newInv;
      logSync("✏️ " + tr("تعديل الفاتورة: ", "Updated invoice: ") + invNum + " (" + custName + ")");
      editingInvIdx = null;
    } else {
      state.savedInvoices.unshift(newInv);
      logSync("🧾 " + tr("إصدار فاتورة ", "Issued invoice ") + invNum + " - " + custName + " (" + tt.t + " " + cur() + ")");
    }

    prevInv = newInv;
    draft = makeFreshDraft();
    invTab = "preview";
    persist();
    render();
    notify("✅ " + tr("تم اعتماد الفاتورة وتحديث المخزون والحسابات!", "Invoice saved & stock/ledger updated!"));
  };

  window.openCustomerStatement = function(phoneOrName) {
    haptic(10);
    var cleanPh = normalizePhone(phoneOrName);
    var match = cleanPh ? findCustomerByPhone(cleanPh) : findCustomerByName(phoneOrName);
    var custTitle = match ? (match.record.name || match.record.title) : phoneOrName;
    var custDebt = match ? roundMoney(match.record.debt != null ? match.record.debt : match.record.amount) : 0;

    var clientInvs = state.savedInvoices.map(function(iv, idx) {
      return { iv: iv, idx: idx };
    }).filter(function(entry) {
      if (cleanPh && normalizePhone(entry.iv.customerPhone) === cleanPh) return true;
      return String(entry.iv.customer || "").trim() === String(custTitle || "").trim();
    });

    var totalSales = 0, totalPaid = 0;
    clientInvs.forEach(function(e) {
      if (e.iv.payStatus === "returned") return;
      var t = roundMoney(e.iv.total);
      var rem = calcInvoiceUnpaidAmount(e.iv);
      totalSales = roundMoney(totalSales + t);
      totalPaid = roundMoney(totalPaid + (t - rem));
    });

    var rowsHtml = clientInvs.length ? clientInvs.map(function(e) {
      var iv = e.iv;
      var rem = calcInvoiceUnpaidAmount(iv);
      var stBadge = iv.payStatus === "paid" ? '<span class="badge-st st-ok">' + esc(tr("مدفوع", "Paid")) + '</span>'
        : (iv.payStatus === "partial" ? '<span class="badge-st st-warn">' + esc(tr("جزئي", "Partial")) + '</span>'
        : (iv.payStatus === "returned" ? '<span class="badge-st st-ret">' + esc(tr("مرتجع", "Returned")) + '</span>'
        : '<span class="badge-st st-bad">' + esc(tr("آجل", "Credit")) + '</span>'));
      return '<tr style="cursor:pointer" onclick="openSavedInv(' + e.idx + ')">' +
        '<td><b>' + esc(iv.number) + '</b><br><small style="color:var(--muted)">' + esc(iv.date) + '</small></td>' +
        '<td>' + stBadge + '</td>' +
        '<td><b>' + roundMoney(iv.total).toLocaleString() + '</b></td>' +
        '<td style="color:' + (rem > 0 ? "#ef4444" : "#10b981") + '"><b>' + rem.toLocaleString() + '</b></td>' +
      '</tr>';
    }).join("") : '<tr><td colspan="4" style="text-align:center;color:var(--muted)">' + esc(tr("لا توجد فواتير مسجلة لهذا العميل", "No invoices found")) + '</td></tr>';

    document.getElementById("modalContainer").innerHTML =
      '<div class="modal-bg" onclick="if(event.target===this)closeModal()">' +
        '<div class="modal-box">' +
          '<div class="card-hdr">' +
            '<b class="card-title">📒 ' + esc(tr("كشف حساب عميل تفصيلي", "Customer Account Statement")) + '</b>' +
            '<button type="button" class="btn-sm" onclick="closeModal()">✕</button>' +
          '</div>' +
          '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:10px;margin-bottom:10px">' +
            '<b style="font-size:14.5px;color:var(--brand)">👤 ' + esc(custTitle) + '</b>' +
            (cleanPh ? ' <span style="font-size:12px;color:var(--muted)">(' + esc(cleanPh) + ')</span>' : '') +
            '<div class="kpi3">' +
              '<div class="kpi"><small>' + esc(tr("إجمالي المسحوبات", "Total Billed")) + '</small><b>' + totalSales.toLocaleString() + '</b></div>' +
              '<div class="kpi"><small>' + esc(tr("إجمالي المسدد", "Total Paid")) + '</small><b style="color:#10b981">' + totalPaid.toLocaleString() + '</b></div>' +
              '<div class="kpi"><small>' + esc(tr("المديونية الحالية", "Current Balance")) + '</small><b style="color:' + (custDebt > 0 ? "#ef4444" : "#10b981") + '">' + custDebt.toLocaleString() + '</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="tbl-wrap"><table class="dyn-table" style="min-width:100%">' +
            '<thead><tr><th>' + esc(tr("الفاتورة", "Invoice")) + '</th><th>' + esc(tr("الحالة", "Status")) + '</th><th>' + esc(tr("الإجمالي", "Total")) + '</th><th>' + esc(tr("المتبقي", "Due")) + '</th></tr></thead>' +
            '<tbody>' + rowsHtml + '</tbody>' +
          '</table></div>' +
          '<div class="row2" style="margin-top:10px">' +
            '<button type="button" class="btn btn-wa" onclick="shareCustomerStatementWa(' + escAttrJs(custTitle) + ',' + escAttrJs(cleanPh) + ',' + totalSales + ',' + totalPaid + ',' + custDebt + ')">💬 ' + esc(tr("إرسال الكشف واتساب", "Send Statement WA")) + '</button>' +
            '<button type="button" class="btn btn-sec" onclick="closeModal()">' + esc(tr("إغلاق", "Close")) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  };

  window.shareCustomerStatementWa = function(name, ph, tot, paid, debt) {
    var org = state.profile.orgName || state.appName;
    var msg = "*" + org + " - " + tr("كشف حساب عميل", "Customer Statement") + "*\n" +
      "👤 " + tr("العميل: ", "Client: ") + name + "\n" +
      "📅 " + new Date().toLocaleDateString("ar-EG") + "\n---\n" +
      "🧾 " + tr("إجمالي الفواتير: ", "Total Billed: ") + Number(tot).toLocaleString() + " " + cur() + "\n" +
      "✅ " + tr("إجمالي المدفوع: ", "Total Paid: ") + Number(paid).toLocaleString() + " " + cur() + "\n" +
      "⏳ " + tr("الرصيد المتبقي المستحق: ", "Remaining Balance Due: ") + Number(debt).toLocaleString() + " " + cur();
    var waNum = formatWaPhone(ph);
    var url = waNum ? ("https://wa.me/" + waNum + "?text=" + encodeURIComponent(msg)) : ("https://wa.me/?text=" + encodeURIComponent(msg));
    window.open(url, "_blank");
  };

  function getSupplierLedgerData(supplierName) {
    var target = String(supplierName || "").trim();
    var purchases = [];
    var totalSupply = 0, totalPaidDirect = 0, totalVouchers = 0;

    state.sections.forEach(function(s) {
      if (state.sectionTypes[s] === "purchases") {
        (state.sectionRecords[s] || []).forEach(function(r) {
          if (String(r.supplier || "").trim() === target) {
            var cost = roundMoney(r.cost);
            var isPaid = r.payStatus !== "credit";
            totalSupply = roundMoney(totalSupply + cost);
            if (isPaid) totalPaidDirect = roundMoney(totalPaidDirect + cost);
            purchases.push({
              ref: r.ref || "-",
              item: r.item || "-",
              qty: Number(r.qty) || 0,
              cost: cost,
              payStatus: r.payStatus || "paid",
              date: r.date || ""
            });
          }
        });
      }
    });

    var vouchers = (state.supplierPayments || []).filter(function(vp) {
      return String(vp.supplier || "").trim() === target;
    });
    vouchers.forEach(function(vp) {
      totalVouchers = roundMoney(totalVouchers + roundMoney(vp.amount));
    });

    var totalPaidAll = roundMoney(totalPaidDirect + totalVouchers);
    var balanceDue = roundMoney(Math.max(0, totalSupply - totalPaidAll));

    return {
      supplier: target,
      purchases: purchases,
      vouchers: vouchers,
      totalSupply: totalSupply,
      totalPaidAll: totalPaidAll,
      balanceDue: balanceDue
    };
  }

  window.openSupplierStatement = function(supplierName) {
    haptic(10);
    var data = getSupplierLedgerData(supplierName);
    if (!data.supplier) return;

    var purRows = data.purchases.map(function(p) {
      var isCredit = p.payStatus === "credit";
      return '<tr>' +
        '<td><b>' + esc(p.ref) + '</b><br><small style="color:var(--muted)">' + esc(p.date) + '</small></td>' +
        '<td>' + esc(p.item) + ' <small style="color:var(--muted)">(×' + p.qty + ')</small></td>' +
        '<td><span class="badge-st ' + (isCredit ? "st-warn" : "st-ok") + '">' + esc(isCredit ? tr("آجل", "Credit") : tr("مدفوع", "Paid")) + '</span></td>' +
        '<td><b>' + p.cost.toLocaleString() + '</b></td>' +
      '</tr>';
    }).join("");

    var vchRows = data.vouchers.map(function(v) {
      return '<tr style="background:rgba(16,185,129,.06)">' +
        '<td><b>' + esc(v.id) + '</b><br><small style="color:var(--muted)">' + esc(v.date) + '</small></td>' +
        '<td>💸 ' + esc(tr("سند صرف دفعة للمورد", "Supplier Payment Voucher")) + (v.note ? ' (' + esc(v.note) + ')' : '') + '</td>' +
        '<td><span class="badge-st st-ok">' + esc(tr("سداد", "Paid")) + '</span></td>' +
        '<td style="color:#10b981"><b>-' + roundMoney(v.amount).toLocaleString() + '</b></td>' +
      '</tr>';
    }).join("");

    var bodyRows = (purRows + vchRows) || '<tr><td colspan="4" style="text-align:center;color:var(--muted)">' + esc(tr("لا توجد حركات مسجلة", "No transactions")) + '</td></tr>';

    document.getElementById("modalContainer").innerHTML =
      '<div class="modal-bg" onclick="if(event.target===this)closeModal()">' +
        '<div class="modal-box">' +
          '<div class="card-hdr">' +
            '<b class="card-title">🚚 ' + esc(tr("كشف حساب مشتريات ومورد تفصيلي", "Supplier Purchases Statement")) + '</b>' +
            '<button type="button" class="btn-sm" onclick="closeModal()">✕</button>' +
          '</div>' +
          '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:10px;margin-bottom:10px">' +
            '<b style="font-size:15px;color:var(--brand)">🏢 ' + esc(data.supplier) + '</b>' +
            '<div class="kpi3">' +
              '<div class="kpi"><small>' + esc(tr("إجمالي التوريدات", "Total Purchases")) + '</small><b>' + data.totalSupply.toLocaleString() + '</b></div>' +
              '<div class="kpi"><small>' + esc(tr("إجمالي المسدد", "Total Paid")) + '</small><b style="color:#10b981">' + data.totalPaidAll.toLocaleString() + '</b></div>' +
              '<div class="kpi"><small>' + esc(tr("المتبقي للمورد", "Balance Due")) + '</small><b style="color:' + (data.balanceDue > 0 ? "#ef4444" : "#10b981") + '">' + data.balanceDue.toLocaleString() + '</b></div>' +
            '</div>' +
          '</div>' +
          '<div style="background:var(--inp-bg);border:1px solid var(--border);border-radius:11px;padding:9px;margin-bottom:10px">' +
            '<label class="lbl">💸 ' + esc(tr("تسجيل دفعة سداد للمورد (سند صرف):", "Record Supplier Payment Voucher:")) + '</label>' +
            '<div class="row2">' +
              '<input type="number" class="inp" id="supVoucherAmtInp" value="' + (data.balanceDue > 0 ? data.balanceDue : "") + '" placeholder="' + esc(tr("المبلغ المسدد", "Amount")) + '">' +
              '<input class="inp" id="supVoucherNoteInp" placeholder="' + esc(tr("ملاحظة (نقدي / تحويل)...", "Note (optional)")) + '">' +
            '</div>' +
            '<button type="button" class="btn btn-ok" style="margin-top:7px" onclick="saveSupplierVoucherCore(' + escAttrJs(data.supplier) + ')">✅ ' + esc(tr("اعتماد سند الصرف وتخفيض الرصيد", "Save Payment Voucher")) + '</button>' +
          '</div>' +
          '<div class="tbl-wrap"><table class="dyn-table" style="min-width:100%">' +
            '<thead><tr><th>' + esc(tr("الإذن", "Ref")) + '</th><th>' + esc(tr("البيان / الصنف", "Item")) + '</th><th>' + esc(tr("الحالة", "Status")) + '</th><th>' + esc(tr("القيمة", "Amount")) + '</th></tr></thead>' +
            '<tbody>' + bodyRows + '</tbody>' +
          '</table></div>' +
          '<div class="row2" style="margin-top:10px">' +
            '<button type="button" class="btn btn-wa" onclick="shareSupplierStatementWa(' + escAttrJs(data.supplier) + ')">💬 ' + esc(tr("إرسال الكشف للمورد واتساب", "Send Statement WA")) + '</button>' +
            '<button type="button" class="btn btn-sec" onclick="closeModal()">' + esc(tr("إغلاق", "Close")) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  };

  window.saveSupplierVoucherCore = function(supplierName) {
    var amt = roundMoney(Math.max(0, Number((document.getElementById("supVoucherAmtInp") || {}).value) || 0));
    var note = ((document.getElementById("supVoucherNoteInp") || {}).value || "").trim();
    if (amt <= 0) {
      notify("⚠️ " + tr("يرجى إدخال مبلغ سداد صحيح", "Enter a valid payment amount"));
      return;
    }
    if (!Array.isArray(state.supplierPayments)) state.supplierPayments = [];
    state.supplierPayments.unshift({
      id: "VP-" + Date.now().toString().slice(-4),
      supplier: supplierName,
      amount: amt,
      note: note,
      date: new Date().toLocaleDateString(state.lang === "en" ? "en-US" : "ar-EG")
    });
    logSync("💸 " + tr("سند صرف للمورد ", "Supplier payment to ") + supplierName + ": " + amt + " " + cur());
    persist();
    if (tab === 2) renderSecTableAndForm(false);
    openSupplierStatement(supplierName);
    notify("✅ " + tr("تم تسجيل سند الصرف وتحديث رصيد المورد!", "Payment recorded & supplier balance updated!"));
  };

  window.shareSupplierStatementWa = function(supplierName) {
    var d = getSupplierLedgerData(supplierName);
    var org = state.profile.orgName || state.appName;
    var lines = d.purchases.map(function(p) {
      return "• إذن " + p.ref + " (" + p.date + "): " + p.item + " ×" + p.qty + " = " + p.cost.toLocaleString() + " " + cur() + " [" + (p.payStatus === "credit" ? "آجل" : "مدفوع") + "]";
    }).join("\n");
    var msg = "*" + org + " - " + tr("كشف حساب مورد", "Supplier Statement") + "*\n" +
      "🏢 " + tr("المورد: ", "Supplier: ") + d.supplier + "\n" +
      "📅 " + new Date().toLocaleDateString("ar-EG") + "\n------------------\n" +
      lines + "\n------------------\n" +
      "📦 *" + tr("إجمالي التوريدات: ", "Total Purchases: ") + d.totalSupply.toLocaleString() + " " + cur() + "*\n" +
      "✅ *" + tr("إجمالي المسدد: ", "Total Paid: ") + d.totalPaidAll.toLocaleString() + " " + cur() + "*\n" +
      "⏳ *" + tr("الرصيد المتبقي للمورد: ", "Balance Due: ") + d.balanceDue.toLocaleString() + " " + cur() + "*";
    window.open("https://wa.me/?text=" + encodeURIComponent(msg), "_blank");
  };

  function getStatusMeta(st) {
    if (st === "partial") return { label: tr("مدفوع جزئياً", "Partially Paid"), cls: "inv-st-partial", badgeCls: "st-warn", hexBg: "#fef3c7", hexTxt: "#b45309" };
    if (st === "credit") return { label: tr("آجل (ذمم)", "Credit (Unpaid)"), cls: "inv-st-credit", badgeCls: "st-bad", hexBg: "#fee2e2", hexTxt: "#b91c1c" };
    if (st === "returned") return { label: tr("مرتجع مبيعات", "Sales Return"), cls: "inv-st-ret", badgeCls: "st-ret", hexBg: "#f3e8ff", hexTxt: "#7e22ce" };
    return { label: tr("مدفوع بالكامل", "Paid in Full"), cls: "inv-st-paid", badgeCls: "st-ok", hexBg: "#dcfce7", hexTxt: "#15803d" };
  }

  function renderReceiptHtml(inv) {
    var org = state.profile.orgName || state.appName;
    var stMeta = getStatusMeta(inv.payStatus);
    var rem = calcInvoiceUnpaidAmount(inv);
    var paid = inv.payStatus === "returned" ? 0 : roundMoney(Math.max(0, roundMoney(inv.total) - rem));

    var itemRows = (inv.items || []).map(function(it) {
      var lineTot = roundMoney((Number(it.qty) || 0) * (Number(it.price) || 0));
      return '<tr>' +
        '<td><b>' + esc(it.name) + '</b></td>' +
        '<td style="text-align:center">' + esc(it.qty) + '</td>' +
        '<td style="text-align:center">' + roundMoney(it.price).toLocaleString() + '</td>' +
        '<td style="text-align:end"><b>' + lineTot.toLocaleString() + '</b></td>' +
      '</tr>';
    }).join("");

    var extraHtml = "";
    if (inv.customVals) {
      Object.keys(inv.customVals).forEach(function(k) {
        if (inv.customVals[k]) {
          extraHtml += '<div><span style="color:#64748b">' + esc(k) + ':</span> <b>' + esc(inv.customVals[k]) + '</b></div>';
        }
      });
    }

    var payStripHtml = "";
    if (inv.payStatus === "partial") {
      payStripHtml =
        '<div class="inv-pay-strip">' +
          '<div><small>' + esc(tr("الدفعة المقدمة", "Paid Upfront")) + '</small><b style="color:#15803d">' + paid.toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
          '<div><small>' + esc(tr("المتبقي آجل (ذمم)", "Remaining Credit")) + '</small><b style="color:#b91c1c">' + rem.toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
          '<div><small>' + esc(tr("موعد الاستحقاق", "Due Date")) + '</small><b>' + esc(inv.dueDate || tr("غير محدد", "N/A")) + '</b></div>' +
        '</div>';
    } else if (inv.payStatus === "credit") {
      payStripHtml =
        '<div class="inv-pay-strip">' +
          '<div><small>' + esc(tr("نظام السداد", "Payment Term")) + '</small><b style="color:#b91c1c">' + esc(tr("آجل بالكامل", "Full Credit")) + '</b></div>' +
          '<div><small>' + esc(tr("إجمالي المستحق", "Total Due")) + '</small><b style="color:#b91c1c">' + rem.toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
          '<div><small>' + esc(tr("تاريخ الاستحقاق", "Due Date")) + '</small><b>' + esc(inv.dueDate || tr("عند الطلب", "On Demand")) + '</b></div>' +
        '</div>';
    } else if (inv.payStatus === "paid") {
      payStripHtml =
        '<div class="inv-pay-strip">' +
          '<div><small>' + esc(tr("حالة التحصيل", "Collection Status")) + '</small><b style="color:#15803d">✅ ' + esc(tr("مسددة بالكامل", "Settled")) + '</b></div>' +
          '<div><small>' + esc(tr("طريقة الدفع", "Method")) + '</small><b>' + esc(inv.payMethod || "نقدي") + '</b></div>' +
          '<div><small>' + esc(tr("المبلغ المحصّل", "Amount Paid")) + '</small><b style="color:#15803d">' + paid.toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
        '</div>';
    }

    var qrBlock = "";
    if (inv.hasQr) {
      var serialCode = sha256Mini(org + "|" + inv.number + "|" + inv.total).slice(0, 16);
      qrBlock =
        '<div style="margin-top:10px;padding-top:8px;border-top:1px dashed #cbd5e1;display:flex;justify-content:space-between;align-items:center;gap:8px">' +
          '<div style="font-size:10.5px;color:#475569">' +
            '<b>' + esc(tr("رمز التحقق الرقمي للفاتورة", "Digital Verification Serial")) + '</b><br>' +
            '<span style="font-family:monospace;letter-spacing:1px;color:#0f172a;font-weight:800">' + esc(serialCode) + '</span>' +
          '</div>' +
          '<div style="height:28px;width:110px;background:repeating-linear-gradient(90deg,#0f172a 0px,#0f172a 2px,#fff 2px,#fff 4px,#0f172a 4px,#0f172a 7px,#fff 7px,#fff 9px);border:1px solid #cbd5e1;border-radius:4px"></div>' +
        '</div>';
    }

    return (
      '<div class="receipt" id="printArea">' +
        '<div class="inv-banner">' +
          '<div>' +
            '<h3 class="inv-banner-title">' + esc(org) + '</h3>' +
            '<div class="inv-banner-sub">' +
              '<span>🏢 ' + esc(inv.branch || currentWorkingBranch()) + '</span>' +
              (state.profile.phone ? '<span>📞 ' + esc(state.profile.phone) + '</span>' : '') +
              (state.profile.taxId ? '<span>🏛️ ' + esc(tr("الرقم الضريبي:", "Tax ID:")) + ' ' + esc(state.profile.taxId) + '</span>' : '') +
            '</div>' +
          '</div>' +
          '<div style="text-align:end">' +
            '<span class="inv-status-pill ' + stMeta.cls + '">' + esc(stMeta.label) + '</span>' +
            '<div style="font-size:12px;font-weight:900;margin-top:6px;color:#f8fafc">#' + esc(inv.number) + '</div>' +
            '<div style="font-size:10.5px;color:#cbd5e1">' + esc(inv.date) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="inv-body">' +
          '<div class="inv-meta-grid">' +
            '<div><span style="color:#64748b">' + esc(tr("العميل:", "Customer:")) + '</span> <b>' + esc(inv.customer) + '</b></div>' +
            '<div><span style="color:#64748b">' + esc(tr("الهاتف:", "Phone:")) + '</span> <b dir="ltr">' + esc(inv.customerPhone || "-") + '</b></div>' +
            extraHtml +
          '</div>' +
          payStripHtml +
          '<table class="rtable">' +
            '<thead><tr>' +
              '<th>' + esc(tr("الصنف / البيان", "Item")) + '</th>' +
              '<th style="text-align:center">' + esc(tr("الكمية", "Qty")) + '</th>' +
              '<th style="text-align:center">' + esc(tr("سعر الوحدة", "Unit Price")) + '</th>' +
              '<th style="text-align:end">' + esc(tr("الإجمالي", "Total")) + '</th>' +
            '</tr></thead>' +
            '<tbody>' + itemRows + '</tbody>' +
          '</table>' +
          '<div class="inv-totals-box">' +
            '<div class="inv-tot-row"><span style="color:#475569">' + esc(tr("المجموع الفرعي:", "Subtotal:")) + '</span><b>' + roundMoney(inv.subtotal).toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
            (Number(inv.discount) > 0 ? '<div class="inv-tot-row" style="color:#15803d"><span>' + esc(tr("الخصم:", "Discount:")) + '</span><b>-' + roundMoney(inv.discount).toLocaleString() + ' ' + esc(cur()) + '</b></div>' : '') +
            (inv.hasVat ? '<div class="inv-tot-row"><span style="color:#475569">' + esc(tr("ضريبة القيمة المضافة:", "VAT:")) + '</span><b>+' + roundMoney(inv.vat).toLocaleString() + ' ' + esc(cur()) + '</b></div>' : '') +
            '<div class="inv-grand-row">' +
              '<span>' + esc(tr("الإجمالي النهائي:", "Grand Total:")) + '</span>' +
              '<span>' + roundMoney(inv.total).toLocaleString() + ' ' + esc(cur()) + '</span>' +
            '</div>' +
          '</div>' +
          qrBlock +
          '<div style="text-align:center;font-size:11px;color:#64748b;margin-top:10px;font-weight:700">' +
            esc(tr("شكراً لتعاملكم معنا • نتمنى لكم يوماً سعيداً", "Thank you for your business!")) +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  window.exportReceiptPng = function() {
    haptic(15);
    var inv = currentPreviewInv();
    var org = state.profile.orgName || state.appName;
    var stMeta = getStatusMeta(inv.payStatus);
    var rem = calcInvoiceUnpaidAmount(inv);
    var paid = inv.payStatus === "returned" ? 0 : roundMoney(Math.max(0, roundMoney(inv.total) - rem));

    var items = inv.items || [];
    var W = 620;
    var H = 430 + (items.length * 38) + (inv.payStatus !== "paid" ? 65 : 55);
    var c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    var ctx = c.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, W, 118);
    ctx.fillStyle = state.appColor || "#f59e0b";
    ctx.fillRect(0, 114, W, 5);

    ctx.textAlign = "right";
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 23px system-ui, Tahoma, Arial";
    ctx.fillText(org, W - 24, 42);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "14px system-ui, Tahoma, Arial";
    var subLine = "🏢 " + (inv.branch || currentWorkingBranch()) + (state.profile.phone ? ("   |   📞 " + state.profile.phone) : "");
    ctx.fillText(subLine, W - 24, 70);
    if (state.profile.taxId) {
      ctx.fillText(tr("الرقم الضريبي: ", "Tax ID: ") + state.profile.taxId, W - 24, 94);
    }

    ctx.textAlign = "left";
    ctx.fillStyle = stMeta.hexBg;
    ctx.beginPath();
    ctx.roundRect(24, 22, 165, 30, 15);
    ctx.fill();
    ctx.fillStyle = stMeta.hexTxt;
    ctx.font = "bold 14px system-ui, Tahoma, Arial";
    ctx.textAlign = "center";
    ctx.fillText(stMeta.label, 24 + 82, 42);

    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px monospace";
    ctx.fillText("#" + inv.number, 24, 74);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "13px system-ui, Tahoma, Arial";
    ctx.fillText(inv.date, 24, 96);

    var y = 136;
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(22, y, W - 44, 88, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "right";
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 15px system-ui, Tahoma, Arial";
    ctx.fillText(tr("العميل: ", "Client: ") + inv.customer, W - 36, y + 28);
    if (inv.customerPhone) {
      ctx.fillStyle = "#475569";
      ctx.font = "14px system-ui, Tahoma, Arial";
      ctx.fillText(tr("الهاتف: ", "Phone: ") + inv.customerPhone, W - 36, y + 52);
    }

    ctx.textAlign = "left";
    ctx.fillStyle = "#15803d";
    ctx.font = "bold 14px system-ui, Tahoma, Arial";
    ctx.fillText(tr("المدفوع: ", "Paid: ") + paid.toLocaleString() + " " + cur(), 36, y + 28);
    if (rem > 0) {
      ctx.fillStyle = "#b91c1c";
      ctx.fillText(tr("المتبقي آجل: ", "Remaining: ") + rem.toLocaleString() + " " + cur(), 36, y + 52);
      if (inv.dueDate) {
        ctx.fillStyle = "#475569";
        ctx.font = "13px system-ui, Tahoma, Arial";
        ctx.fillText(tr("الاستحقاق: ", "Due: ") + inv.dueDate, 36, y + 74);
      }
    } else {
      ctx.fillStyle = "#475569";
      ctx.font = "13px system-ui, Tahoma, Arial";
      ctx.fillText(tr("الطريقة: ", "Method: ") + (inv.payMethod || "نقدي"), 36, y + 52);
    }

    y += 106;
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(22, y, W - 44, 34);
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 14px system-ui, Tahoma, Arial";
    ctx.textAlign = "right";
    ctx.fillText(tr("الصنف", "Item"), W - 34, y + 22);
    ctx.textAlign = "center";
    ctx.fillText(tr("الكمية", "Qty"), 270, y + 22);
    ctx.fillText(tr("السعر", "Price"), 175, y + 22);
    ctx.textAlign = "left";
    ctx.fillText(tr("الإجمالي", "Total"), 34, y + 22);

    y += 34;
    items.forEach(function(it, idx) {
      if (idx % 2 === 1) {
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(22, y, W - 44, 36);
      }
      ctx.strokeStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.moveTo(22, y + 36);
      ctx.lineTo(W - 22, y + 36);
      ctx.stroke();

      var lineTot = roundMoney((Number(it.qty) || 0) * (Number(it.price) || 0));
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 14px system-ui, Tahoma, Arial";
      ctx.textAlign = "right";
      ctx.fillText(String(it.name || "").slice(0, 28), W - 34, y + 23);
      ctx.font = "14px system-ui, Tahoma, Arial";
      ctx.textAlign = "center";
      ctx.fillText(String(it.qty), 270, y + 23);
      ctx.fillText(roundMoney(it.price).toLocaleString(), 175, y + 23);
      ctx.font = "bold 14px system-ui, Tahoma, Arial";
      ctx.textAlign = "left";
      ctx.fillText(lineTot.toLocaleString(), 34, y + 23);
      y += 36;
    });

    y += 16;
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.roundRect(22, y, W - 44, 48, 10);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 18px system-ui, Tahoma, Arial";
    ctx.textAlign = "right";
    ctx.fillText(tr("الإجمالي النهائي المستحق:", "Grand Total:"), W - 38, y + 30);
    ctx.textAlign = "left";
    ctx.fillStyle = state.appColor || "#f59e0b";
    ctx.fillText(roundMoney(inv.total).toLocaleString() + " " + cur(), 38, y + 30);

    y += 74;
    ctx.textAlign = "center";
    ctx.fillStyle = "#64748b";
    ctx.font = "bold 13px system-ui, Tahoma, Arial";
    ctx.fillText(tr("شكراً لتعاملكم معنا • فاتورة إلكترونية معتمدة", "Thank you for your business!"), W / 2, y);

    var dataUrl = c.toDataURL("image/png");
    var a = document.createElement("a");
    a.href = dataUrl;
    a.download = (inv.number || "Invoice") + ".png";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    notify("🖼️ " + tr("تم تصدير الفاتورة كصورة عالية الدقة PNG!", "Invoice exported as high-res PNG!"));
  };

  window.shareInvoiceWa = function() {
    haptic(12);
    var inv = currentPreviewInv();
    var org = state.profile.orgName || state.appName;
    var stMeta = getStatusMeta(inv.payStatus);
    var rem = calcInvoiceUnpaidAmount(inv);
    var paid = inv.payStatus === "returned" ? 0 : roundMoney(Math.max(0, roundMoney(inv.total) - rem));

    var lines = (inv.items || []).map(function(it) {
      return "• " + it.name + " (" + it.qty + " × " + roundMoney(it.price) + ") = " + roundMoney(it.qty * it.price) + " " + cur();
    }).join("\n");

    var msg = "*" + org + "*\n" +
      "🧾 *" + tr("فاتورة رقم: ", "Invoice #: ") + inv.number + "*\n" +
      "📌 *" + tr("الحالة: ", "Status: ") + stMeta.label + "*\n" +
      "📅 " + inv.date + " | 🏢 " + (inv.branch || currentWorkingBranch()) + "\n" +
      "👤 " + tr("العميل: ", "Client: ") + inv.customer + "\n" +
      "------------------\n" +
      lines + "\n" +
      "------------------\n" +
      "💰 *" + tr("الإجمالي النهائي: ", "Grand Total: ") + roundMoney(inv.total).toLocaleString() + " " + cur() + "*\n" +
      "✅ *" + tr("المدفوع: ", "Paid: ") + paid.toLocaleString() + " " + cur() + "*\n" +
      (rem > 0 ? ("⏳ *" + tr("المتبقي آجل: ", "Remaining Credit: ") + rem.toLocaleString() + " " + cur() + "*\n") : "") +
      (inv.dueDate && rem > 0 ? ("📆 *" + tr("تاريخ الاستحقاق: ", "Due Date: ") + inv.dueDate + "*\n") : "") +
      "\n" + tr("شكراً لتعاملكم معنا 🙏", "Thank you for your business 🙏");

    var waNum = formatWaPhone(inv.customerPhone);
    var url = waNum ? ("https://wa.me/" + waNum + "?text=" + encodeURIComponent(msg)) : ("https://wa.me/?text=" + encodeURIComponent(msg));
    window.open(url, "_blank");
  };

  window.exportInvoicesCsv = function() {
    haptic(12);
    var headers = [
      tr("رقم الفاتورة", "Invoice #"),
      tr("التاريخ", "Date"),
      tr("الفرع", "Branch"),
      tr("العميل", "Customer"),
      tr("الهاتف", "Phone"),
      tr("نظام السداد", "Payment Status"),
      tr("طريقة الدفع", "Method"),
      tr("الإجمالي", "Total"),
      tr("المدفوع", "Paid"),
      tr("المتبقي آجل", "Remaining Credit"),
      tr("تاريخ الاستحقاق", "Due Date"),
      tr("مجمل الربح", "Gross Profit")
    ];
    var rows = [headers.join(",")];
    state.savedInvoices.forEach(function(iv) {
      var stMeta = getStatusMeta(iv.payStatus);
      var rem = calcInvoiceUnpaidAmount(iv);
      var paid = iv.payStatus === "returned" ? 0 : roundMoney(Math.max(0, roundMoney(iv.total) - rem));
      var prof = iv.payStatus === "returned" ? 0 : roundMoney((roundMoney(iv.subtotal) - roundMoney(iv.discount)) - roundMoney(iv.cogs));
      var cols = [
        iv.number, iv.date, iv.branch || "", iv.customer, iv.customerPhone || "",
        stMeta.label, iv.payMethod || "", roundMoney(iv.total), paid, rem, iv.dueDate || "", prof
      ].map(function(v) { return '"' + String(v).replace(/"/g, '""') + '"'; });
      rows.push(cols.join(","));
    });
    var blob = new Blob(["\uFEFF" + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "Invoices_Ledger_" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify("📊 " + tr("تم تصدير سجل الفواتير والمقبوضات والآجل CSV!", "Invoices & AR ledger exported to CSV!"));
  };

  /* =========================================================
     MODULE 6: DYNAMIC SECTION TABLES, CRUD & STOCK AUTOMATION
     ========================================================= */
  function getSectionSchema(secType) {
    if (secType === "returns") {
      return {
        badge: tr("مرتجعات المبيعات", "Sales Returns"),
        cols: [
          { key: "invNum", label: tr("رقم الفاتورة", "Invoice #"), type: "text", req: true },
          { key: "customer", label: tr("العميل", "Customer"), type: "text", req: true },
          { key: "items", label: tr("الأصناف المرتجعة", "Returned Items"), type: "text", req: true },
          { key: "amount", label: tr("قيمة المرتجع", "Return Value"), type: "number", req: true },
          { key: "date", label: tr("تاريخ الارتجاع", "Return Date"), type: "text", req: false }
        ]
      };
    }
    if (secType === "people") {
      return {
        badge: tr("العملاء والذمم", "Clients & AR"),
        cols: [
          { key: "phone", label: tr("رقم الهاتف", "Phone"), type: "tel", req: false },
          { key: "name", label: tr("اسم العميل", "Client Name"), type: "text", req: true },
          { key: "category", label: tr("التصنيف", "Category"), type: "text", req: false },
          { key: "debt", label: tr("الرصيد الآجل", "Credit Balance"), type: "number", req: false }
        ]
      };
    }
    if (secType === "inventory") {
      return {
        badge: tr("المخازن والأصناف", "Inventory & SKUs"),
        cols: [
          { key: "sku", label: tr("الكود SKU", "SKU"), type: "text", req: false },
          { key: "name", label: tr("اسم الصنف", "Item Name"), type: "text", req: true },
          { key: "qty", label: tr("الكمية المتاحة", "Qty"), type: "number", req: true },
          { key: "cost", label: tr("سعر التكلفة", "Cost"), type: "number", req: false },
          { key: "price", label: tr("سعر البيع", "Sell Price"), type: "number", req: true },
          { key: "minAlert", label: tr("حد التنبيه", "Min Alert"), type: "number", req: false }
        ]
      };
    }
    if (secType === "purchases") {
      return {
        badge: tr("المشتريات والتوريد", "Purchases & Supply"),
        cols: [
          { key: "ref", label: tr("رقم الإذن", "PO #"), type: "text", req: false },
          { key: "supplier", label: tr("المورد", "Supplier"), type: "text", req: true },
          { key: "item", label: tr("الصنف المورّد", "Supplied Item"), type: "text", req: true },
          { key: "qty", label: tr("الكمية", "Qty"), type: "number", req: true },
          { key: "cost", label: tr("إجمالي التكلفة", "Total Cost"), type: "number", req: true },
          { key: "payStatus", label: tr("حالة السداد", "Payment"), type: "select", opts: ["paid", "credit"] }
        ]
      };
    }
    if (secType === "tasks") {
      return {
        badge: tr("المهام والطلبيات", "Tasks & Orders"),
        cols: [
          { key: "title", label: tr("عنوان المهمة / الطلب", "Task / Order"), type: "text", req: true },
          { key: "customerPhone", label: tr("هاتف العميل", "Client Phone"), type: "tel", req: false },
          { key: "due", label: tr("الموعد", "Due Time"), type: "text", req: false },
          { key: "value", label: tr("القيمة التقديرية", "Est. Value"), type: "number", req: false }
        ]
      };
    }
    return {
      badge: tr("المصروفات والتشغيل", "Expenses & Ops"),
      cols: [
        { key: "title", label: tr("بيان المصروف", "Description"), type: "text", req: true },
        { key: "category", label: tr("البند", "Category"), type: "text", req: false },
        { key: "amount", label: tr("المبلغ", "Amount"), type: "number", req: true },
        { key: "method", label: tr("طريقة الدفع", "Method"), type: "text", req: false }
      ]
    };
  }

  window.saveSecRecord = function() {
    if (!activeSec) return;
    haptic(14);
    var secType = state.sectionTypes[activeSec] || "finance";
    var schema = getSectionSchema(secType);
    var customCols = state.sectionCustomCols[activeSec] || [];
    var rec = {};

    for (var i = 0; i < schema.cols.length; i++) {
      var col = schema.cols[i];
      var el = document.getElementById("secInp_" + col.key);
      var val = el ? el.value.trim() : "";
      if (col.req && !val) {
        notify(tr("يرجى إدخال: ", "Please enter: ") + col.label);
        if (el) el.focus();
        return;
      }
      rec[col.key] = col.type === "number" ? roundMoney(val) : val;
    }

    customCols.forEach(function(cc, ci) {
      var cEl = document.getElementById("secCustInp_" + ci);
      if (cEl) rec["c_" + cc] = cEl.value.trim();
    });

    if (secType === "returns") {
      if (!rec.date) rec.date = new Date().toLocaleDateString("ar-EG");
    } else if (secType === "people") {
      rec.phone = normalizePhone(rec.phone);
      rec.amount = rec.debt;
      rec.invoicesCount = editingSecRecIdx !== null ? (state.sectionRecords[activeSec][editingSecRecIdx].invoicesCount || 0) : 0;
    } else if (secType === "inventory") {
      rec.amount = rec.qty;
      if (!rec.minAlert) rec.minAlert = 5;
    } else if (secType === "finance") {
      rec.branch = currentWorkingBranch();
      rec.date = new Date().toLocaleDateString("ar-EG");
    } else if (secType === "purchases") {
      rec.date = new Date().toLocaleDateString("ar-EG");
      if (editingSecRecIdx === null && rec.item && rec.qty > 0) {
        var invSec = state.sections.find(function(s) { return state.sectionTypes[s] === "inventory"; });
        if (invSec) {
          var unitCost = roundMoney(rec.cost / rec.qty);
          var existingIt = (state.sectionRecords[invSec] || []).find(function(it) {
            return String(it.name || it.title || "").trim() === rec.item;
          });
          if (existingIt) {
            existingIt.qty = (Number(existingIt.qty) || 0) + Number(rec.qty);
            existingIt.amount = existingIt.qty;
            if (unitCost > 0) existingIt.cost = unitCost;
          } else {
            state.sectionRecords[invSec].unshift({
              sku: "PO-" + Math.floor(100 + Math.random() * 900),
              name: rec.item,
              qty: Number(rec.qty),
              amount: Number(rec.qty),
              cost: unitCost,
              price: roundMoney(unitCost * 1.3),
              minAlert: 5
            });
          }
        }
      }
    }

    if (editingSecRecIdx !== null && state.sectionRecords[activeSec][editingSecRecIdx]) {
      state.sectionRecords[activeSec][editingSecRecIdx] = Object.assign({}, state.sectionRecords[activeSec][editingSecRecIdx], rec);
      logSync("✏️ " + tr("تحديث سجل في ", "Updated record in ") + activeSec);
      editingSecRecIdx = null;
    } else {
      state.sectionRecords[activeSec].unshift(rec);
      logSync("➕ " + tr("إضافة سجل جديد في ", "Added record to ") + activeSec);
    }

    persist();
    render();
    notify("✅ " + tr("تم حفظ البيانات بنجاح!", "Record saved successfully!"));
  };

  window.editSecRecord = function(idx) {
    haptic(8);
    editingSecRecIdx = idx;
    render();
  };

  window.cancelEditSecRec = function() {
    haptic(8);
    editingSecRecIdx = null;
    render();
  };

  window.deleteSecRecord = function(idx) {
    haptic(12);
    if (!activeSec || !state.sectionRecords[activeSec]) return;
    state.sectionRecords[activeSec].splice(idx, 1);
    if (editingSecRecIdx === idx) editingSecRecIdx = null;
    persist();
    render();
    notify("🗑️ " + tr("تم حذف السجل", "Record deleted"));
  };

  window.addCustomColToSec = function() {
    var inp = document.getElementById("newCustomColInp");
    var name = (inp ? inp.value : "").trim();
    if (!name || !activeSec) return;
    haptic(10);
    if (!Array.isArray(state.sectionCustomCols[activeSec])) state.sectionCustomCols[activeSec] = [];
    if (state.sectionCustomCols[activeSec].indexOf(name) === -1) {
      state.sectionCustomCols[activeSec].push(name);
      persist();
      render();
      notify("✅ " + tr("تمت إضافة العمود: ", "Column added: ") + name);
    }
  };

  window.removeCustomColFromSec = function(colName) {
    if (!activeSec || !state.sectionCustomCols[activeSec]) return;
    haptic(10);
    state.sectionCustomCols[activeSec] = state.sectionCustomCols[activeSec].filter(function(c) { return c !== colName; });
    persist();
    render();
  };

  window.exportSectionCsv = function() {
    if (!activeSec) return;
    haptic(12);
    var secType = state.sectionTypes[activeSec] || "finance";
    var schema = getSectionSchema(secType);
    var customCols = state.sectionCustomCols[activeSec] || [];
    var headers = schema.cols.map(function(c) { return c.label; }).concat(customCols);
    var rows = [headers.join(",")];
    (state.sectionRecords[activeSec] || []).forEach(function(r) {
      var vals = schema.cols.map(function(c) {
        return '"' + String(r[c.key] != null ? r[c.key] : "").replace(/"/g, '""') + '"';
      }).concat(customCols.map(function(cc) {
        return '"' + String(r["c_" + cc] || "").replace(/"/g, '""') + '"';
      }));
      rows.push(vals.join(","));
    });
    var blob = new Blob(["\uFEFF" + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = activeSec + "_" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify("📊 " + tr("تم تصدير جدول القسم إلى CSV!", "Section exported to CSV!"));
  };

  /* =========================================================
     MODULE 7: UI RENDERERS (DASHBOARD, INVOICES, MODULES, BUILDER)
     ========================================================= */
  function renderDashboard() {
    var fin = calcFinancials();
    var drawerCash = roundMoney(fin.paid - fin.exp);
    var lowItems = hasLowAlertFeature() ? getLowStockItems() : [];
    var totBar = Math.max(1, fin.paid + fin.credit + fin.exp);
    var pPct = Math.round((fin.paid / totBar) * 100);
    var cPct = Math.round((fin.credit / totBar) * 100);
    var ePct = Math.max(0, 100 - pPct - cPct);

    var alertHtml = lowItems.length ? (
      '<div class="alert-box">' +
        '<div><b style="color:#ef4444">⚠️ ' + esc(tr("تنبيه نواقص المخزون:", "Low Stock Alert:")) + ' (' + lowItems.length + ')</b><br>' +
        '<small style="color:var(--muted)">' + lowItems.slice(0, 3).map(function(x) { return esc(x.name) + ' (' + x.qty + ')'; }).join(" • ") + '</small></div>' +
        '<button type="button" class="btn-sm" onclick="openInventoryTab()">📦 ' + esc(tr("مراجعة المخزن", "Inspect Stock")) + '</button>' +
      '</div>'
    ) : "";

    var tilesHtml = state.sections.map(function(sec, idx) {
      var tp = state.sectionTypes[sec] || "finance";
      var cnt = (state.sectionRecords[sec] || []).length;
      var sqCls = tp === "people" ? "sq-people" : (tp === "inventory" ? "sq-inventory" : (tp === "purchases" ? "sq-purchases" : (tp === "tasks" ? "sq-tasks" : (tp === "returns" ? "sq-custom" : "sq-finance"))));
      var ico = tp === "people" ? "👥" : (tp === "inventory" ? "📦" : (tp === "purchases" ? "🚚" : (tp === "tasks" ? "📋" : (tp === "returns" ? "↩️" : "💸"))));
      return (
        '<div class="app-tile" role="button" tabindex="0" onclick="openModuleTile(' + idx + ')">' +
          '<span class="app-tile-badge">' + cnt + '</span>' +
          '<div class="app-squircle ' + sqCls + '">' + ico + '</div>' +
          '<div class="app-tile-name">' + esc(sec) + '</div>' +
          '<div class="app-tile-sub">' + esc(getSectionSchema(tp).badge) + '</div>' +
        '</div>'
      );
    }).join("") +
    '<div class="app-tile" role="button" tabindex="0" onclick="setTab(3)">' +
      '<div class="app-squircle sq-add">+</div>' +
      '<div class="app-tile-name">' + esc(tr("إضافة قسم", "Add Module")) + '</div>' +
      '<div class="app-tile-sub">' + esc(tr("تخصيص النظام", "Customize")) + '</div>' +
    '</div>';

    var logsHtml = state.syncLog.slice(0, 6).map(function(lg) {
      return '<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid var(--border);font-size:11.5px">' +
        '<span>' + esc(lg.msg) + '</span>' +
        '<span style="color:var(--muted);white-space:nowrap">' + esc(lg.ts) + '</span>' +
      '</div>';
    }).join("");

    return (
      '<div class="hero-wallet">' +
        '<div class="hero-wallet-top">' +
          '<div>' +
            '<div class="hero-balance-lbl">💰 ' + esc(tr("صافي النقدية بالخزينة (المحصّل - المصروفات)", "Net Cash Drawer (Collected - Expenses)")) + '</div>' +
            '<div class="hero-balance-val">' + drawerCash.toLocaleString() + ' <span>' + esc(cur()) + '</span></div>' +
          '</div>' +
          '<span class="hero-pill">🏢 ' + esc(state.activeBranch === "ALL" ? tr("كل الفروع", "All Branches") : state.activeBranch) + '</span>' +
        '</div>' +
        '<div class="kpi4">' +
          '<div class="kpi"><small>' + esc(tr("إجمالي المبيعات", "Gross Sales")) + '</small><b>' + fin.rev.toLocaleString() + '</b></div>' +
          '<div class="kpi"><small>' + esc(tr("المحصّل نقداً", "Collected")) + '</small><b style="color:#10b981">' + fin.paid.toLocaleString() + '</b></div>' +
          '<div class="kpi"><small>' + esc(tr("الآجل (ذمم)", "Credit AR")) + '</small><b style="color:#f59e0b">' + fin.credit.toLocaleString() + '</b></div>' +
          '<div class="kpi"><small>' + esc(tr("صافي الربح", "Net Profit")) + '</small><b style="color:' + (fin.net >= 0 ? "#38bdf8" : "#ef4444") + '">' + fin.net.toLocaleString() + '</b></div>' +
        '</div>' +
        '<div class="bar-track" title="Collected / Credit / Expenses">' +
          '<div class="bar-seg" style="width:' + pPct + '%;background:#10b981"></div>' +
          '<div class="bar-seg" style="width:' + cPct + '%;background:#f59e0b"></div>' +
          '<div class="bar-seg" style="width:' + ePct + '%;background:#ef4444"></div>' +
        '</div>' +
        '<div class="quick-dock">' +
          '<button type="button" class="q-act" onclick="openNewInvoiceQuick()"><i>🧾</i><span>' + esc(tr("فاتورة جديدة", "New Invoice")) + '</span></button>' +
          '<button type="button" class="q-act" onclick="openQuickExpenseModal()"><i>💸</i><span>' + esc(tr("صرف سريع", "Quick Expense")) + '</span></button>' +
          '<button type="button" class="q-act" onclick="openZReportModal()"><i>📊</i><span>' + esc(tr("تقرير Z-Report", "Z-Report")) + '</span></button>' +
          '<button type="button" class="q-act" onclick="exportInvoicesCsv()"><i>📥</i><span>' + esc(tr("تصدير Excel", "Export CSV")) + '</span></button>' +
        '</div>' +
      '</div>' +
      alertHtml +
      '<div class="card">' +
        '<div class="card-hdr"><b class="card-title">🧩 ' + esc(tr("وحدات وأقسام المنظومة", "ERP Business Modules")) + '</b><span class="pill-cnt">' + state.sections.length + '</span></div>' +
        '<div class="app-grid">' + tilesHtml + '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-hdr"><b class="card-title">⚡ ' + esc(tr("سجل العمليات الفوري", "Live Activity Log")) + '</b></div>' +
        logsHtml +
      '</div>'
    );
  }

  window.openInventoryTab = function() {
    var idx = state.sections.findIndex(function(s) { return state.sectionTypes[s] === "inventory"; });
    if (idx >= 0) { activeSec = state.sections[idx]; setTab(2); }
  };

  function renderSavedInvoicesList() {
    var box = document.getElementById("savedInvoicesList");
    if (!box) return;
    var qStr = (invSearch || "").trim().toLowerCase();
    var list = state.savedInvoices.map(function(iv, idx) { return { iv: iv, idx: idx }; }).filter(function(entry) {
      var iv = entry.iv;
      if (state.activeBranch !== "ALL" && iv.branch && iv.branch !== state.activeBranch) return false;
      if (invStatusFilter !== "all" && iv.payStatus !== invStatusFilter) return false;
      if (!qStr) return true;
      return String(iv.number || "").toLowerCase().indexOf(qStr) !== -1 ||
        String(iv.customer || "").toLowerCase().indexOf(qStr) !== -1 ||
        String(iv.customerPhone || "").indexOf(qStr) !== -1;
    });

    if (!list.length) {
      box.innerHTML = '<div class="card" style="text-align:center;color:var(--muted)">' + esc(tr("لا توجد فواتير مطابقة لخيارات البحث", "No matching invoices found")) + '</div>';
      return;
    }

    box.innerHTML = list.map(function(entry) {
      var iv = entry.iv;
      var i = entry.idx;
      var stMeta = getStatusMeta(iv.payStatus);
      var rem = calcInvoiceUnpaidAmount(iv);
      var paid = iv.payStatus === "returned" ? 0 : roundMoney(Math.max(0, roundMoney(iv.total) - rem));

      return (
        '<div class="saved-inv-card">' +
          '<div class="saved-inv-top" onclick="openSavedInv(' + i + ')">' +
            '<div>' +
              '<b style="font-size:14px;color:var(--brand)">#' + esc(iv.number) + ' — ' + esc(iv.customer) + '</b>' +
              '<div style="font-size:11px;color:var(--muted);margin-top:2px">📅 ' + esc(iv.date) + ' • 🏢 ' + esc(iv.branch || "") + (iv.customerPhone ? ' • 📞 ' + esc(iv.customerPhone) : '') + '</div>' +
            '</div>' +
            '<span class="badge-st ' + stMeta.badgeCls + '">' + esc(stMeta.label) + '</span>' +
          '</div>' +
          '<div class="saved-inv-cols">' +
            '<div><span style="color:var(--muted);display:block">' + esc(tr("الإجمالي", "Total")) + '</span><b>' + roundMoney(iv.total).toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
            '<div><span style="color:var(--muted);display:block">' + esc(tr("المدفوع", "Paid")) + '</span><b style="color:#10b981">' + paid.toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
            '<div><span style="color:var(--muted);display:block">' + esc(tr("المتبقي آجل", "Remaining")) + '</span><b style="color:' + (rem > 0 ? "#ef4444" : "var(--muted)") + '">' + rem.toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
          '</div>' +
          (iv.dueDate && rem > 0 ? '<div style="font-size:11px;color:#f59e0b;font-weight:800">📅 ' + esc(tr("موعد سداد المتبقي:", "Due Date:")) + ' ' + esc(iv.dueDate) + '</div>' : '') +
          '<div class="saved-inv-actions">' +
            '<button type="button" class="btn-sm" onclick="openSavedInv(' + i + ')">👁️ ' + esc(tr("عرض", "View")) + '</button>' +
            (rem > 0 && iv.payStatus !== "returned" ? '<button type="button" class="btn-sm" style="border-color:#10b981;color:#10b981" onclick="openReceivePaymentModal(' + i + ')">💵 ' + esc(tr("تحصيل دفعة", "Collect")) + '</button>' : '') +
            '<button type="button" class="btn-sm" onclick="editSavedInv(' + i + ')">✏️ ' + esc(tr("تعديل", "Edit")) + '</button>' +
            (iv.payStatus !== "returned" ? '<button type="button" class="btn-sm" style="color:#c084fc" onclick="returnSavedInv(' + i + ')">↩️ ' + esc(tr("مرتجع", "Return")) + '</button>' : '') +
            '<button type="button" class="btn-sm" style="color:#ef4444" onclick="askDeleteSavedInv(' + i + ')">🗑️</button>' +
          '</div>' +
        '</div>'
      );
    }).join("");
  }

  function renderInvoicesTab() {
    var subBar =
      '<div class="subtabs">' +
        '<button type="button" class="stab ' + (invTab === "write" ? "active" : "") + '" onclick="setInvTab(\'write\')">✍️ ' + esc(tr("كتابة فاتورة", "New Invoice")) + '</button>' +
        '<button type="button" class="stab ' + (invTab === "preview" ? "active" : "") + '" onclick="setInvTab(\'preview\')">🧾 ' + esc(tr("معاينة وطباعة", "Preview & Print")) + '</button>' +
        '<button type="button" class="stab ' + (invTab === "list" ? "active" : "") + '" onclick="setInvTab(\'list\')">📚 ' + esc(tr("السجل", "History")) + ' (' + state.savedInvoices.length + ')</button>' +
      '</div>';

    if (invTab === "preview") {
      var pInv = currentPreviewInv();
      return subBar +
        renderReceiptHtml(pInv) +
        '<div class="row3">' +
          '<button type="button" class="btn btn-dark" onclick="window.print()">🖨️ ' + esc(tr("طباعة حرارية", "Print")) + '</button>' +
          '<button type="button" class="btn btn-blue" onclick="exportReceiptPng()">🖼️ ' + esc(tr("حفظ صورة PNG", "Save PNG")) + '</button>' +
          '<button type="button" class="btn btn-wa" onclick="shareInvoiceWa()">💬 ' + esc(tr("واتساب", "WhatsApp")) + '</button>' +
        '</div>' +
        '<button type="button" class="btn btn-sec" onclick="resetDraftAndWrite()">➕ ' + esc(tr("إنشاء فاتورة جديدة", "Create New Invoice")) + '</button>';
    }

    if (invTab === "list") {
      var filters = [
        { k: "all", l: tr("الكل", "All") },
        { k: "paid", l: tr("مدفوع", "Paid") },
        { k: "partial", l: tr("جزئي", "Partial") },
        { k: "credit", l: tr("آجل", "Credit") },
        { k: "returned", l: tr("مرتجع", "Returned") }
      ].map(function(f) {
        return '<button type="button" class="btn-sm" style="' + (invStatusFilter === f.k ? 'background:var(--brand);color:#fff;border-color:var(--brand)' : '') + '" onclick="setInvStatusFilter(\'' + f.k + '\')">' + esc(f.l) + '</button>';
      }).join(" ");

      setTimeout(renderSavedInvoicesList, 0);
      return subBar +
        '<div class="card">' +
          '<div class="row2" style="margin-bottom:8px">' +
            '<input class="inp" placeholder="🔍 ' + esc(tr("بحث برقم الفاتورة أو اسم العميل أو الهاتف...", "Search invoice #, client, phone...")) + '" value="' + esc(invSearch) + '" oninput="updInvSearch(this.value)">' +
            '<button type="button" class="btn btn-ok" style="margin-top:0" onclick="exportInvoicesCsv()">📥 ' + esc(tr("تصدير كشف الفواتير CSV", "Export Invoices CSV")) + '</button>' +
          '</div>' +
          '<div style="display:flex;gap:5px;flex-wrap:wrap">' + filters + '</div>' +
        '</div>' +
        '<div id="savedInvoicesList" style="display:flex;flex-direction:column;gap:10px"></div>';
    }

    var tt = totals();
    var peopleOpts = '<option value="">-- ' + esc(tr("اختر عميل مسجل", "Select saved client")) + ' --</option>' +
      getAllPeople().map(function(p) {
        return '<option value="' + esc(p.phone) + '">' + esc(p.name) + (p.phone ? ' (' + esc(p.phone) + ')' : '') + '</option>';
      }).join("");

    var stockOpts = '<option value="">📦 ' + esc(tr("إضافة سريع من المخزون...", "Quick pick from stock...")) + '</option>' +
      getAllStock().map(function(s) {
        return '<option value="' + esc(s.name + "||" + s.price + "||" + s.cost) + '">' + esc(s.name) + ' — ' + s.price + ' ' + esc(cur()) + ' (' + tr("متاح:", "Qty:") + ' ' + s.qty + ')</option>';
      }).join("");

    var itemsHtml = draft.items.map(function(it, idx) {
      return '<div class="item-row" id="itemRow_' + idx + '">' +
        '<input class="inp" id="itName_' + idx + '" enterkeyhint="next" placeholder="' + esc(tr("اسم الصنف", "Item name")) + '" value="' + esc(it.name) + '" oninput="updItemName(' + idx + ',this.value)">' +
        '<input class="inp" type="number" inputmode="numeric" enterkeyhint="next" value="' + esc(it.qty) + '" oninput="updItemQty(' + idx + ',this.value)">' +
        '<input class="inp" type="number" inputmode="decimal" enterkeyhint="done" value="' + esc(it.price) + '" oninput="updItemPrice(' + idx + ',this.value)">' +
        '<button type="button" class="del" onclick="delDraftItem(' + idx + ')">×</button>' +
      '</div>';
    }).join("");

    var extraFieldsHtml = state.extraFields.map(function(f, idx) {
      return '<div><label class="lbl">' + esc(f) + '</label><input class="inp" value="' + esc(draft.customVals[f] || "") + '" oninput="updCustomVal(' + idx + ',this.value)"></div>';
    }).join("");

    var editBanner = editingInvIdx !== null ? (
      '<div class="edit-banner">' +
        '<span>✏️ <b>' + esc(tr("أنت تقوم الآن بتعديل الفاتورة:", "Editing Invoice:")) + ' ' + esc(draft.number) + '</b></span>' +
        '<button type="button" class="btn-sm" onclick="cancelEditInv()">✕ ' + esc(tr("إلغاء التعديل", "Cancel")) + '</button>' +
      '</div>'
    ) : "";

    setTimeout(function() {
      updateCustomerLookupBanner();
      renderPaymentSystemBox();
    }, 0);

    return subBar + editBanner +
      '<div class="card" style="display:flex;flex-direction:column;gap:10px">' +
        '<div class="row2">' +
          '<div><label class="lbl">🔢 ' + esc(tr("رقم الفاتورة", "Invoice #")) + '</label><input class="inp" value="' + esc(draft.number) + '" oninput="updDraftNum(this.value)"></div>' +
          '<div><label class="lbl">👥 ' + esc(tr("اختر عميل مسجل", "Saved Clients")) + '</label><select class="inp" onchange="selectSavedCustomerByPhone(this.value)">' + peopleOpts + '</select></div>' +
        '</div>' +
        '<div class="row2">' +
          '<div><label class="lbl">📞 ' + esc(tr("هاتف العميل (ربط تلقائي)", "Client Phone (Auto-Link)")) + '</label><input type="tel" class="inp" placeholder="01xxxxxxxxx" value="' + esc(draft.customerPhone) + '" oninput="updDraftPhone(this.value)"></div>' +
          '<div><label class="lbl">👤 ' + esc(tr("اسم العميل", "Client Name")) + '</label><input class="inp" id="draftCustNameInp" placeholder="' + esc(tr("عميل نقدي", "Cash Customer")) + '" value="' + esc(draft.customer) + '" oninput="updDraftCust(this.value)"></div>' +
        '</div>' +
        '<div class="cust-link-box" id="custLookupBanner" style="display:none"></div>' +
        (extraFieldsHtml ? '<div class="row2">' + extraFieldsHtml + '</div>' : '') +

        '<div>' +
          '<label class="lbl">💳 ' + esc(tr("نظام السداد والتحصيل:", "Payment System:")) + '</label>' +
          '<div class="row3">' +
            '<button type="button" class="btn-sm" style="justify-content:center;padding:9px;' + (draft.payStatus === "paid" ? "background:#10b981;color:#fff;border-color:#10b981" : "") + '" onclick="changeDraftPayStatus(\'paid\')">✅ ' + esc(tr("مدفوع بالكامل", "Paid Full")) + '</button>' +
            '<button type="button" class="btn-sm" style="justify-content:center;padding:9px;' + (draft.payStatus === "partial" ? "background:#f59e0b;color:#fff;border-color:#f59e0b" : "") + '" onclick="changeDraftPayStatus(\'partial\')">🌓 ' + esc(tr("مدفوع جزئياً", "Partial")) + '</button>' +
            '<button type="button" class="btn-sm" style="justify-content:center;padding:9px;' + (draft.payStatus === "credit" ? "background:#ef4444;color:#fff;border-color:#ef4444" : "") + '" onclick="changeDraftPayStatus(\'credit\')">⏳ ' + esc(tr("آجل (ذمم)", "Credit AR")) + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="pay-sys-box" id="paySystemBox"></div>' +

        '<div class="row2">' +
          '<input class="inp" id="skuQuickInp" placeholder="📷 ' + esc(tr("امسح الباركود SKU واضغط Enter...", "Scan SKU & press Enter...")) + '">' +
          '<select class="inp" onchange="pickStockItem(this.value);this.value=\'\'">' + stockOpts + '</select>' +
        '</div>' +

        '<div id="itemsContainer">' + itemsHtml + '</div>' +
        '<button type="button" class="btn btn-sec" onclick="addBlankItem()">➕ ' + esc(tr("إضافة سطر صنف جديد", "Add Item Line")) + '</button>' +

        '<div class="row2" style="align-items:end">' +
          '<div><label class="lbl">🏷️ ' + esc(tr("الخصم", "Discount")) + ' (' + esc(cur()) + ')</label><input type="number" class="inp" id="discInp" inputmode="decimal" value="' + draft.discount + '" oninput="updDraftDisc(this.value)"></div>' +
          (hasVip() ? '<button type="button" class="btn btn-sec" style="margin-top:0" onclick="applyVipDisc()">⭐ ' + esc(tr("خصم VIP 10%", "VIP 10% Off")) + '</button>' : '<div></div>') +
        '</div>' +

        '<div class="kpi4">' +
          '<div class="kpi"><small>' + esc(tr("الفرعي", "Subtotal")) + '</small><b id="invSubVal">' + tt.s.toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
          '<div class="kpi"><small>' + esc(tr("الضريبة", "VAT")) + '</small><b id="invVatVal">' + tt.v.toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
          '<div class="kpi"><small>' + esc(tr("الإجمالي", "Total")) + '</small><b id="invTotVal" style="color:var(--brand)">' + tt.t.toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
          '<div class="kpi"><small>' + esc(tr("الربح المتوقع", "Est. Profit")) + '</small><b id="invProfVal" style="color:#10b981">' + tt.profit.toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
        '</div>' +

        '<button type="button" class="btn btn-ok" style="padding:13px;font-size:14.5px" onclick="issueInvoice()">✅ ' +
          esc(editingInvIdx !== null ? tr("حفظ تعديلات الفاتورة", "Save Invoice Changes") : tr("اعتماد وحفظ الفاتورة الآن", "Issue & Save Invoice")) +
        '</button>' +
      '</div>';
  }

  function renderSecTableAndForm(tableOnly) {
    var box = document.getElementById("secDynamicArea");
    if (!box || !activeSec) return;
    var secType = state.sectionTypes[activeSec] || "finance";
    var schema = getSectionSchema(secType);
    var customCols = state.sectionCustomCols[activeSec] || [];
    var recs = state.sectionRecords[activeSec] || [];
    var editObj = (editingSecRecIdx !== null && recs[editingSecRecIdx]) ? recs[editingSecRecIdx] : null;

    var qStr = (secSearch || "").trim().toLowerCase();
    var filtered = recs.map(function(r, idx) { return { r: r, idx: idx }; }).filter(function(entry) {
      if (!qStr) return true;
      return JSON.stringify(entry.r).toLowerCase().indexOf(qStr) !== -1;
    });

    var ths = schema.cols.map(function(c) { return '<th>' + esc(c.label) + '</th>'; }).join("") +
      customCols.map(function(cc) {
        return '<th>' + esc(cc) + ' <span style="cursor:pointer;color:#ef4444" onclick="removeCustomColFromSec(' + escAttrJs(cc) + ')">×</span></th>';
      }).join("") +
      '<th>' + esc(tr("إجراءات", "Actions")) + '</th>';

    var trs = filtered.length ? filtered.map(function(entry) {
      var r = entry.r;
      var i = entry.idx;
      var tds = schema.cols.map(function(c) {
        var val = r[c.key] != null ? r[c.key] : "";
        if (secType === "returns" && c.key === "amount") {
          return '<td><b style="color:#c084fc">' + roundMoney(val).toLocaleString() + ' ' + esc(cur()) + '</b></td>';
        }
        if (secType === "inventory" && c.key === "qty") {
          var isLow = Number(val) <= (Number(r.minAlert) || 5);
          return '<td><span class="badge-st ' + (isLow ? "st-bad" : "st-ok") + '">' + esc(val) + '</span></td>';
        }
        if (secType === "people" && c.key === "debt") {
          var dVal = roundMoney(val);
          return '<td><b style="color:' + (dVal > 0 ? "#ef4444" : "#10b981") + '">' + dVal.toLocaleString() + ' ' + esc(cur()) + '</b></td>';
        }
        if (secType === "purchases" && c.key === "payStatus") {
          return '<td><span class="badge-st ' + (val === "credit" ? "st-warn" : "st-ok") + '">' + esc(val === "credit" ? tr("آجل", "Credit") : tr("مدفوع", "Paid")) + '</span></td>';
        }
        return '<td>' + esc(val) + '</td>';
      }).join("") +
      customCols.map(function(cc) { return '<td>' + esc(r["c_" + cc] || "-") + '</td>'; }).join("");

      var extraAct = (secType === "people" && (r.phone || r.name))
        ? '<button type="button" class="btn-sm" onclick="openCustomerStatement(' + escAttrJs(r.phone || r.name) + ')">📒</button> '
        : ((secType === "purchases" && r.supplier)
          ? '<button type="button" class="btn-sm" onclick="openSupplierStatement(' + escAttrJs(r.supplier) + ')">📒</button> '
          : '');

      return '<tr class="' + (editingSecRecIdx === i ? "editing-row" : "") + '">' +
        tds +
        '<td style="white-space:nowrap">' +
          extraAct +
          '<button type="button" class="btn-sm" onclick="editSecRecord(' + i + ')">✏️</button> ' +
          '<button type="button" class="btn-sm" style="color:#ef4444" onclick="deleteSecRecord(' + i + ')">🗑️</button>' +
        '</td>' +
      '</tr>';
    }).join("") : '<tr><td colspan="' + (schema.cols.length + customCols.length + 1) + '" style="text-align:center;color:var(--muted)">' + esc(tr("لا توجد سجلات في هذا القسم بعد", "No records in this module yet")) + '</td></tr>';

    if (tableOnly) {
      var tblEl = document.getElementById("secTblBody");
      if (tblEl) { tblEl.innerHTML = trs; return; }
    }

    var supplierBarHtml = "";
    if (secType === "purchases") {
      var supSet = {};
      recs.forEach(function(r) { if (r.supplier) supSet[String(r.supplier).trim()] = true; });
      var supNames = Object.keys(supSet);
      var allSupply = 0, allDue = 0;
      var supOpts = supNames.map(function(sn) {
        var sd = getSupplierLedgerData(sn);
        allSupply = roundMoney(allSupply + sd.totalSupply);
        allDue = roundMoney(allDue + sd.balanceDue);
        return '<option value="' + esc(sn) + '">' + esc(sn) + ' — ' + esc(tr("المتبقي:", "Due:")) + ' ' + sd.balanceDue.toLocaleString() + ' ' + esc(cur()) + '</option>';
      }).join("");

      supplierBarHtml =
        '<div class="card" style="display:flex;flex-direction:column;gap:9px;border-color:rgba(var(--brand-rgb),.45)">' +
          '<div class="card-hdr">' +
            '<b class="card-title">📒 ' + esc(tr("كشف حساب مشتريات الموردين", "Suppliers Account Statement")) + '</b>' +
            '<span class="pill-cnt">' + supNames.length + ' ' + esc(tr("مورد", "Suppliers")) + '</span>' +
          '</div>' +
          '<div class="kpi3">' +
            '<div class="kpi"><small>' + esc(tr("إجمالي المشتريات", "Total Purchases")) + '</small><b>' + allSupply.toLocaleString() + '</b></div>' +
            '<div class="kpi"><small>' + esc(tr("المسدد للموردين", "Total Paid")) + '</small><b style="color:#10b981">' + roundMoney(Math.max(0, allSupply - allDue)).toLocaleString() + '</b></div>' +
            '<div class="kpi"><small>' + esc(tr("الآجل المستحق للموردين", "Payables Due")) + '</small><b style="color:' + (allDue > 0 ? "#ef4444" : "#10b981") + '">' + allDue.toLocaleString() + '</b></div>' +
          '</div>' +
          (supNames.length
            ? '<div style="display:flex;gap:6px">' +
                '<select class="inp" id="quickSupStmtSel">' + supOpts + '</select>' +
                '<button type="button" class="btn btn-blue" style="margin-top:0;width:auto;white-space:nowrap" onclick="openSupplierStatement(document.getElementById(\'quickSupStmtSel\').value)">📄 ' + esc(tr("فتح كشف الحساب", "Open Statement")) + '</button>' +
              '</div>'
            : '') +
        '</div>';
    }

    var formFields = schema.cols.map(function(c) {
      var v = editObj ? (editObj[c.key] != null ? editObj[c.key] : "") : "";
      if (c.type === "select") {
        return '<div><label class="lbl">' + esc(c.label) + '</label><select class="inp" id="secInp_' + c.key + '">' +
          '<option value="paid"' + (v === "paid" ? " selected" : "") + '>' + esc(tr("مدفوع", "Paid")) + '</option>' +
          '<option value="credit"' + (v === "credit" ? " selected" : "") + '>' + esc(tr("آجل", "Credit")) + '</option>' +
        '</select></div>';
      }
      return '<div><label class="lbl">' + esc(c.label) + (c.req ? " *" : "") + '</label><input type="' + c.type + '" class="inp" id="secInp_' + c.key + '" value="' + esc(v) + '"></div>';
    }).join("") +
    customCols.map(function(cc, ci) {
      var cv = editObj ? (editObj["c_" + cc] || "") : "";
      return '<div><label class="lbl">' + esc(cc) + '</label><input class="inp" id="secCustInp_' + ci + '" value="' + esc(cv) + '"></div>';
    }).join("");

    box.innerHTML =
      supplierBarHtml +
      '<div class="card" style="display:flex;flex-direction:column;gap:9px">' +
        '<div class="card-hdr">' +
          '<b class="card-title">' + (editObj ? "✏️ " + esc(tr("تعديل سجل", "Edit Record")) : "➕ " + esc(tr("إضافة سجل جديد", "Add New Record"))) + '</b>' +
          (editObj ? '<button type="button" class="btn-sm" onclick="cancelEditSecRec()">✕ ' + esc(tr("إلغاء", "Cancel")) + '</button>' : '') +
        '</div>' +
        '<div class="row2">' + formFields + '</div>' +
        '<button type="button" class="btn btn-ok" onclick="saveSecRecord()">💾 ' + esc(editObj ? tr("حفظ التعديلات", "Update Record") : tr("إضافة وحفظ السجل", "Save Record")) + '</button>' +
      '</div>' +
      '<div class="card" style="display:flex;flex-direction:column;gap:9px">' +
        '<div class="row2">' +
          '<input class="inp" placeholder="🔍 ' + esc(tr("بحث داخل الجدول...", "Search records...")) + '" value="' + esc(secSearch) + '" oninput="updSecSearch(this.value)">' +
          '<div style="display:flex;gap:6px">' +
            '<input class="inp" id="newCustomColInp" placeholder="' + esc(tr("عمود إضافي جديد...", "Custom column...")) + '">' +
            '<button type="button" class="btn-sm" onclick="addCustomColToSec()">+ ' + esc(tr("عمود", "Col")) + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="tbl-wrap"><table class="dyn-table"><thead><tr>' + ths + '</tr></thead><tbody id="secTblBody">' + trs + '</tbody></table></div>' +
      '</div>';
  }

  function renderModulesTab() {
    if (!activeSec || state.sections.indexOf(activeSec) === -1) activeSec = state.sections[0] || "";
    var chips = state.sections.map(function(s, idx) {
      var act = s === activeSec;
      return '<button type="button" class="btn-sm" style="' + (act ? 'background:var(--brand);color:#fff;border-color:var(--brand)' : '') + '" onclick="selectSecIdx(' + idx + ')">' +
        esc(s) + ' (' + (state.sectionRecords[s] || []).length + ')' +
      '</button>';
    }).join(" ");

    setTimeout(function() { renderSecTableAndForm(false); }, 0);
    return (
      '<div class="card">' +
        '<div class="card-hdr">' +
          '<b class="card-title">📊 ' + esc(tr("جداول الأقسام الديناميكية", "Dynamic ERP Modules")) + '</b>' +
          '<button type="button" class="btn-sm" onclick="exportSectionCsv()">📥 CSV</button>' +
        '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap">' + chips + '</div>' +
      '</div>' +
      '<div id="secDynamicArea" style="display:flex;flex-direction:column;gap:12px"></div>'
    );
  }

  /* =========================================================
     MODULE 7B: ERP BUILDER, BLUEPRINTS & STANDALONE APP EXPORTER
     ========================================================= */
  window.applySectorBlueprint = function(tplKey) {
    haptic(16);
    var newPkg = genUniquePkg();
    var fresh = createDefaultState(tplKey, newPkg);
    fresh.theme = state.theme;
    fresh.lang = state.lang;
    state = normalizeState(fresh);
    activeSec = state.sections[0] || "";
    draft = makeFreshDraft();
    prevInv = null;
    editingInvIdx = null;
    applyTheme(state.appColor, state.theme);
    updatePwaManifest();
    persist();
    tab = 0;
    render();
    notify("🚀 " + tr("تم تفعيل قالب القطاع التجاري بنجاح!", "Sector blueprint activated!"));
  };

  window.saveOrgSettings = function() {
    haptic(14);
    var org = (document.getElementById("cfgOrgName").value || "").trim();
    if (org) {
      state.appName = org;
      state.profile.orgName = org;
    }
    state.profile.phone = (document.getElementById("cfgOrgPhone").value || "").trim();
    state.profile.taxId = (document.getElementById("cfgOrgTaxId").value || "").trim();
    state.profile.currency = (document.getElementById("cfgCurrency").value || "ج.م").trim();
    state.profile.taxRate = Number(document.getElementById("cfgTaxRate").value) || 0;
    state.profile.invPrefix = (document.getElementById("cfgInvPrefix").value || "INV-").trim();
    state.appColor = document.getElementById("cfgAppColor").value || state.appColor;
    state.iconCode = (document.getElementById("cfgIconCode").value || "ERP").trim().toUpperCase().slice(0, 4);
    state.profile.cloudWebhook = (document.getElementById("cfgWebhook").value || "").trim();
    state.profile.pinCode = (document.getElementById("cfgPinCode").value || "").trim();
    state.profile.provisioned = true;

    applyTheme(state.appColor, state.theme);
    updatePwaManifest();
    logSync("⚙️ " + tr("تحديث إعدادات وهوية المنظومة", "Updated ERP settings & identity"));
    persist();
    render();
    notify("✅ " + tr("تم حفظ إعدادات المنظومة بنجاح!", "System settings saved!"));
  };

  window.addBranchItem = function() {
    var inp = document.getElementById("newBranchInp");
    var val = (inp ? inp.value : "").trim();
    if (!val) return;
    haptic(10);
    if (state.branches.indexOf(val) === -1) {
      state.branches.push(val);
      state.activeBranch = val;
      persist();
      render();
      notify("🏢 " + tr("تمت إضافة الفرع: ", "Branch added: ") + val);
    }
  };

  window.removeBranchItem = function(idx) {
    if (state.branches.length <= 1) { notify(tr("يجب الإبقاء على فرع واحد على الأقل", "At least one branch required")); return; }
    haptic(10);
    state.branches.splice(idx, 1);
    state.activeBranch = state.branches[0];
    persist();
    render();
  };

  window.addNewSectionModule = function() {
    var name = (document.getElementById("newSecNameInp").value || "").trim();
    var tp = document.getElementById("newSecTypeSel").value || "finance";
    if (!name) return;
    haptic(12);
    if (state.sections.indexOf(name) === -1) {
      state.sections.push(name);
      state.sectionTypes[name] = tp;
      state.sectionRecords[name] = [];
      activeSec = name;
      persist();
      render();
      notify("🧩 " + tr("تمت إضافة القسم: ", "Module added: ") + name);
    }
  };

  window.removeSectionModule = function(idx) {
    if (state.sections.length <= 1) return;
    haptic(10);
    var sec = state.sections[idx];
    state.sections.splice(idx, 1);
    delete state.sectionTypes[sec];
    delete state.sectionRecords[sec];
    if (activeSec === sec) activeSec = state.sections[0];
    persist();
    render();
  };

  window.addExtraInvField = function() {
    var inp = document.getElementById("newExtraFieldInp");
    var val = (inp ? inp.value : "").trim();
    if (!val) return;
    haptic(10);
    if (state.extraFields.indexOf(val) === -1) {
      state.extraFields.push(val);
      persist();
      render();
      notify("🧾 " + tr("تمت إضافة حقل الفاتورة: ", "Invoice field added: ") + val);
    }
  };

  window.removeExtraInvField = function(idx) {
    haptic(8);
    state.extraFields.splice(idx, 1);
    persist();
    render();
  };

  window.toggleFeatureFlag = function(featLabel) {
    haptic(10);
    var idx = state.features.indexOf(featLabel);
    if (idx >= 0) state.features.splice(idx, 1);
    else state.features.push(featLabel);
    persist();
    render();
  };

  window.exportFullBackupJson = function() {
    haptic(14);
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = (state.profile.orgName || "GITI_ERP").replace(/\s+/g, "_") + "_Backup.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify("💾 " + tr("تم تنزيل النسخة الاحتياطية الكاملة JSON!", "Full JSON backup downloaded!"));
  };

  window.importBackupJson = function(fileInput) {
    var file = fileInput && fileInput.files && fileInput.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function(e) {
      try {
        var parsed = JSON.parse(e.target.result);
        state = normalizeState(parsed);
        applyTheme(state.appColor, state.theme);
        updatePwaManifest();
        persist();
        render();
        notify("✅ " + tr("تمت استعادة النسخة الاحتياطية بنجاح!", "Backup restored successfully!"));
      } catch (err) {
        notify("❌ " + tr("ملف النسخة الاحتياطية غير صالح", "Invalid backup file"));
      }
    };
    reader.readAsText(file);
  };

  window.exportStandaloneHtmlApp = function() {
    haptic(16);
    var clonedState = JSON.parse(JSON.stringify(state));
    clonedState.pkgId = genUniquePkg();
    var storeKey = getStoreKey(clonedState.pkgId);
    var injectScript = '<script>try{localStorage.setItem(' + JSON.stringify(storeKey) + ',' + JSON.stringify(JSON.stringify(clonedState)) + ');}catch(e){}<\/script>';

    function finalizeDownload(htmlText) {
      var blob = new Blob([htmlText], { type: "text/html;charset=utf-8;" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = (clonedState.profile.orgName || "GITI_App").replace(/\s+/g, "_") + ".html";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      notify("📦 " + tr("تم توليد وتنزيل تطبيقك المستقل بصيغة HTML!", "Standalone HTML app generated & downloaded!"));
    }

    var docClone = document.documentElement.cloneNode(true);
    ["#gitiKernelTopBtn", "#gitiKernelSafeStyles", "#gitiKernelFloat", "#gitiKernelHubModal"].forEach(function(sel) {
      var el = docClone.querySelector(sel);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    });
    var rawHtml = "<!DOCTYPE html>\n" + docClone.outerHTML;
    rawHtml = rawHtml.replace("<body>", "<body>\n" + injectScript);

    Promise.all([
      fetch("giti-erp-core.js").then(function(r) { return r.ok ? r.text() : ""; }).catch(function() { return ""; }),
      fetch("giti-erp-kernel-addons.js").then(function(r) { return r.ok ? r.text() : ""; }).catch(function() { return ""; })
    ]).then(function(scripts) {
      if (scripts[0]) {
        rawHtml = rawHtml.replace('<script src="giti-erp-core.js"><\/script>', "<script>\n" + scripts[0].replace(/<\/script>/gi, "<\\/script>") + "\n<\/script>");
      }
      if (scripts[1]) {
        rawHtml = rawHtml.replace('<script src="giti-erp-kernel-addons.js"><\/script>', "<script>\n" + scripts[1].replace(/<\/script>/gi, "<\\/script>") + "\n<\/script>");
      }
      finalizeDownload(rawHtml);
    });
  };

  function renderBuilderTab() {
    var sectorBtns = Object.keys(SECTOR_TEMPLATES).map(function(k) {
      var t = SECTOR_TEMPLATES[k];
      return '<button type="button" class="btn-sm" style="justify-content:flex-start;padding:9px 10px" onclick="applySectorBlueprint(\'' + k + '\')">' +
        esc(state.lang === "en" ? t.labelEn : t.labelAr) +
      '</button>';
    }).join("");

    var branchChips = state.branches.map(function(b, idx) {
      return '<span class="chip">🏢 ' + esc(b) + ' <b style="cursor:pointer;color:#ef4444" onclick="removeBranchItem(' + idx + ')">×</b></span>';
    }).join("");

    var secChips = state.sections.map(function(s, idx) {
      return '<span class="chip">🧩 ' + esc(s) + ' <b style="cursor:pointer;color:#ef4444" onclick="removeSectionModule(' + idx + ')">×</b></span>';
    }).join("");

    var extraChips = state.extraFields.map(function(f, idx) {
      return '<span class="chip">🧾 ' + esc(f) + ' <b style="cursor:pointer;color:#ef4444" onclick="removeExtraInvField(' + idx + ')">×</b></span>';
    }).join("");

    var featList = [
      "ضريبة 14% VAT",
      "رمز QR للفاتورة",
      "خصم VIP 10%",
      "حساب هامش الربح الفعلي",
      "إدارة الفروع المتعددة"
    ];
    var featToggles = featList.map(function(fl) {
      var isOn = state.features.indexOf(fl) !== -1;
      return '<button type="button" class="feat-toggle ' + (isOn ? "on" : "") + '" onclick="toggleFeatureFlag(' + escAttrJs(fl) + ')">' +
        (isOn ? "✅ " : "⬜ ") + esc(fl) +
      '</button>';
    }).join("");

    return (
      '<div class="card" style="display:flex;flex-direction:column;gap:9px">' +
        '<div class="card-hdr"><b class="card-title">🏭 ' + esc(tr("قوالب القطاعات التجارية الجاهزة (ضغطة واحدة)", "1-Click Commercial Sector Blueprints")) + '</b></div>' +
        '<div class="row2">' + sectorBtns + '</div>' +
      '</div>' +

      '<div class="card" style="display:flex;flex-direction:column;gap:9px">' +
        '<div class="card-hdr"><b class="card-title">🏢 ' + esc(tr("هوية النشاط التجاري والإعدادات المالية", "Business Identity & Financial Settings")) + '</b></div>' +
        '<div class="row2">' +
          '<div><label class="lbl">' + esc(tr("اسم الشركة / المتجر", "Organization Name")) + '</label><input class="inp" id="cfgOrgName" value="' + esc(state.profile.orgName || state.appName) + '"></div>' +
          '<div><label class="lbl">' + esc(tr("هاتف النشاط", "Business Phone")) + '</label><input class="inp" id="cfgOrgPhone" value="' + esc(state.profile.phone || "") + '"></div>' +
        '</div>' +
        '<div class="row3">' +
          '<div><label class="lbl">' + esc(tr("الرقم الضريبي / السجل", "Tax / Reg ID")) + '</label><input class="inp" id="cfgOrgTaxId" value="' + esc(state.profile.taxId || "") + '"></div>' +
          '<div><label class="lbl">' + esc(tr("العملة", "Currency")) + '</label><input class="inp" id="cfgCurrency" value="' + esc(state.profile.currency || "ج.م") + '"></div>' +
          '<div><label class="lbl">' + esc(tr("نسبة الضريبة %", "Tax Rate %")) + '</label><input type="number" class="inp" id="cfgTaxRate" value="' + esc(state.profile.taxRate) + '"></div>' +
        '</div>' +
        '<div class="row3">' +
          '<div><label class="lbl">' + esc(tr("بادئة الفواتير", "Invoice Prefix")) + '</label><input class="inp" id="cfgInvPrefix" value="' + esc(state.profile.invPrefix || "INV-") + '"></div>' +
          '<div><label class="lbl">' + esc(tr("رمز الأيقونة (3 أحرف)", "Badge Code")) + '</label><input class="inp" id="cfgIconCode" maxlength="4" value="' + esc(state.iconCode || "ERP") + '"></div>' +
          '<div><label class="lbl">' + esc(tr("لون الهوية", "Brand Color")) + '</label><input type="color" class="inp" id="cfgAppColor" style="height:41px;padding:3px" value="' + esc(state.appColor) + '"></div>' +
        '</div>' +
        '<div class="row2">' +
          '<div><label class="lbl">🔐 ' + esc(tr("رمز قفل PIN (اتركه فارغاً للإلغاء)", "Security PIN (optional)")) + '</label><input type="password" class="inp" id="cfgPinCode" inputmode="numeric" value="' + esc(state.profile.pinCode || "") + '"></div>' +
          '<div><label class="lbl">☁️ ' + esc(tr("رابط المزامنة السحابية Webhook", "Cloud Sync Webhook URL")) + '</label><input class="inp" id="cfgWebhook" placeholder="https://..." value="' + esc(state.profile.cloudWebhook || "") + '"></div>' +
        '</div>' +
        '<button type="button" class="btn btn-ok" onclick="saveOrgSettings()">💾 ' + esc(tr("حفظ الهوية والإعدادات", "Save Identity & Settings")) + '</button>' +
      '</div>' +

      '<div class="card" style="display:flex;flex-direction:column;gap:9px">' +
        '<b class="card-title">🏢 ' + esc(tr("إدارة الفروع والمخازن", "Multi-Branch Management")) + '</b>' +
        '<div>' + branchChips + '</div>' +
        '<div style="display:flex;gap:6px"><input class="inp" id="newBranchInp" placeholder="' + esc(tr("اسم فرع جديد...", "New branch name...")) + '"><button type="button" class="btn-sm" onclick="addBranchItem()">+ ' + esc(tr("إضافة فرع", "Add")) + '</button></div>' +
      '</div>' +

      '<div class="card" style="display:flex;flex-direction:column;gap:9px">' +
        '<b class="card-title">🧩 ' + esc(tr("أقسام النظام وحقول الفاتورة المخصصة", "Modules & Custom Invoice Fields")) + '</b>' +
        '<div>' + secChips + '</div>' +
        '<div class="row2">' +
          '<input class="inp" id="newSecNameInp" placeholder="' + esc(tr("اسم قسم جديد...", "New module name...")) + '">' +
          '<div style="display:flex;gap:6px">' +
            '<select class="inp" id="newSecTypeSel">' +
              '<option value="people">' + esc(tr("عملاء / مرضى / طلاب", "People / Clients")) + '</option>' +
              '<option value="inventory">' + esc(tr("مخزون / أصناف", "Inventory")) + '</option>' +
              '<option value="purchases">' + esc(tr("مشتريات / توريدات", "Purchases")) + '</option>' +
              '<option value="returns">' + esc(tr("مرتجعات المبيعات", "Sales Returns")) + '</option>' +
              '<option value="finance">' + esc(tr("مصروفات / مالية", "Expenses / Finance")) + '</option>' +
              '<option value="tasks">' + esc(tr("مهام / مواعيد", "Tasks / Schedule")) + '</option>' +
            '</select>' +
            '<button type="button" class="btn-sm" onclick="addNewSectionModule()">+ ' + esc(tr("قسم", "Add")) + '</button>' +
          '</div>' +
        '</div>' +
        '<hr style="border:none;border-top:1px solid var(--border);margin:4px 0">' +
        '<div>' + extraChips + '</div>' +
        '<div style="display:flex;gap:6px"><input class="inp" id="newExtraFieldInp" placeholder="' + esc(tr("حقل إضافي للفاتورة (مثال: رقم السيارة / المندوب)...", "Extra invoice field...")) + '"><button type="button" class="btn-sm" onclick="addExtraInvField()">+ ' + esc(tr("حقل", "Field")) + '</button></div>' +
        '<div style="margin-top:4px">' + featToggles + '</div>' +
      '</div>' +

      '<div class="card" style="display:flex;flex-direction:column;gap:9px">' +
        '<b class="card-title">📦 ' + esc(tr("تصدير التطبيق المستقل والنسخ الاحتياطي", "Standalone App & Backup")) + '</b>' +
        '<button type="button" class="btn btn-blue" onclick="exportStandaloneHtmlApp()">🚀 ' + esc(tr("توليد وتنزيل تطبيق مستقل كامل (HTML App)", "Generate Standalone HTML App")) + '</button>' +
        '<div class="row2">' +
          '<button type="button" class="btn btn-sec" onclick="exportFullBackupJson()">💾 ' + esc(tr("نسخ احتياطي JSON", "Export Backup JSON")) + '</button>' +
          '<label class="btn btn-sec" style="cursor:pointer">📂 ' + esc(tr("استعادة نسخة JSON", "Restore JSON")) + '<input type="file" accept=".json" style="display:none" onchange="importBackupJson(this)"></label>' +
        '</div>' +
      '</div>'
    );
  }

  /* =========================================================
     MODULE 8: PIN LOCK, MODAL CLOSE & MASTER RENDER LOOP
     ========================================================= */
  window.closeModal = function() {
    var mc = document.getElementById("modalContainer");
    if (mc) mc.innerHTML = "";
  };

  window.verifyPinUnlock = function() {
    var inp = document.getElementById("pinUnlockInp");
    if (inp && inp.value === state.profile.pinCode) {
      unlocked = true;
      render();
      notify("🔓 " + tr("تم فتح النظام بنجاح", "System unlocked"));
    } else {
      notify("❌ " + tr("رمز PIN غير صحيح", "Incorrect PIN"));
    }
  };

  function render() {
    var orgTitle = state.profile.orgName || state.appName;
    document.getElementById("docTitle").textContent = orgTitle;
    document.getElementById("appTitle").textContent = orgTitle;
    document.getElementById("appBadge").textContent = (state.iconCode || orgTitle.slice(0, 3)).toUpperCase();
    renderBranchSelector();

    for (var n = 0; n < 4; n++) {
      var nb = document.getElementById("nav" + n);
      if (nb) nb.classList.toggle("active", tab === n);
    }

    var wrap = document.getElementById("mainWrap");
    if (!unlocked && state.profile.pinCode) {
      wrap.innerHTML =
        '<div class="pin-overlay">' +
          '<div class="card" style="max-width:360px;text-align:center;display:flex;flex-direction:column;gap:10px">' +
            '<div style="font-size:38px">🔐</div>' +
            '<h3 style="margin:0">' + esc(orgTitle) + '</h3>' +
            '<p style="font-size:12.5px;color:var(--muted);margin:0">' + esc(tr("أدخل رمز الحماية PIN للمتابعة", "Enter Security PIN to unlock")) + '</p>' +
            '<input type="password" class="inp" id="pinUnlockInp" inputmode="numeric" style="text-align:center;font-size:20px;letter-spacing:6px" placeholder="••••">' +
            '<button type="button" class="btn btn-ok" onclick="verifyPinUnlock()">🔓 ' + esc(tr("دخول", "Unlock")) + '</button>' +
          '</div>' +
        '</div>';
      return;
    }

    if (tab === 0) wrap.innerHTML = renderDashboard();
    else if (tab === 1) wrap.innerHTML = renderInvoicesTab();
    else if (tab === 2) wrap.innerHTML = renderModulesTab();
    else wrap.innerHTML = renderBuilderTab();
  }

  document.querySelectorAll(".nav .nbtn").forEach(function(btn) {
    btn.onclick = function() {
      setTab(Number(btn.getAttribute("data-t")) || 0);
    };
  });

  window.GitiCore = {
    version: "6.0.0",
    getState: function() { return state; },
    getStoreKey: function() { return getStoreKey(state.pkgId); },
    persist: persist,
    render: render,
    notify: notify,
    calcFinancials: calcFinancials,
    currentPreviewInv: currentPreviewInv
  };

  applyLangDir();
  render();
})();
