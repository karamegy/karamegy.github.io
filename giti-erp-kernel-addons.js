/**
 * ============================================================================
 * GITI Enterprise ERP - Modular Kernel Add-ons (نواة الإضافات المتقدمة المستقلة)
 * Version: 9.0.2 Enterprise Pro Kernel (Full Visible Header Buttons Patch)
 * Integration: <script src="giti-erp-kernel-addons.js"></script> right before </body>
 * ============================================================================
 */
(function (global) {
  "use strict";

  if (global.__GITI_KERNEL_LOADED__) return;
  global.__GITI_KERNEL_LOADED__ = true;

  /* ==========================================================================
     1. SAFE STATE BRIDGE, DYNAMIC PKG RESOLVER & INDEXEDDB MIRROR
     ========================================================================== */
  var STORE_PREFIX = "giti_enterprise_erp_v6_";
  var KERNEL_EXT_PREFIX = "giti_kernel_ext_v7_";
  var IDB_NAME = "GitiEnterpriseKernelDB";
  var IDB_VERSION = 1;
  var kernelObserver = null;
  var enhanceTimer = null;
  var chartMode = "invoices"; // "invoices" | "monthly"
  var selectedLedgerCust = "";

  function resolveActiveStoreKey() {
    var q = new URLSearchParams(window.location.search);
    var urlPkg = (q.get("pkg") || "").replace(/[^a-zA-Z0-9._]/g, "");
    if (urlPkg && localStorage.getItem(STORE_PREFIX + urlPkg)) {
      return STORE_PREFIX + urlPkg;
    }

    var titleEl = document.getElementById("appTitle");
    var currentTitle = titleEl ? titleEl.textContent.trim() : "";
    var matchedKey = "";
    var fallbackKey = "";

    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(STORE_PREFIX) === 0) {
          if (!fallbackKey) fallbackKey = k;
          var raw = localStorage.getItem(k);
          if (raw) {
            var parsed = JSON.parse(raw);
            var org = (parsed && parsed.profile && parsed.profile.orgName) || (parsed && parsed.appName) || "";
            if (currentTitle && org === currentTitle) {
              matchedKey = k;
            }
          }
        }
      }
    } catch (e) {}

    return matchedKey || fallbackKey || (STORE_PREFIX + (urlPkg || "io.github.karamegy.erp"));
  }

  function getKernelExtKey() {
    var mainKey = resolveActiveStoreKey();
    return KERNEL_EXT_PREFIX + mainKey.slice(STORE_PREFIX.length);
  }

  function roundMoney(v) {
    return Math.round((Number(v) || 0) * 100) / 100;
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function notify(msg) {
    var box = document.getElementById("snackBox");
    if (box) {
      box.textContent = msg;
      box.classList.add("show");
      clearTimeout(global.__gitiKernelSnackTimer);
      global.__gitiKernelSnackTimer = setTimeout(function () {
        box.classList.remove("show");
      }, 3300);
    } else {
      console.log("[GITI Kernel]", msg);
    }
  }

  function playPosBeep() {
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      var ctx = new AudioCtx();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.055);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.06);
    } catch (e) {}
  }

  function getMainState() {
    try {
      var raw = localStorage.getItem(resolveActiveStoreKey());
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function saveMainState(st) {
    if (!st) return;
    try {
      var key = st.pkgId ? (STORE_PREFIX + st.pkgId) : resolveActiveStoreKey();
      localStorage.setItem(key, JSON.stringify(st));
      mirrorToIndexedDB(key, st);
    } catch (e) {}
  }

  function defaultKernelExt() {
    return {
      roles: [
        { id: "mgr", name: "المدير العام", role: "manager", pin: "" },
        { id: "csh1", name: "كاشير الفترة الصباحية", role: "cashier", pin: "1111" },
        { id: "stk1", name: "أمين المخزن", role: "storekeeper", pin: "2222" }
      ],
      activeRole: "manager",
      activeUserName: "المدير العام",
      enforceRoleLock: false,
      branchStock: {},
      stockTransfers: [],
      processedBranchInvoices: [],
      supplierPayments: [],
      quotations: [],
      installments: [],
      treasuryTransfers: [],
      redeemedPoints: {},
      pointsPerUnit: 100,
      pointValue: 1,
      salesReps: [
        { id: "rep1", name: "مبيعات الصالة / مباشر", commissionPct: 0 },
        { id: "rep2", name: "مندوب مبيعات 1", commissionPct: 2.5 }
      ],
      activeSalesRepId: "rep1",
      invoiceRepMap: {},
      shifts: [],
      closedShiftInvoiceNums: [],
      closedShiftExpenseCount: 0,
      batchLots: [],
      stocktakeDraft: {},
      stocktakeLogs: [],
      syncQueue: [],
      lastCloudSync: ""
    };
  }

  function getKernelExt() {
    var base = defaultKernelExt();
    try {
      var raw = localStorage.getItem(getKernelExtKey());
      if (!raw) return base;
      return Object.assign({}, base, JSON.parse(raw));
    } catch (e) {
      return base;
    }
  }

  function saveKernelExt(ext) {
    try {
      var key = getKernelExtKey();
      localStorage.setItem(key, JSON.stringify(ext));
      mirrorToIndexedDB(key, ext);
    } catch (e) {}
  }

  function tr(ar, en) {
    var st = getMainState();
    if (st) return st.lang === "en" ? en : ar;
    return document.documentElement.lang === "en" ? en : ar;
  }

  function cur() {
    var st = getMainState();
    return (st && st.profile && st.profile.currency) || "ج.م";
  }

  /* --- IndexedDB High-Capacity Mirror --- */
  function openKernelDB(cb) {
    if (!window.indexedDB) return;
    try {
      var req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = function (e) {
        var db = e.target.result;
        if (!db.objectStoreNames.contains("snapshots")) {
          db.createObjectStore("snapshots", { keyPath: "id" });
        }
      };
      req.onsuccess = function (e) {
        if (cb) cb(e.target.result);
      };
    } catch (e) {}
  }

  function mirrorToIndexedDB(key, dataObj) {
    openKernelDB(function (db) {
      try {
        var tx = db.transaction("snapshots", "readwrite");
        tx.objectStore("snapshots").put({
          id: key,
          updatedAt: new Date().toISOString(),
          payload: dataObj
        });
      } catch (e) {}
    });
  }

  function restoreFromIndexedDB() {
    openKernelDB(function (db) {
      try {
        var mainKey = resolveActiveStoreKey();
        var tx = db.transaction("snapshots", "readonly");
        var req = tx.objectStore("snapshots").get(mainKey);
        req.onsuccess = function () {
          if (req.result && req.result.payload) {
            localStorage.setItem(mainKey, JSON.stringify(req.result.payload));
            notify("✅ " + tr("تمت استعادة البيانات من قاعدة IndexedDB بنجاح!", "Restored from IndexedDB successfully!"));
            setTimeout(function () { window.location.reload(); }, 450);
          } else {
            notify("⚠️ " + tr("لا توجد نسخة محفوظة في IndexedDB بعد", "No snapshot found in IndexedDB"));
          }
        };
      } catch (e) {}
    });
  }

  /* --- Automatic Invoice-to-Branch-Stock & Sales-Rep Attribution Sync --- */
  function syncInvoicesWithKernel() {
    var st = getMainState();
    if (!st || !Array.isArray(st.savedInvoices)) return;

    var ext = getKernelExt();
    var changed = false;
    var defaultBranch = (st.branches && st.branches[0]) || "الفرع الرئيسي";

    var nameToSku = {};
    (st.sections || []).forEach(function (s) {
      if (st.sectionTypes && st.sectionTypes[s] === "inventory") {
        (st.sectionRecords[s] || []).forEach(function (r) {
          var nm = r.name || r.title;
          if (nm) nameToSku[nm] = r.sku || nm;
        });
      }
    });

    st.savedInvoices.forEach(function (iv) {
      var num = String(iv.number || "");
      if (!num) return;

      if (!ext.invoiceRepMap[num]) {
        ext.invoiceRepMap[num] = ext.activeSalesRepId || "rep1";
        changed = true;
      }

      if (ext.processedBranchInvoices.indexOf(num) === -1) {
        ext.processedBranchInvoices.push(num);
        changed = true;

        if (iv.payStatus !== "returned") {
          var br = iv.branch || defaultBranch;
          (iv.items || []).forEach(function (it) {
            var key = it.sku || nameToSku[it.name] || it.name;
            if (key && ext.branchStock[key] && typeof ext.branchStock[key][br] === "number") {
              ext.branchStock[key][br] = Math.max(0, ext.branchStock[key][br] - (Number(it.qty) || 0));
            }
          });
        }
      }
    });

    if (changed) saveKernelExt(ext);
  }

  /* --- Safe Offline Sync Queue Interceptor --- */
  var origFetch = window.fetch;
  if (typeof origFetch === "function") {
    window.fetch = function (url, opts) {
      try {
        var st = getMainState();
        var webhook = st && st.profile && st.profile.cloudWebhook;
        if (webhook && String(url) === String(webhook) && opts && opts.method === "POST") {
          if (!navigator.onLine) {
            enqueueSyncPayload(url, opts.body);
            return Promise.resolve(new Response(JSON.stringify({ queued: true }), { status: 202 }));
          }
          return origFetch.apply(window, arguments).then(function (res) {
            var ext = getKernelExt();
            ext.lastCloudSync = new Date().toLocaleString("ar-EG");
            saveKernelExt(ext);
            return res;
          }).catch(function (err) {
            enqueueSyncPayload(url, opts.body);
            throw err;
          });
        }
      } catch (e) {}
      return origFetch.apply(window, arguments);
    };
  }

  function enqueueSyncPayload(url, bodyStr) {
    var ext = getKernelExt();
    ext.syncQueue.push({
      id: "SQ-" + Date.now(),
      ts: new Date().toLocaleString("ar-EG"),
      url: url,
      body: bodyStr
    });
    if (ext.syncQueue.length > 50) ext.syncQueue.shift();
    saveKernelExt(ext);
  }

  function flushSyncQueue() {
    var ext = getKernelExt();
    if (!ext.syncQueue.length) {
      notify("✅ " + tr("طابور المزامنة فارغ — جميع البيانات محدّثة", "Sync queue empty — all synced"));
      return;
    }
    if (!navigator.onLine) {
      notify("📴 " + tr("لا يوجد اتصال بالإنترنت حالياً", "Device is currently offline"));
      return;
    }
    var item = ext.syncQueue[ext.syncQueue.length - 1];
    origFetch.call(window, item.url, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: item.body
    }).then(function () {
      ext.syncQueue = [];
      ext.lastCloudSync = new Date().toLocaleString("ar-EG");
      saveKernelExt(ext);
      notify("☁️ " + tr("تمت مزامنة كافة العمليات المعلقة مع السحابة!", "All queued operations synced to cloud!"));
    }).catch(function () {
      notify("⚠️ " + tr("تعذر الوصول للسيرفر السحابي", "Cloud server unreachable"));
    });
  }

  window.addEventListener("online", function () {
    var ext = getKernelExt();
    if (ext.syncQueue && ext.syncQueue.length) flushSyncQueue();
  });

  /* ==========================================================================
     2. PURE-JS QR CODE MATRIX GENERATOR & E-INVOICE TLV ENCODER
     ========================================================================== */
  function encodeTlvBase64(sellerName, taxId, timestamp, totalWithVat, vatTotal) {
    function tlvField(tag, val) {
      var enc = new TextEncoder().encode(String(val || ""));
      var out = new Uint8Array(2 + enc.length);
      out[0] = tag;
      out[1] = enc.length;
      out.set(enc, 2);
      return out;
    }
    var parts = [
      tlvField(1, sellerName),
      tlvField(2, taxId || "000000000"),
      tlvField(3, timestamp),
      tlvField(4, Number(totalWithVat || 0).toFixed(2)),
      tlvField(5, Number(vatTotal || 0).toFixed(2))
    ];
    var totalLen = parts.reduce(function (acc, p) { return acc + p.length; }, 0);
    var combined = new Uint8Array(totalLen);
    var offset = 0;
    parts.forEach(function (p) {
      combined.set(p, offset);
      offset += p.length;
    });
    var bin = "";
    for (var i = 0; i < combined.length; i++) bin += String.fromCharCode(combined[i]);
    return btoa(bin);
  }

  var QRGen = (function () {
    var EXP = new Array(256), LOG = new Array(256);
    for (var i = 0, x = 1; i < 256; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 256) x ^= 285;
    }
    function gfMul(a, b) {
      return a === 0 || b === 0 ? 0 : EXP[(LOG[a] + LOG[b]) % 255];
    }
    function rsGenerator(deg) {
      var poly = [1];
      for (var i = 0; i < deg; i++) {
        var next = new Array(poly.length + 1).fill(0);
        var root = EXP[i];
        for (var j = 0; j < poly.length; j++) {
          next[j] ^= poly[j];
          next[j + 1] ^= gfMul(poly[j], root);
        }
        poly = next;
      }
      return poly;
    }
    function rsEncode(data, ecLen) {
      var gen = rsGenerator(ecLen);
      var msg = data.concat(new Array(ecLen).fill(0));
      for (var i = 0; i < data.length; i++) {
        var coef = msg[i];
        if (coef !== 0) {
          for (var j = 0; j < gen.length; j++) {
            msg[i + j] ^= gfMul(gen[j], coef);
          }
        }
      }
      return msg.slice(data.length);
    }

    var VERSIONS = [
      [1, 21, 19, 7, 0],
      [2, 25, 34, 10, 18],
      [3, 29, 55, 15, 22],
      [4, 33, 80, 20, 26],
      [5, 37, 108, 26, 30]
    ];

    function buildMatrix(text) {
      var bytes = Array.from(new TextEncoder().encode(text));
      if (bytes.length > 104) bytes = bytes.slice(0, 104);
      var verSpec = VERSIONS[4];
      for (var v = 0; v < 5; v++) {
        if (bytes.length + 2 <= VERSIONS[v][2]) {
          verSpec = VERSIONS[v];
          break;
        }
      }
      var size = verSpec[1], dataCap = verSpec[2], ecLen = verSpec[3], alignPos = verSpec[4];
      var bits = [];
      function pushBits(val, len) {
        for (var b = len - 1; b >= 0; b--) bits.push((val >>> b) & 1);
      }
      pushBits(4, 4);
      pushBits(bytes.length, 8);
      bytes.forEach(function (by) { pushBits(by, 8); });
      pushBits(0, Math.min(4, dataCap * 8 - bits.length));
      while (bits.length % 8 !== 0) bits.push(0);

      var dataCw = [];
      for (var i = 0; i < bits.length; i += 8) {
        var cw = 0;
        for (var j = 0; j < 8; j++) cw = (cw << 1) | bits[i + j];
        dataCw.push(cw);
      }
      var padBytes = [236, 17], pIdx = 0;
      while (dataCw.length < dataCap) {
        dataCw.push(padBytes[pIdx % 2]);
        pIdx++;
      }

      var ecCw = rsEncode(dataCw, ecLen);
      var fullCw = dataCw.concat(ecCw);
      var fullBits = [];
      fullCw.forEach(function (c) {
        for (var b = 7; b >= 0; b--) fullBits.push((c >>> b) & 1);
      });

      var mod = Array.from({ length: size }, function () { return new Array(size).fill(null); });
      var isFunc = Array.from({ length: size }, function () { return new Array(size).fill(false); });

      function setFunc(r, c, val) {
        if (r >= 0 && r < size && c >= 0 && c < size) {
          mod[r][c] = val ? 1 : 0;
          isFunc[r][c] = true;
        }
      }

      function drawFinder(r0, c0) {
        for (var r = -1; r <= 7; r++) {
          for (var c = -1; c <= 7; c++) {
            var inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6;
            var onBorder = r === 0 || r === 6 || c === 0 || c === 6;
            var inCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
            setFunc(r0 + r, c0 + c, inBox && (onBorder || inCenter));
          }
        }
      }
      drawFinder(0, 0);
      drawFinder(0, size - 7);
      drawFinder(size - 7, 0);

      if (alignPos > 0) {
        for (var r = -2; r <= 2; r++) {
          for (var c = -2; c <= 2; c++) {
            var vBit = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
            setFunc(alignPos + r, alignPos + c, vBit);
          }
        }
      }

      for (var k = 8; k < size - 8; k++) {
        setFunc(6, k, k % 2 === 0);
        setFunc(k, 6, k % 2 === 0);
      }
      setFunc(size - 8, 8, 1);

      for (var f = 0; f < 9; f++) {
        if (!isFunc[8][f]) setFunc(8, f, 0);
        if (!isFunc[f][8]) setFunc(f, 8, 0);
      }
      for (var f2 = 0; f2 < 8; f2++) {
        if (!isFunc[8][size - 1 - f2]) setFunc(8, size - 1 - f2, 0);
        if (!isFunc[size - 1 - f2][8]) setFunc(size - 1 - f2, 8, 0);
      }

      var bitIdx = 0;
      var dirUp = true;
      for (var col = size - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        for (var step = 0; step < size; step++) {
          var row = dirUp ? size - 1 - step : step;
          for (var dx = 0; dx < 2; dx++) {
            var cc = col - dx;
            if (!isFunc[row][cc]) {
              var bit = bitIdx < fullBits.length ? fullBits[bitIdx++] : 0;
              var masked = ((row + cc) % 2 === 0) ? (bit ^ 1) : bit;
              mod[row][cc] = masked;
            }
          }
        }
        dirUp = !dirUp;
      }

      var fmt = [1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0];
      var fCoords1 = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
      var fCoords2 = [[size-1,8],[size-2,8],[size-3,8],[size-4,8],[size-5,8],[size-6,8],[size-7,8],[8,size-8],[8,size-7],[8,size-6],[8,size-5],[8,size-4],[8,size-3],[8,size-2],[8,size-1]];
      for (var fi = 0; fi < 15; fi++) {
        mod[fCoords1[fi][0]][fCoords1[fi][1]] = fmt[fi];
        mod[fCoords2[fi][0]][fCoords2[fi][1]] = fmt[fi];
      }

      return mod;
    }

    function drawToCanvas(canvas, text, pxSize) {
      try {
        var mat = buildMatrix(text);
        var n = mat.length;
        var pad = 2;
        var scale = Math.max(2, Math.floor((pxSize || 96) / (n + pad * 2)));
        var dim = (n + pad * 2) * scale;
        canvas.width = dim;
        canvas.height = dim;
        var ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, dim, dim);
        ctx.fillStyle = "#0f172a";
        for (var r = 0; r < n; r++) {
          for (var c = 0; c < n; c++) {
            if (mat[r][c] === 1) {
              ctx.fillRect((c + pad) * scale, (r + pad) * scale, scale, scale);
            }
          }
        }
      } catch (e) {}
    }

    return { drawToCanvas: drawToCanvas };
  })();

  function resolveDisplayedInvoice() {
    var st = getMainState();
    var area = document.getElementById("printArea");
    var fallback = {
      number: "INV-000",
      branch: (st && st.activeBranch) || "الفرع الرئيسي",
      customer: tr("عميل نقدي", "Cash Customer"),
      date: new Date().toLocaleDateString("ar-EG"),
      items: [],
      total: 0,
      vat: 0,
      subtotal: 0,
      discount: 0
    };
    if (!area) return (st && st.savedInvoices && st.savedInvoices[0]) || fallback;

    var bannerText = area.innerText || "";
    var numMatch = bannerText.match(/#([A-Za-z0-9\-_]+)/);
    var displayedNum = numMatch ? numMatch[1].trim() : "";

    if (st && Array.isArray(st.savedInvoices) && displayedNum) {
      var exact = st.savedInvoices.find(function (iv) {
        return String(iv.number || "").trim() === displayedNum;
      });
      if (exact) return exact;
    }

    var rows = Array.from(area.querySelectorAll(".rtable tbody tr")).map(function (trEl) {
      var tds = trEl.querySelectorAll("td");
      return {
        name: tds[0] ? tds[0].textContent.trim() : "",
        qty: tds[1] ? Number(tds[1].textContent.replace(/[^\d.]/g, "")) || 1 : 1,
        price: tds[2] ? Number(tds[2].textContent.replace(/[^\d.]/g, "")) || 0 : 0
      };
    });

    var grandEl = area.querySelector(".inv-grand-row span:last-child");
    var parsedTotal = grandEl ? Number(grandEl.textContent.replace(/[^\d.]/g, "")) || 0 : 0;

    return {
      number: displayedNum || fallback.number,
      branch: (st && st.activeBranch === "ALL" ? st.branches[0] : (st && st.activeBranch)) || fallback.branch,
      customer: fallback.customer,
      date: new Date().toLocaleDateString("ar-EG"),
      items: rows,
      total: parsedTotal,
      vat: 0,
      subtotal: parsedTotal,
      discount: 0
    };
  }

  /* ==========================================================================
     3. CAMERA BARCODE & QR SCANNER + VOICE POS ASSISTANT + TOUCH TILES
     ========================================================================== */
  var activeCamStream = null;
  var scanCallback = null;

  function stopCameraScanner() {
    if (activeCamStream) {
      try { activeCamStream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      activeCamStream = null;
    }
    var mc = document.getElementById("modalContainer");
    if (mc) mc.innerHTML = "";
  }

  function openCameraBarcodeScanner(customCallback) {
    scanCallback = typeof customCallback === "function" ? customCallback : null;
    var mc = document.getElementById("modalContainer");
    if (!mc) return;

    mc.innerHTML =
      '<div class="modal-bg" onclick="if(event.target===this)GitiKernel.stopScanner()">' +
        '<div class="modal-box" style="max-width:420px;text-align:center">' +
          '<div class="card-hdr">' +
            '<b class="card-title">📷 ' + esc(tr("ماسح الباركود بالكاميرا", "Camera Barcode Scanner")) + '</b>' +
            '<button type="button" class="btn-sm" onclick="GitiKernel.stopScanner()">✕</button>' +
          '</div>' +
          '<div style="position:relative;border-radius:14px;overflow:hidden;background:#000;aspect-ratio:4/3;margin-bottom:10px">' +
            '<video id="gitiCamVideo" autoplay playsinline style="width:100%;height:100%;object-fit:cover"></video>' +
            '<div style="position:absolute;inset:20% 12%;border:2px solid var(--brand);border-radius:12px;box-shadow:0 0 0 9999px rgba(0,0,0,.45)"></div>' +
          '</div>' +
          '<div id="camScanStatus" style="font-size:12px;color:var(--muted);margin-bottom:8px">' +
            esc(tr("وجّه الكاميرا نحو باركود الصنف (EAN / Code128 / QR)...", "Point camera at product barcode...")) +
          '</div>' +
          '<button type="button" class="btn btn-sec" onclick="GitiKernel.stopScanner()">' + esc(tr("إغلاق الكاميرا", "Close Camera")) + '</button>' +
        '</div>' +
      '</div>';

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      var stEl = document.getElementById("camScanStatus");
      if (stEl) stEl.textContent = tr("المتصفح لا يدعم الوصول للكاميرا (يتطلب HTTPS)", "Camera access requires HTTPS");
      return;
    }

    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
      .then(function (stream) {
        activeCamStream = stream;
        var video = document.getElementById("gitiCamVideo");
        if (!video) { stopCameraScanner(); return; }
        video.srcObject = stream;

        if ("BarcodeDetector" in window) {
          var detector = new window.BarcodeDetector({
            formats: ["ean_13", "ean_8", "code_128", "code_39", "qr_code", "upc_a", "upc_e"]
          });
          var scanLoop = function () {
            if (!activeCamStream) return;
            detector.detect(video).then(function (codes) {
              if (codes && codes.length > 0 && codes[0].rawValue) {
                var code = codes[0].rawValue;
                stopCameraScanner();
                playPosBeep();
                if (scanCallback) {
                  scanCallback(code);
                } else if (typeof window.scanSkuQuick === "function") {
                  window.scanSkuQuick(code);
                } else {
                  var inp = document.getElementById("skuQuickInp");
                  if (inp) inp.value = code;
                }
                notify("📷 " + tr("تم مسح الباركود: ", "Scanned Barcode: ") + code);
              } else {
                requestAnimationFrame(scanLoop);
              }
            }).catch(function () {
              setTimeout(scanLoop, 300);
            });
          };
          video.onloadedmetadata = function () { scanLoop(); };
        } else {
          var sBox = document.getElementById("camScanStatus");
          if (sBox) {
            sBox.textContent = tr(
              "الكاميرا تعمل — هذا المتصفح لا يدعم BarcodeDetector التلقائي، أدخل الكود يدوياً.",
              "Camera active — auto BarcodeDetector unsupported on this browser, type SKU manually."
            );
          }
        }
      })
      .catch(function () {
        var stEl = document.getElementById("camScanStatus");
        if (stEl) stEl.textContent = tr("تعذر تشغيل الكاميرا — تأكد من منح الإذن للمتصفح", "Camera permission denied or unavailable");
      });
  }

  function startVoicePosAssistant() {
    var SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      notify("⚠️ " + tr("متصفحك لا يدعم الأوامر الصوتية (Web Speech API)", "Speech Recognition unsupported on this browser"));
      return;
    }

    var st = getMainState();
    var rec = new SpeechRec();
    rec.lang = (st && st.lang === "en") ? "en-US" : "ar-EG";
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    notify("🎙️ " + tr("تحدث الآن... (مثال: أضف منتج / صرف 200 كهرباء / عميل أحمد)", "Speak now... (e.g. Add product / Expense 200 rent)"));

    rec.onresult = function (e) {
      var transcript = (e.results[0][0].transcript || "").trim();
      if (!transcript) return;
      processVoiceCommand(transcript);
    };

    rec.onerror = function () {
      notify("⚠️ " + tr("لم يتم التقاط الصوت بوضوح، حاول مرة أخرى", "Could not capture voice clearly, try again"));
    };

    try { rec.start(); } catch (err) {}
  }

  function processVoiceCommand(cmd) {
    var lower = cmd.toLowerCase();
    var st = getMainState();

    if (lower.indexOf("المخزون") !== -1 || lower.indexOf("الأقسام") !== -1 || lower.indexOf("modules") !== -1) {
      var n2 = document.getElementById("nav2");
      if (n2) n2.click();
      notify("🎙️ " + cmd);
      return;
    }
    if (lower.indexOf("الرئيسية") !== -1 || lower.indexOf("dashboard") !== -1) {
      var n0 = document.getElementById("nav0");
      if (n0) n0.click();
      notify("🎙️ " + cmd);
      return;
    }
    if (lower.indexOf("الوردية") !== -1 || lower.indexOf("shift") !== -1) {
      openKernelHub("shift");
      return;
    }
    if (lower.indexOf("النواة") !== -1 || lower.indexOf("kernel") !== -1) {
      openKernelHub("shift");
      return;
    }

    if (lower.indexOf("صرف") === 0 || lower.indexOf("مصروف") === 0 || lower.indexOf("expense") === 0) {
      var numMatch = cmd.match(/(\d+(?:\.\d+)?)/);
      var amt = numMatch ? roundMoney(numMatch[1]) : 0;
      var desc = cmd.replace(/^(صرف|مصروف|expense)/i, "").replace(/(\d+(?:\.\d+)?)/, "").trim() || tr("مصروف صوتي", "Voice Expense");
      if (amt > 0 && st) {
        var finSec = (st.sections || []).find(function (s) { return st.sectionTypes && st.sectionTypes[s] === "finance"; });
        if (finSec) {
          st.sectionRecords[finSec].unshift({
            title: desc,
            category: "تشغيل",
            amount: amt,
            method: "نقدي",
            branch: st.activeBranch === "ALL" ? (st.branches[0] || "الفرع الرئيسي") : st.activeBranch,
            date: new Date().toLocaleDateString("ar-EG")
          });
          saveMainState(st);
          notify("💸 " + tr("تم تسجيل مصروف: ", "Expense recorded: ") + desc + " (" + amt + " " + cur() + ")");
          setTimeout(function () { window.location.reload(); }, 450);
          return;
        }
      }
    }

    if (lower.indexOf("عميل") === 0 || lower.indexOf("client") === 0) {
      var custName = cmd.replace(/^(عميل|العميل|client)/i, "").trim();
      var cInp = document.getElementById("draftCustNameInp");
      if (cInp && custName) {
        cInp.value = custName;
        if (typeof window.updDraftCust === "function") window.updDraftCust(custName);
        notify("👤 " + tr("تم تحديد العميل: ", "Client set: ") + custName);
        return;
      }
    }

    var itemQuery = cmd.replace(/^(أضف|اضف|ضيف|add)\s*(\d+\s*)?/i, "").trim();
    if (itemQuery) {
      var n1 = document.getElementById("nav1");
      if (n1 && !document.getElementById("skuQuickInp")) n1.click();
      setTimeout(function () {
        if (typeof window.scanSkuQuick === "function") {
          playPosBeep();
          window.scanSkuQuick(itemQuery);
        }
      }, 120);
    } else {
      notify("🎙️ " + cmd);
    }
  }

  /* --- Quick POS Touch Tiles & Active Rep Selector --- */
  function quickAddTouchItem(codeOrName) {
    playPosBeep();
    if (typeof window.scanSkuQuick === "function") {
      window.scanSkuQuick(codeOrName);
    } else {
      var inp = document.getElementById("skuQuickInp");
      if (inp) {
        inp.value = codeOrName;
        inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      }
    }
  }

  function setActiveSalesRep(repId) {
    var ext = getKernelExt();
    ext.activeSalesRepId = repId;
    saveKernelExt(ext);
    notify("💼 " + tr("تم تحديد المندوب للفاتورة الحالية", "Active sales rep updated"));
  }

  function injectQuickPosTouchTiles(skuWrapper) {
    if (!skuWrapper || document.getElementById("gitiPosTouchGrid")) return;
    var st = getMainState();
    var ext = getKernelExt();
    if (!st) return;

    var freq = {};
    (st.savedInvoices || []).forEach(function (iv) {
      if (iv.payStatus === "returned") return;
      (iv.items || []).forEach(function (it) {
        freq[it.name] = (freq[it.name] || 0) + (Number(it.qty) || 1);
      });
    });

    var catalog = [];
    (st.sections || []).forEach(function (s) {
      if (st.sectionTypes && st.sectionTypes[s] === "inventory") {
        (st.sectionRecords[s] || []).forEach(function (r) {
          var nm = r.name || r.title;
          if (nm) {
            catalog.push({
              sku: r.sku || nm,
              name: nm,
              price: roundMoney(r.price != null ? r.price : r.meta),
              qty: Number(r.qty != null ? r.qty : r.amount) || 0,
              sold: freq[nm] || 0
            });
          }
        });
      }
    });

    catalog.sort(function (a, b) { return b.sold - a.sold; });
    var top8 = catalog.slice(0, 8);

    var repOpts = (ext.salesReps || []).map(function (rep) {
      return '<option value="' + esc(rep.id) + '" ' + (ext.activeSalesRepId === rep.id ? "selected" : "") + '>' +
        '💼 ' + esc(rep.name) +
      '</option>';
    }).join("");

    var tilesHtml = top8.map(function (it) {
      return '<button type="button" onclick="GitiKernel.quickAdd(\'' + esc(it.sku) + '\')" ' +
        'style="text-align:start;background:var(--card-soft);border:1px solid var(--border);border-radius:10px;padding:7px 8px;cursor:pointer;display:flex;flex-direction:column;gap:2px;color:var(--text)">' +
        '<span style="font-size:11.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(it.name) + '</span>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;color:var(--brand)">' +
          '<b>' + it.price.toLocaleString() + ' ' + esc(cur()) + '</b>' +
          '<span style="color:var(--muted)">(' + it.qty + ')</span>' +
        '</div>' +
      '</button>';
    }).join("");

    var panel = document.createElement("div");
    panel.id = "gitiPosTouchGrid";
    panel.style.cssText = "margin-top:8px;padding:8px;border-radius:12px;background:var(--inp-bg);border:1px solid var(--border)";
    panel.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px">' +
        '<span style="font-size:11px;font-weight:800;color:var(--muted)">⚡ ' + esc(tr("البيع السريع باللمس", "Quick Touch POS")) + '</span>' +
        '<select class="inp" style="width:auto;padding:3px 8px;font-size:11px" onchange="GitiKernel.setRep(this.value)">' + repOpts + '</select>' +
      '</div>' +
      (tilesHtml
        ? '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">' + tilesHtml + '</div>'
        : '<div style="font-size:11px;color:var(--muted);text-align:center">' + esc(tr("أضف أصنافاً للمخزون لتظهر هنا كأزرار بيع سريع", "Add inventory items to populate touch tiles")) + '</div>');

    skuWrapper.parentNode.insertBefore(panel, skuWrapper.nextSibling);
  }

  /* ==========================================================================
     4. DIRECT BLUETOOTH ESC/POS ARABIC RASTER THERMAL PRINTER (GS v 0)
     ========================================================================== */
  function buildReceiptRasterCanvas(inv, orgName) {
    var items = inv.items || [];
    var W = 384;
    var H = 260 + (items.length * 32);
    var canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#000000";

    ctx.textAlign = "center";
    ctx.font = "bold 22px system-ui, Tahoma, Arial";
    ctx.fillText(String(orgName || "GITI ERP").slice(0, 26), W / 2, 30);

    ctx.font = "bold 14px system-ui, Tahoma, Arial";
    ctx.fillText((inv.branch || "") + " | #" + (inv.number || ""), W / 2, 54);
    ctx.font = "13px system-ui, Tahoma, Arial";
    ctx.fillText((inv.date || "") + " - " + (inv.customer || ""), W / 2, 74);

    ctx.fillRect(10, 86, W - 20, 2);

    var y = 110;
    ctx.font = "bold 14px system-ui, Tahoma, Arial";
    items.forEach(function (it) {
      var lineTot = roundMoney((Number(it.qty) || 0) * (Number(it.price) || 0));
      ctx.textAlign = "right";
      ctx.fillText(String(it.name || "").slice(0, 22) + " ×" + it.qty, W - 12, y);
      ctx.textAlign = "left";
      ctx.fillText(lineTot.toLocaleString(), 12, y);
      y += 30;
    });

    ctx.fillRect(10, y - 10, W - 20, 2);
    y += 18;

    ctx.font = "bold 20px system-ui, Tahoma, Arial";
    ctx.textAlign = "right";
    ctx.fillText(tr("الإجمالي:", "TOTAL:"), W - 12, y);
    ctx.textAlign = "left";
    ctx.fillText(roundMoney(inv.total).toLocaleString() + " " + cur(), 12, y);

    y += 34;
    ctx.textAlign = "center";
    ctx.font = "bold 13px system-ui, Tahoma, Arial";
    ctx.fillText(tr("شكراً لتعاملكم معنا", "Thank you for your business!"), W / 2, y);

    return canvas;
  }

  function canvasToEscPosRaster(canvas) {
    var W = canvas.width;
    var H = canvas.height;
    var bytesPerRow = Math.ceil(W / 8);
    var imgData = canvas.getContext("2d").getImageData(0, 0, W, H).data;

    var raster = new Uint8Array(bytesPerRow * H);
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var idx = (y * W + x) * 4;
        var lum = 0.299 * imgData[idx] + 0.587 * imgData[idx + 1] + 0.114 * imgData[idx + 2];
        if (lum < 160) {
          raster[y * bytesPerRow + (x >> 3)] |= (0x80 >> (x & 7));
        }
      }
    }

    var xL = bytesPerRow & 0xFF;
    var xH = (bytesPerRow >> 8) & 0xFF;
    var yL = H & 0xFF;
    var yH = (H >> 8) & 0xFF;

    var header = new Uint8Array([
      0x1B, 0x40,
      0x1B, 0x61, 0x01,
      0x1D, 0x76, 0x30, 0x00, xL, xH, yL, yH
    ]);
    var footer = new Uint8Array([0x1B, 0x64, 0x04, 0x1D, 0x56, 0x00]);

    var full = new Uint8Array(header.length + raster.length + footer.length);
    full.set(header, 0);
    full.set(raster, header.length);
    full.set(footer, header.length + raster.length);
    return full;
  }

  function sendCanvasToBluetoothPrinter(canvas) {
    if (!navigator.bluetooth) {
      notify("⚠️ " + tr("متصفحك لا يدعم Web Bluetooth — جاري فتح الطباعة القياسية", "Web Bluetooth unsupported — falling back to print"));
      window.print();
      return;
    }

    var payload = canvasToEscPosRaster(canvas);
    notify("🔵 " + tr("جاري البحث عن طابعة الإيصالات الحرارية بلوتوث...", "Searching for Bluetooth thermal printer..."));

    navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: ["000018f0-0000-1000-8000-00805f9b34fb", "49535343-fe7d-4ae5-8fa9-9fafd205e455"]
    })
    .then(function (device) { return device.gatt.connect(); })
    .then(function (server) { return server.getPrimaryServices(); })
    .then(function (services) { return services[0].getCharacteristics(); })
    .then(function (chars) {
      var writable = chars.find(function (c) { return c.properties.write || c.properties.writeWithoutResponse; });
      if (!writable) throw new Error("No writable characteristic");

      var chunkSize = 240;
      var offset = 0;
      function sendNextChunk() {
        if (offset >= payload.length) return Promise.resolve();
        var chunk = payload.slice(offset, offset + chunkSize);
        offset += chunkSize;
        var writePromise = writable.writeValueWithoutResponse
          ? writable.writeValueWithoutResponse(chunk)
          : writable.writeValue(chunk);
        return writePromise.then(function () {
          return new Promise(function (res) { setTimeout(res, 18); });
        }).then(sendNextChunk);
      }
      return sendNextChunk();
    })
    .then(function () {
      notify("🖨️ " + tr("تمت الطباعة الحرارية العربية بنجاح عبر البلوتوث!", "Arabic thermal receipt printed via Bluetooth!"));
    })
    .catch(function (err) {
      if (err && err.name !== "NotFoundError") {
        notify("⚠️ " + tr("تعذر الاتصال بالطابعة، جاري استخدام طباعة النظام...", "Printer connection failed, opening system print..."));
        window.print();
      }
    });
  }

  function printBluetoothEscPos() {
    var area = document.getElementById("printArea");
    if (!area) {
      notify("⚠️ " + tr("افتح معاينة الفاتورة أولاً للطباعة", "Open invoice preview first"));
      return;
    }
    var st = getMainState();
    var inv = resolveDisplayedInvoice();
    var org = (st && st.profile && st.profile.orgName) || "GITI ERP";
    var receiptCanvas = buildReceiptRasterCanvas(inv, org);
    sendCanvasToBluetoothPrinter(receiptCanvas);
  }

  /* ==========================================================================
     5. MULTI-ROLE RBAC PERMISSIONS ENGINE
     ========================================================================== */
  function applyRolePermissionsToDom() {
    var ext = getKernelExt();
    var role = ext.activeRole || "manager";
    if (!ext.enforceRoleLock || role === "manager") {
      var nav3 = document.getElementById("nav3");
      var nav1 = document.getElementById("nav1");
      if (nav3) nav3.style.display = "";
      if (nav1) nav1.style.display = "";
      return;
    }

    if (role === "cashier") {
      var nav3El = document.getElementById("nav3");
      if (nav3El) nav3El.style.display = "none";
      var profEl = document.getElementById("invProfVal");
      if (profEl && profEl.parentElement) profEl.parentElement.style.display = "none";
      document.querySelectorAll(".saved-inv-actions .btn-sm").forEach(function (b) {
        if (b.textContent.indexOf("🗑️") !== -1) b.style.display = "none";
      });
    }

    if (role === "storekeeper") {
      var n3 = document.getElementById("nav3");
      var n1 = document.getElementById("nav1");
      if (n3) n3.style.display = "none";
      if (n1) n1.style.display = "none";
    }
  }

  function switchActiveRole(roleId) {
    var ext = getKernelExt();
    var target = ext.roles.find(function (r) { return r.id === roleId; });
    if (!target) return;

    if (target.pin) {
      var entered = prompt(tr("أدخل رمز PIN الخاص بـ ", "Enter PIN for ") + target.name + ":");
      if (entered !== target.pin) {
        notify("❌ " + tr("رمز PIN غير صحيح!", "Incorrect PIN!"));
        return;
      }
    }

    ext.activeRole = target.role;
    ext.activeUserName = target.name;
    ext.enforceRoleLock = true;
    saveKernelExt(ext);
    applyRolePermissionsToDom();
    openKernelHub("roles");
    notify("🔐 " + tr("تم التبديل إلى صلاحية: ", "Switched role to: ") + target.name);
  }

  /* ==========================================================================
     6. CUSTOMER LOYALTY POINTS & VIP TIERS
     ========================================================================== */
  function getCustomerLoyaltyStats(phone, name) {
    var st = getMainState();
    var ext = getKernelExt();
    if (!st) return { spent: 0, points: 0, tier: "برونزي", color: "#cd7f32" };

    var cleanPh = String(phone || "").replace(/\D/g, "");
    var cleanNm = String(name || "").trim().toLowerCase();
    var totalSpent = 0;

    (st.savedInvoices || []).forEach(function (iv) {
      if (iv.payStatus === "returned") return;
      var ivPh = String(iv.customerPhone || "").replace(/\D/g, "");
      var ivNm = String(iv.customer || "").trim().toLowerCase();
      if ((cleanPh && ivPh === cleanPh) || (cleanNm && ivNm === cleanNm)) {
        totalSpent = roundMoney(totalSpent + roundMoney(iv.paidAmount != null ? iv.paidAmount : iv.total));
      }
    });

    var key = cleanPh || cleanNm || "guest";
    var unit = Math.max(1, Number(ext.pointsPerUnit) || 100);
    var earned = Math.floor(totalSpent / unit);
    var used = Number((ext.redeemedPoints && ext.redeemedPoints[key]) || 0);
    var avail = Math.max(0, earned - used);

    var tier = avail >= 100 ? tr("ذهبي VIP 👑", "Gold VIP 👑") : (avail >= 30 ? tr("فضي ⭐", "Silver ⭐") : tr("برونزي 🥉", "Bronze 🥉"));
    var color = avail >= 100 ? "#f59e0b" : (avail >= 30 ? "#94a3b8" : "#d97706");

    return { key: key, spent: totalSpent, points: avail, tier: tier, color: color };
  }

  function enhanceCustomerBannerWithLoyalty() {
    var banner = document.getElementById("custLookupBanner");
    if (!banner || banner.style.display === "none") return;

    var phoneInp = document.querySelector('#mainWrap input[type="tel"]');
    var nameInp = document.getElementById("draftCustNameInp");
    var ph = phoneInp ? phoneInp.value : "";
    var nm = nameInp ? nameInp.value : "";
    if (!ph && !nm) return;

    var stats = getCustomerLoyaltyStats(ph, nm);
    var existingBadge = document.getElementById("gitiLoyaltyStrip");
    var ext = getKernelExt();
    var discountVal = roundMoney(stats.points * (Number(ext.pointValue) || 1));

    var html =
      '<div id="gitiLoyaltyStrip" style="width:100%;margin-top:6px;padding-top:6px;border-top:1px dashed rgba(56,189,248,0.35);display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">' +
        '<span style="font-size:11px">🎁 ' + esc(tr("نقاط الولاء:", "Loyalty Points:")) + ' <b style="color:' + stats.color + '">' + stats.points + ' (' + esc(stats.tier) + ')</b></span>' +
        '<div style="display:flex;gap:4px">' +
          '<button type="button" class="btn-sm" onclick="GitiKernel.openLedgerFor(\'' + esc(nm || ph) + '\')">🧾 ' + esc(tr("كشف حساب", "Ledger")) + '</button>' +
          (stats.points > 0
            ? '<button type="button" class="btn-sm" style="background:rgba(245,158,11,.18);color:#f59e0b;border-color:#f59e0b" onclick="GitiKernel.redeemPoints(\'' + esc(stats.key) + '\',' + stats.points + ',' + discountVal + ')">✨ ' + esc(tr("خصم ", "-")) + discountVal + '</button>'
            : '') +
        '</div>' +
      '</div>';

    if (existingBadge) {
      existingBadge.outerHTML = html;
    } else {
      banner.insertAdjacentHTML("beforeend", html);
    }
  }

  function redeemLoyaltyPoints(custKey, pts, discountVal) {
    var discInp = document.getElementById("discInp");
    if (!discInp) return;
    var currentDisc = Number(discInp.value) || 0;
    var nextDisc = roundMoney(currentDisc + discountVal);
    discInp.value = nextDisc;
    if (typeof window.updDraftDisc === "function") window.updDraftDisc(nextDisc);

    var ext = getKernelExt();
    if (!ext.redeemedPoints) ext.redeemedPoints = {};
    ext.redeemedPoints[custKey] = (Number(ext.redeemedPoints[custKey]) || 0) + pts;
    saveKernelExt(ext);
    enhanceCustomerBannerWithLoyalty();
    notify("🎁 " + tr("تم خصم قيمة نقاط الولاء من الفاتورة!", "Loyalty points discount applied!"));
  }

  /* ==========================================================================
     7. INTERACTIVE CANVAS ANALYTICS CHARTS & ABC PARETO CLASSIFICATION
     ========================================================================== */
  function switchChartMode(mode) {
    chartMode = mode;
    var old = document.getElementById("gitiKernelAnalyticsCard");
    var wrapEl = document.getElementById("mainWrap");
    if (old && wrapEl) {
      old.remove();
      renderAnalyticsWidget(wrapEl);
    }
  }

  function renderAnalyticsWidget(container) {
    var st = getMainState();
    if (!st) return;

    var card = document.createElement("div");
    card.className = "card";
    card.id = "gitiKernelAnalyticsCard";
    card.innerHTML =
      '<div class="card-hdr">' +
        '<b class="card-title">📈 ' + esc(tr("التحليل البياني الذكي وتصنيف ABC", "Smart Analytics & ABC Pareto")) + '</b>' +
        '<div style="display:flex;gap:4px;flex-wrap:wrap">' +
          '<button type="button" class="btn-sm" style="' + (chartMode === "invoices" ? "background:var(--brand);color:#fff;border-color:var(--brand)" : "") + '" onclick="GitiKernel.setChartMode(\'invoices\')">' + esc(tr("الفواتير", "Invoices")) + '</button>' +
          '<button type="button" class="btn-sm" style="' + (chartMode === "monthly" ? "background:var(--brand);color:#fff;border-color:var(--brand)" : "") + '" onclick="GitiKernel.setChartMode(\'monthly\')">' + esc(tr("الشهري", "Monthly")) + '</button>' +
          '<button type="button" class="btn-sm" onclick="GitiKernel.openHub(\'shift\')">🔒 ' + esc(tr("الوردية", "Shift")) + '</button>' +
        '</div>' +
      '</div>' +
      '<canvas id="gitiSalesChartCanvas" style="width:100%;height:170px;border-radius:12px;background:var(--inp-bg);border:1px solid var(--border);margin-bottom:10px"></canvas>' +
      '<div id="gitiTopItemsSummary" class="row2"></div>';

    container.appendChild(card);

    var canvas = document.getElementById("gitiSalesChartCanvas");
    if (canvas) {
      var rect = canvas.getBoundingClientRect();
      var W = Math.max(300, Math.floor(rect.width || 560));
      var H = 170;
      canvas.width = W;
      canvas.height = H;
      var ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, W, H);

      var invs = (st.savedInvoices || []).filter(function (iv) {
        if (st.activeBranch !== "ALL" && iv.branch && iv.branch !== st.activeBranch) return false;
        return iv.payStatus !== "returned";
      }).slice(0, 8).reverse();

      if (!invs.length) {
        ctx.fillStyle = "#94a3b8";
        ctx.font = "bold 13px system-ui, Tahoma";
        ctx.textAlign = "center";
        ctx.fillText(tr("أصدر فواتير لعرض منحنى المبيعات والأرباح", "Issue invoices to plot sales & profit"), W / 2, H / 2);
      } else if (chartMode === "monthly") {
        var totRev = 0, totCogs = 0, totProf = 0;
        invs.forEach(function (iv) {
          var r = Number(iv.total) || 0;
          var c = Number(iv.cogs) || 0;
          totRev += r;
          totCogs += c;
          totProf += Math.max(0, (Number(iv.subtotal) || r) - (Number(iv.discount) || 0) - c);
        });
        var bars = [
          { label: tr("المبيعات", "Sales"), val: roundMoney(totRev), col: st.appColor || "#f59e0b" },
          { label: tr("التكلفة", "COGS"), val: roundMoney(totCogs), col: "#ef4444" },
          { label: tr("مجمل الربح", "Gross Profit"), val: roundMoney(totProf), col: "#10b981" }
        ];
        var maxB = Math.max(100, totRev);
        var barW = Math.min(68, Math.floor(W / 6));
        var gap = (W - barW * 3) / 4;

        bars.forEach(function (b, idx) {
          var bx = gap + idx * (barW + gap);
          var bh = Math.max(8, Math.round((b.val / maxB) * (H - 54)));
          var by = H - 28 - bh;
          ctx.fillStyle = b.col;
          ctx.fillRect(bx, by, barW, bh);

          ctx.fillStyle = "#f8fafc";
          ctx.font = "bold 11px system-ui, Tahoma";
          ctx.textAlign = "center";
          ctx.fillText(b.val.toLocaleString(), bx + barW / 2, by - 6);

          ctx.fillStyle = "#94a3b8";
          ctx.fillText(b.label, bx + barW / 2, H - 10);
        });
      } else {
        var maxVal = Math.max(100, Math.max.apply(null, invs.map(function (iv) { return Number(iv.total) || 0; })));
        var padL = 24, padR = 24, padT = 24, padB = 28;
        var plotW = W - padL - padR;
        var plotH = H - padT - padB;
        var stepX = invs.length > 1 ? plotW / (invs.length - 1) : plotW / 2;

        ctx.strokeStyle = "rgba(148,163,184,0.16)";
        ctx.lineWidth = 1;
        for (var g = 0; g <= 3; g++) {
          var gy = padT + (plotH / 3) * g;
          ctx.beginPath();
          ctx.moveTo(padL, gy);
          ctx.lineTo(W - padR, gy);
          ctx.stroke();
        }

        ctx.strokeStyle = st.appColor || "#f59e0b";
        ctx.lineWidth = 3;
        ctx.beginPath();
        invs.forEach(function (iv, i) {
          var x = invs.length > 1 ? padL + i * stepX : W / 2;
          var y = padT + plotH - ((Number(iv.total) || 0) / maxVal) * plotH;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();

        ctx.strokeStyle = "#10b981";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        invs.forEach(function (iv, i) {
          var prof = Math.max(0, (Number(iv.subtotal) || 0) - (Number(iv.discount) || 0) - (Number(iv.cogs) || 0));
          var x = invs.length > 1 ? padL + i * stepX : W / 2;
          var y = padT + plotH - (prof / maxVal) * plotH;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();

        ctx.font = "bold 10px system-ui, Tahoma";
        ctx.textAlign = "center";
        invs.forEach(function (iv, i) {
          var x = invs.length > 1 ? padL + i * stepX : W / 2;
          var y = padT + plotH - ((Number(iv.total) || 0) / maxVal) * plotH;
          ctx.fillStyle = st.appColor || "#f59e0b";
          ctx.beginPath();
          ctx.arc(x, y, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#94a3b8";
          ctx.fillText(String(iv.number || "").slice(-5), x, H - 8);
        });

        ctx.textAlign = "right";
        ctx.fillStyle = st.appColor || "#f59e0b";
        ctx.fillText("● " + tr("المبيعات", "Sales"), W - 14, 15);
        ctx.fillStyle = "#10b981";
        ctx.fillText("● " + tr("الربح", "Profit"), W - 85, 15);
      }
    }

    var revMap = {};
    var grandRev = 0;
    (st.savedInvoices || []).forEach(function (iv) {
      if (iv.payStatus === "returned") return;
      (iv.items || []).forEach(function (it) {
        var lineRev = roundMoney((Number(it.qty) || 0) * (Number(it.price) || 0));
        revMap[it.name] = roundMoney((revMap[it.name] || 0) + lineRev);
        grandRev = roundMoney(grandRev + lineRev);
      });
    });

    var sortedRev = Object.keys(revMap).map(function (k) { return { name: k, rev: revMap[k] }; })
      .sort(function (a, b) { return b.rev - a.rev; });

    var cum = 0;
    var abcList = sortedRev.slice(0, 3).map(function (item) {
      cum += item.rev;
      var ratio = grandRev > 0 ? (cum / grandRev) : 1;
      var cls = ratio <= 0.8 ? "A" : (ratio <= 0.95 ? "B" : "C");
      return esc(item.name) + ' <span class="badge-st ' + (cls === "A" ? "st-ok" : "st-warn") + '">Class ' + cls + '</span>';
    });

    var allStock = [];
    (st.sections || []).forEach(function (s) {
      if (st.sectionTypes && st.sectionTypes[s] === "inventory") {
        (st.sectionRecords[s] || []).forEach(function (r) { allStock.push(r.name || r.title); });
      }
    });
    var stagnant = allStock.filter(function (nm) { return !revMap[nm]; }).slice(0, 3);

    var sumBox = document.getElementById("gitiTopItemsSummary");
    if (sumBox) {
      sumBox.innerHTML =
        '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:9px">' +
          '<b style="font-size:11.5px;color:#10b981">🏆 ' + esc(tr("تصنيف ABC للأعلى إيراداً:", "ABC Top Revenue SKUs:")) + '</b>' +
          '<div style="font-size:11px;color:var(--muted);margin-top:5px;line-height:1.7">' +
            (abcList.length ? abcList.join("<br>") : esc(tr("لا توجد مبيعات بعد", "No sales yet"))) +
          '</div>' +
        '</div>' +
        '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:9px">' +
          '<b style="font-size:11.5px;color:#f59e0b">🧊 ' + esc(tr("أصناف راكدة (لم تُبع):", "Stagnant Stock:")) + '</b>' +
          '<div style="font-size:11px;color:var(--muted);margin-top:5px;line-height:1.7">' +
            (stagnant.length ? stagnant.map(function (nm) { return "• " + esc(nm); }).join("<br>") : esc(tr("جميع الأصناف نشطة ممتاز!", "All SKUs active!"))) +
          '</div>' +
        '</div>';
    }
  }

  /* ==========================================================================
     8. DASHBOARD RADARS: DUE DEBT RADAR + BATCH EXPIRY RADAR
     ========================================================================== */
  function renderDueDebtRadar(container) {
    var st = getMainState();
    if (!st || !Array.isArray(st.savedInvoices)) return;

    var dueList = st.savedInvoices.filter(function (iv) {
      if (st.activeBranch !== "ALL" && iv.branch && iv.branch !== st.activeBranch) return false;
      if (iv.payStatus === "paid" || iv.payStatus === "returned") return false;
      var rem = roundMoney((Number(iv.total) || 0) - (Number(iv.paidAmount) || 0));
      return rem > 0;
    });

    if (!dueList.length) return;

    var card = document.createElement("div");
    card.className = "card";
    card.id = "gitiDueDebtRadarCard";
    card.style.borderColor = "rgba(245,158,11,0.45)";

    var rows = dueList.slice(0, 4).map(function (iv) {
      var rem = roundMoney((Number(iv.total) || 0) - (Number(iv.paidAmount) || 0));
      var phClean = String(iv.customerPhone || "").replace(/\D/g, "");
      if (phClean.indexOf("01") === 0 && phClean.length === 11) phClean = "2" + phClean;
      var msg = encodeURIComponent(
        tr("تحية طيبة أ/ ", "Hello ") + (iv.customer || "") +
        tr("، نود تذكيركم بموعد استحقاق الفاتورة رقم #", ", friendly reminder for invoice #") + iv.number +
        tr(" بمبلغ متبقي: ", " with remaining balance: ") + rem + " " + cur()
      );
      var waHref = phClean ? ("https://wa.me/" + phClean + "?text=" + msg) : ("https://wa.me/?text=" + msg);

      return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--border);font-size:12px">' +
        '<div>' +
          '<b>' + esc(iv.customer) + '</b> <span style="color:var(--muted)">(#' + esc(iv.number) + ')</span><br>' +
          '<small style="color:#ef4444;font-weight:800">' + esc(tr("متبقي:", "Due:")) + ' ' + rem.toLocaleString() + ' ' + esc(cur()) + '</small>' +
          (iv.dueDate ? ' <small style="color:var(--muted)">• 📅 ' + esc(iv.dueDate) + '</small>' : '') +
        '</div>' +
        '<div style="display:flex;gap:4px">' +
          '<button type="button" class="btn-sm" onclick="GitiKernel.openLedgerFor(\'' + esc(iv.customer) + '\')">🧾</button>' +
          '<a href="' + waHref + '" target="_blank" class="btn-sm" style="text-decoration:none;background:#16a34a;color:#fff;border-color:#16a34a">💬 ' + esc(tr("تذكير", "Remind")) + '</a>' +
        '</div>' +
      '</div>';
    }).join("");

    card.innerHTML =
      '<div class="card-hdr">' +
        '<b class="card-title" style="color:#f59e0b">🔔 ' + esc(tr("رادار التحصيل والديون المستحقة", "Due Debt & Collection Radar")) + '</b>' +
        '<span class="pill-cnt">' + dueList.length + '</span>' +
      '</div>' +
      rows;

    container.insertBefore(card, container.children[1] || null);
  }

  function renderExpiryRadar(container) {
    var ext = getKernelExt();
    var now = Date.now();
    var soon = (ext.batchLots || []).filter(function (b) {
      if (!b.expiryDate) return false;
      var diffDays = Math.ceil((new Date(b.expiryDate).getTime() - now) / 86400000);
      return diffDays <= 30;
    });

    if (!soon.length) return;

    var card = document.createElement("div");
    card.className = "card";
    card.id = "gitiExpiryRadarCard";
    card.style.borderColor = "rgba(239,68,68,0.45)";

    var rows = soon.slice(0, 4).map(function (b) {
      var diffDays = Math.ceil((new Date(b.expiryDate).getTime() - now) / 86400000);
      var statusBadge = diffDays <= 0
        ? '<span class="badge-st st-bad">' + esc(tr("منتهي الصلاحية", "Expired")) + '</span>'
        : '<span class="badge-st st-warn">' + esc(tr("متبقي ", "In ")) + diffDays + ' ' + esc(tr("يوم", "d")) + '</span>';

      return '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--border);font-size:12px">' +
        '<div><b>' + esc(b.itemName) + '</b> <span style="color:var(--muted)">(Lot: ' + esc(b.batchNo) + ')</span><br>' +
        '<small style="color:var(--muted)">📅 ' + esc(b.expiryDate) + ' • ' + esc(tr("الكمية:", "Qty:")) + ' ' + b.qty + '</small></div>' +
        statusBadge +
      '</div>';
    }).join("");

    card.innerHTML =
      '<div class="card-hdr">' +
        '<b class="card-title" style="color:#ef4444">⏳ ' + esc(tr("رادار انتهاء الصلاحية (FEFO)", "Batch Expiry Radar (FEFO)")) + '</b>' +
        '<button type="button" class="btn-sm" onclick="GitiKernel.openHub(\'expiry\')">📅 ' + esc(tr("إدارة", "Manage")) + '</button>' +
      '</div>' +
      rows;

    container.insertBefore(card, container.children[1] || null);
  }

  /* ==========================================================================
     9. KERNEL PRO HUB MODAL (11 ENTERPRISE MODULES WITH ALL TABS VISIBLE)
     ========================================================================== */
  var currentHubTab = "shift";

  function openKernelHub(tabName) {
    if (tabName) currentHubTab = tabName;
    var mc = document.getElementById("modalContainer");
    if (!mc) return;

    var tabs = [
      { id: "shift", label: "🔒 " + tr("الوردية Z-Report", "Shift Z-Report") },
      { id: "ledger", label: "🧾 " + tr("كشف حساب عميل", "Client Ledger") },
      { id: "stocktake", label: "📦 " + tr("الجرد الفعلي", "Stocktake") },
      { id: "expiry", label: "📅 " + tr("الصلاحية والتشغيلة", "Expiry & Lots") },
      { id: "treasury", label: "🏦 " + tr("الخزائن والدخل", "Treasury & P&L") },
      { id: "labels", label: "🏷️ " + tr("ملصقات الباركود", "Barcode Labels") },
      { id: "branches", label: "🏢 " + tr("مخزون الفروع", "Branch Stock") },
      { id: "suppliers", label: "🚚 " + tr("الموردون", "Suppliers") },
      { id: "quotes", label: "📋 " + tr("عروض وأقساط", "Quotes & Installments") },
      { id: "reps", label: "💼 " + tr("العمولات", "Commissions") },
      { id: "roles", label: "🔐 " + tr("الصلاحيات والسحابة", "RBAC & Sync") }
    ];

    var navHtml =
      '<div style="display:flex;flex-wrap:wrap;gap:6px;padding-bottom:8px;margin-bottom:10px">' +
        tabs.map(function (t) {
          var act = currentHubTab === t.id;
          return '<button type="button" class="btn-sm" style="white-space:nowrap;flex:1 1 auto;text-align:center;' +
            (act ? "background:var(--brand);color:#fff;border-color:var(--brand)" : "") +
            '" onclick="GitiKernel.openHub(\'' + t.id + '\')">' + esc(t.label) + '</button>';
        }).join("") +
      '</div>';

    var bodyHtml = "";
    if (currentHubTab === "shift") bodyHtml = renderShiftClosingTab();
    else if (currentHubTab === "ledger") bodyHtml = renderCustomerLedgerTab();
    else if (currentHubTab === "stocktake") bodyHtml = renderStocktakeTab();
    else if (currentHubTab === "expiry") bodyHtml = renderExpiryLotsTab();
    else if (currentHubTab === "treasury") bodyHtml = renderTreasuryAndPnlTab();
    else if (currentHubTab === "labels") bodyHtml = renderBarcodeLabelStudioTab();
    else if (currentHubTab === "branches") bodyHtml = renderBranchStockTab();
    else if (currentHubTab === "suppliers") bodyHtml = renderSuppliersTab();
    else if (currentHubTab === "quotes") bodyHtml = renderQuotesAndInstallmentsTab();
    else if (currentHubTab === "reps") bodyHtml = renderCommissionsTab();
    else bodyHtml = renderRolesAndSyncTab();

    mc.innerHTML =
      '<div class="modal-bg" onclick="if(event.target===this)GitiKernel.closeHub()">' +
        '<div class="modal-box" style="max-width:670px">' +
          '<div class="card-hdr">' +
            '<b class="card-title">🧠 ' + esc(tr("مركز إضافات نواة GITI المتقدمة v9.0", "GITI Enterprise Kernel Hub v9.0")) + '</b>' +
            '<button type="button" class="btn-sm" onclick="GitiKernel.closeHub()">✕</button>' +
          '</div>' +
          navHtml +
          '<div id="kernelHubBody" style="display:flex;flex-direction:column;gap:10px">' + bodyHtml + '</div>' +
        '</div>' +
      '</div>';

    if (currentHubTab === "labels") {
      setTimeout(drawBarcodeLabelCanvas, 20);
    }
  }

  function closeHub() {
    var mc = document.getElementById("modalContainer");
    if (mc) mc.innerHTML = "";
  }

  /* --- 9A. Shift Closing & Z-Report --- */
  function computeCurrentShiftStats() {
    var st = getMainState();
    var ext = getKernelExt();
    var closedNums = ext.closedShiftInvoiceNums || [];
    var closedExpIdx = Number(ext.closedShiftExpenseCount) || 0;

    var invCount = 0, cashSales = 0, nonCashSales = 0, shiftExpenses = 0;

    if (st) {
      (st.savedInvoices || []).forEach(function (iv) {
        if (iv.payStatus === "returned") return;
        if (closedNums.indexOf(String(iv.number)) !== -1) return;
        invCount++;
        var paid = iv.payStatus === "credit" ? 0 : roundMoney(iv.paidAmount != null ? iv.paidAmount : iv.total);
        var m = String(iv.payMethod || "");
        if (m.indexOf("بنك") !== -1 || m.indexOf("InstaPay") !== -1 || m.indexOf("بطاقة") !== -1 || m.indexOf("محفظة") !== -1) {
          nonCashSales = roundMoney(nonCashSales + paid);
        } else {
          cashSales = roundMoney(cashSales + paid);
        }
      });

      var allExp = [];
      (st.sections || []).forEach(function (s) {
        if (st.sectionTypes && st.sectionTypes[s] === "finance") {
          (st.sectionRecords[s] || []).forEach(function (r) { allExp.push(r); });
        }
      });
      var newExpCount = Math.max(0, allExp.length - closedExpIdx);
      for (var i = 0; i < newExpCount; i++) {
        shiftExpenses = roundMoney(shiftExpenses + roundMoney(allExp[i].amount));
      }
    }

    var expectedCash = roundMoney(cashSales - shiftExpenses);
    return {
      invCount: invCount,
      cashSales: cashSales,
      nonCashSales: nonCashSales,
      shiftExpenses: shiftExpenses,
      expectedCash: expectedCash
    };
  }

  function renderShiftClosingTab() {
    var ext = getKernelExt();
    var curShift = computeCurrentShiftStats();

    var historyHtml = (ext.shifts || []).slice(0, 6).map(function (sh, idx) {
      var vColor = sh.variance === 0 ? "#10b981" : (sh.variance > 0 ? "#38bdf8" : "#ef4444");
      var vLabel = sh.variance === 0 ? tr("متطابق", "Balanced") : (sh.variance > 0 ? ("+" + sh.variance + " " + tr("زيادة", "Over")) : (sh.variance + " " + tr("عجز", "Short")));
      return '<tr>' +
        '<td><b>' + esc(sh.cashier) + '</b><br><small style="color:var(--muted)">' + esc(sh.date) + '</small></td>' +
        '<td>' + sh.expectedCash.toLocaleString() + '</td>' +
        '<td>' + sh.actualCash.toLocaleString() + '</td>' +
        '<td style="color:' + vColor + '"><b>' + esc(vLabel) + '</b></td>' +
        '<td>' +
          '<button type="button" class="btn-sm" onclick="GitiKernel.printShiftZ(' + idx + ')">🖨️</button> ' +
          '<button type="button" class="btn-sm" onclick="GitiKernel.shareShiftZ(' + idx + ')">📤</button>' +
        '</td>' +
      '</tr>';
    }).join("");

    return (
      '<div class="kpi3">' +
        '<div class="kpi"><small>💵 ' + esc(tr("مبيعات الوردية كاش", "Shift Cash Sales")) + '</small><b style="color:#10b981">' + curShift.cashSales.toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
        '<div class="kpi"><small>💸 ' + esc(tr("مصروفات الوردية", "Shift Expenses")) + '</small><b style="color:#ef4444">' + curShift.shiftExpenses.toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
        '<div class="kpi"><small>🎯 ' + esc(tr("صافي الدرج المتوقع", "Expected Drawer")) + '</small><b style="color:var(--brand)">' + curShift.expectedCash.toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
      '</div>' +
      '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:10px">' +
        '<b style="font-size:12.5px">🔒 ' + esc(tr("اعتماد إغلاق الوردية الحالية (Z-Report)", "Close Current Shift & Generate Z-Report")) + '</b>' +
        '<div class="row2" style="margin-top:7px">' +
          '<input type="number" class="inp" id="shiftActualCashInp" placeholder="' + esc(tr("الجرد الفعلي للدرج (النقدية الموجودة)", "Actual Cash Counted in Drawer")) + '">' +
          '<input class="inp" id="shiftNoteInp" placeholder="' + esc(tr("ملاحظات التسليم (اختياري)", "Handover Notes (optional)")) + '">' +
        '</div>' +
        '<button type="button" class="btn btn-ok" style="margin-top:8px" onclick="GitiKernel.closeCurrentShift()">✅ ' + esc(tr("تقفيل الوردية وحفظ التقرير", "Close Shift & Save Z-Report")) + '</button>' +
      '</div>' +
      '<div class="tbl-wrap"><table class="dyn-table" style="min-width:100%">' +
        '<thead><tr><th>' + esc(tr("المسؤول / الوقت", "Cashier / Time")) + '</th><th>' + esc(tr("المتوقع", "Expected")) + '</th><th>' + esc(tr("الفعلي", "Actual")) + '</th><th>' + esc(tr("الفرق", "Variance")) + '</th><th>' + esc(tr("إجراء", "Action")) + '</th></tr></thead>' +
        '<tbody>' + (historyHtml || '<tr><td colspan="5" style="text-align:center">' + esc(tr("لا توجد ورديات مغلقة بعد", "No closed shifts yet")) + '</td></tr>') + '</tbody>' +
      '</table></div>'
    );
  }

  function closeCurrentShift() {
    var actualInp = document.getElementById("shiftActualCashInp");
    if (!actualInp || actualInp.value === "") {
      notify("⚠️ " + tr("أدخل المبلغ الفعلي الموجود في الدرج أولاً", "Enter actual cash counted in drawer"));
      return;
    }
    var actualCash = roundMoney(Number(actualInp.value) || 0);
    var note = ((document.getElementById("shiftNoteInp") || {}).value || "").trim();
    var st = getMainState();
    var ext = getKernelExt();
    var curShift = computeCurrentShiftStats();
    var variance = roundMoney(actualCash - curShift.expectedCash);

    var report = {
      id: "Z-" + Date.now().toString().slice(-5),
      date: new Date().toLocaleString("ar-EG"),
      cashier: ext.activeUserName || "المدير العام",
      invCount: curShift.invCount,
      cashSales: curShift.cashSales,
      nonCashSales: curShift.nonCashSales,
      shiftExpenses: curShift.shiftExpenses,
      expectedCash: curShift.expectedCash,
      actualCash: actualCash,
      variance: variance,
      note: note
    };

    ext.shifts.unshift(report);
    if (st) {
      ext.closedShiftInvoiceNums = (st.savedInvoices || []).map(function (iv) { return String(iv.number); });
      var expTotal = 0;
      (st.sections || []).forEach(function (s) {
        if (st.sectionTypes && st.sectionTypes[s] === "finance") expTotal += (st.sectionRecords[s] || []).length;
      });
      ext.closedShiftExpenseCount = expTotal;
    }
    saveKernelExt(ext);
    openKernelHub("shift");
    notify("🔒 " + tr("تم تقفيل الوردية وإصدار Z-Report بنجاح!", "Shift closed and Z-Report saved!"));
  }

  function printShiftZReport(idx) {
    var ext = getKernelExt();
    var sh = ext.shifts[idx];
    if (!sh) return;
    var st = getMainState();
    var org = (st && st.profile && st.profile.orgName) || "GITI ERP";

    var W = 384, H = 310;
    var canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#000000";
    ctx.textAlign = "center";
    ctx.font = "bold 20px system-ui, Tahoma";
    ctx.fillText(org.slice(0, 24), W / 2, 28);
    ctx.font = "bold 15px system-ui, Tahoma";
    ctx.fillText("تقرير إغلاق وردية (Z-REPORT) #" + sh.id, W / 2, 54);
    ctx.font = "12px system-ui, Tahoma";
    ctx.fillText(sh.date + " | " + sh.cashier, W / 2, 76);
    ctx.fillRect(10, 88, W - 20, 2);

    var lines = [
      ["عدد الفواتير:", String(sh.invCount)],
      ["مبيعات كاش:", sh.cashSales.toLocaleString() + " " + cur()],
      ["مبيعات بنكية/محافظ:", sh.nonCashSales.toLocaleString() + " " + cur()],
      ["مصروفات الوردية:", "-" + sh.shiftExpenses.toLocaleString() + " " + cur()],
      ["الدرج المتوقع:", sh.expectedCash.toLocaleString() + " " + cur()],
      ["الجرد الفعلي:", sh.actualCash.toLocaleString() + " " + cur()],
      ["العجز / الزيادة:", sh.variance.toLocaleString() + " " + cur()]
    ];
    var y = 114;
    ctx.font = "bold 14px system-ui, Tahoma";
    lines.forEach(function (ln) {
      ctx.textAlign = "right";
      ctx.fillText(ln[0], W - 14, y);
      ctx.textAlign = "left";
      ctx.fillText(ln[1], 14, y);
      y += 26;
    });

    sendCanvasToBluetoothPrinter(canvas);
  }

  function shareShiftZReport(idx) {
    var ext = getKernelExt();
    var sh = ext.shifts[idx];
    if (!sh) return;
    var text =
      "🔒 تقرير إغلاق وردية (" + sh.id + ")\n" +
      "👤 المسؤول: " + sh.cashier + "\n" +
      "📅 الوقت: " + sh.date + "\n" +
      "💵 مبيعات كاش: " + sh.cashSales + " " + cur() + "\n" +
      "💸 مصروفات: " + sh.shiftExpenses + " " + cur() + "\n" +
      "🎯 المتوقع بالدرج: " + sh.expectedCash + " " + cur() + "\n" +
      "✅ الجرد الفعلي: " + sh.actualCash + " " + cur() + "\n" +
      "⚖️ الفرق: " + sh.variance + " " + cur();

    if (navigator.share) {
      navigator.share({ title: "Z-Report " + sh.id, text: text }).catch(function () {});
    } else {
      window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank");
    }
  }

  /* --- 9B. Detailed Customer Account Statement (Ledger) & Native Share --- */
  function openLedgerForCustomer(custName) {
    selectedLedgerCust = custName || "";
    openKernelHub("ledger");
  }

  function renderCustomerLedgerTab() {
    var st = getMainState();
    var custSet = {};
    if (st) {
      (st.savedInvoices || []).forEach(function (iv) {
        if (iv.customer) custSet[iv.customer.trim()] = true;
      });
    }
    var custNames = Object.keys(custSet);
    if (!selectedLedgerCust && custNames.length) selectedLedgerCust = custNames[0];

    var opts = custNames.map(function (c) {
      return '<option value="' + esc(c) + '" ' + (c === selectedLedgerCust ? "selected" : "") + '>' + esc(c) + '</option>';
    }).join("");

    var entries = [];
    var totInvoiced = 0, totPaid = 0;

    if (st && selectedLedgerCust) {
      (st.savedInvoices || []).slice().reverse().forEach(function (iv) {
        if (String(iv.customer || "").trim() !== selectedLedgerCust) return;
        var invTot = roundMoney(iv.total);
        var paid = iv.payStatus === "credit" ? 0 : roundMoney(iv.paidAmount != null ? iv.paidAmount : invTot);

        if (iv.payStatus === "returned") {
          entries.push({ date: iv.date, ref: "#" + iv.number, type: tr("مرتجع مبيعات", "Return"), debit: 0, credit: invTot });
        } else {
          totInvoiced = roundMoney(totInvoiced + invTot);
          entries.push({ date: iv.date, ref: "#" + iv.number, type: tr("فاتورة مبيعات", "Invoice"), debit: invTot, credit: 0 });
          if (paid > 0) {
            totPaid = roundMoney(totPaid + paid);
            entries.push({ date: iv.date, ref: "#" + iv.number, type: tr("سداد دفعة", "Payment"), debit: 0, credit: paid });
          }
        }
      });
    }

    var running = 0;
    var rowsHtml = entries.map(function (e) {
      running = roundMoney(running + e.debit - e.credit);
      return '<tr>' +
        '<td>' + esc(e.date) + '<br><small style="color:var(--muted)">' + esc(e.ref) + '</small></td>' +
        '<td>' + esc(e.type) + '</td>' +
        '<td style="color:#f59e0b">' + (e.debit ? e.debit.toLocaleString() : "-") + '</td>' +
        '<td style="color:#10b981">' + (e.credit ? e.credit.toLocaleString() : "-") + '</td>' +
        '<td><b>' + running.toLocaleString() + '</b></td>' +
      '</tr>';
    }).join("");

    return (
      '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:10px">' +
        '<b style="font-size:12.5px">🧾 ' + esc(tr("كشف حساب عميل تفصيلي", "Detailed Customer Ledger")) + '</b>' +
        '<div class="row2" style="margin-top:7px">' +
          '<select class="inp" id="ledgerCustSel" onchange="GitiKernel.openLedgerFor(this.value)">' +
            (opts || '<option value="">' + esc(tr("لا يوجد عملاء بعد", "No customers yet")) + '</option>') +
          '</select>' +
          '<button type="button" class="btn btn-blue" onclick="GitiKernel.shareLedger()">📤 ' + esc(tr("مشاركة الكشف / واتساب", "Share Statement")) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="kpi3">' +
        '<div class="kpi"><small>' + esc(tr("إجمالي المسحوبات", "Total Billed")) + '</small><b>' + totInvoiced.toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
        '<div class="kpi"><small>' + esc(tr("إجمالي المسدد", "Total Paid")) + '</small><b style="color:#10b981">' + totPaid.toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
        '<div class="kpi"><small>' + esc(tr("الرصيد المستحق", "Net Balance")) + '</small><b style="color:' + (running > 0 ? "#ef4444" : "#10b981") + '">' + running.toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
      '</div>' +
      '<div class="tbl-wrap"><table class="dyn-table" style="min-width:100%">' +
        '<thead><tr><th>' + esc(tr("التاريخ", "Date")) + '</th><th>' + esc(tr("البيان", "Type")) + '</th><th>' + esc(tr("مدين", "Debit")) + '</th><th>' + esc(tr("دائن", "Credit")) + '</th><th>' + esc(tr("الرصيد", "Balance")) + '</th></tr></thead>' +
        '<tbody>' + (rowsHtml || '<tr><td colspan="5" style="text-align:center">' + esc(tr("لا توجد حركات مسجلة", "No transactions")) + '</td></tr>') + '</tbody>' +
      '</table></div>'
    );
  }

  function shareCustomerLedger() {
    if (!selectedLedgerCust) return;
    var st = getMainState();
    var lines = ["🧾 كشف حساب العميل: " + selectedLedgerCust];
    var bal = 0;

    if (st) {
      (st.savedInvoices || []).slice().reverse().forEach(function (iv) {
        if (String(iv.customer || "").trim() !== selectedLedgerCust || iv.payStatus === "returned") return;
        var invTot = roundMoney(iv.total);
        var paid = iv.payStatus === "credit" ? 0 : roundMoney(iv.paidAmount != null ? iv.paidAmount : invTot);
        bal = roundMoney(bal + invTot - paid);
        lines.push("• " + iv.date + " | #" + iv.number + " | قيمة: " + invTot + " | مدفوع: " + paid + " | رصيد: " + bal);
      });
    }
    lines.push("📌 صافي الرصيد المستحق: " + bal + " " + cur());
    var msg = lines.join("\n");

    if (navigator.share) {
      navigator.share({ title: "كشف حساب - " + selectedLedgerCust, text: msg }).catch(function () {});
    } else {
      window.open("https://wa.me/?text=" + encodeURIComponent(msg), "_blank");
    }
  }

  /* --- 9C. Physical Stocktake & Variance Reconciliation --- */
  function renderStocktakeTab() {
    var st = getMainState();
    var ext = getKernelExt();
    var items = [];

    if (st) {
      (st.sections || []).forEach(function (s) {
        if (st.sectionTypes && st.sectionTypes[s] === "inventory") {
          (st.sectionRecords[s] || []).forEach(function (r, rIdx) {
            var sku = r.sku || r.name || r.title;
            items.push({
              sec: s,
              idx: rIdx,
              sku: sku,
              name: r.name || r.title,
              sysQty: Number(r.qty != null ? r.qty : r.amount) || 0
            });
          });
        }
      });
    }

    var rowsHtml = items.map(function (it) {
      var hasCount = Object.prototype.hasOwnProperty.call(ext.stocktakeDraft || {}, it.sku);
      var counted = hasCount ? Number(ext.stocktakeDraft[it.sku]) : it.sysQty;
      var diff = counted - it.sysQty;
      var diffBadge = diff === 0
        ? '<span class="badge-st st-ok">0</span>'
        : (diff > 0
          ? '<span class="badge-st st-warn">+' + diff + '</span>'
          : '<span class="badge-st st-bad">' + diff + '</span>');

      return '<tr>' +
        '<td><b>' + esc(it.name) + '</b><br><small style="color:var(--muted)">' + esc(it.sku) + '</small></td>' +
        '<td>' + it.sysQty + '</td>' +
        '<td><input type="number" class="inp" style="width:74px;padding:4px 6px" value="' + counted + '" onchange="GitiKernel.setStockCount(\'' + esc(it.sku) + '\', this.value)"></td>' +
        '<td>' + diffBadge + '</td>' +
      '</tr>';
    }).join("");

    return (
      '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:10px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<b style="font-size:12.5px">📦 ' + esc(tr("الجرد المخزني الفعلي وتسوية الفروق", "Physical Stocktake & Variance")) + '</b>' +
          '<button type="button" class="btn-sm" style="background:var(--brand);color:#fff;border-color:var(--brand)" onclick="GitiKernel.scanForStocktake()">📷 ' + esc(tr("جرد بالكاميرا (+1)", "Camera Count (+1)")) + '</button>' +
        '</div>' +
        '<p style="font-size:11px;color:var(--muted);margin:5px 0 0">' +
          esc(tr("أدخل الكمية الفعلية على الرف أو امسح الباركود، ثم اعتمد التسوية لتحديث الأرصدة.", "Enter physical shelf count or scan barcode, then apply variance.")) +
        '</p>' +
      '</div>' +
      '<div class="tbl-wrap"><table class="dyn-table" style="min-width:100%">' +
        '<thead><tr><th>' + esc(tr("الصنف", "Item")) + '</th><th>' + esc(tr("الدفتر", "System")) + '</th><th>' + esc(tr("الفعلي", "Actual")) + '</th><th>' + esc(tr("الفرق", "Diff")) + '</th></tr></thead>' +
        '<tbody>' + (rowsHtml || '<tr><td colspan="4" style="text-align:center">' + esc(tr("لا توجد أصناف مخزنية", "No inventory items")) + '</td></tr>') + '</tbody>' +
      '</table></div>' +
      (items.length
        ? '<button type="button" class="btn btn-ok" onclick="GitiKernel.applyStocktake()">✅ ' + esc(tr("اعتماد الجرد وتحديث أرصدة المخزون", "Apply Stocktake Adjustments")) + '</button>'
        : '')
    );
  }

  function setStocktakeCount(sku, val) {
    var ext = getKernelExt();
    if (!ext.stocktakeDraft) ext.stocktakeDraft = {};
    ext.stocktakeDraft[sku] = Math.max(0, Number(val) || 0);
    saveKernelExt(ext);
    openKernelHub("stocktake");
  }

  function scanBarcodeForStocktake() {
    openCameraBarcodeScanner(function (code) {
      var st = getMainState();
      var ext = getKernelExt();
      if (!ext.stocktakeDraft) ext.stocktakeDraft = {};
      var matchedSku = code;

      if (st) {
        (st.sections || []).forEach(function (s) {
          if (st.sectionTypes && st.sectionTypes[s] === "inventory") {
            (st.sectionRecords[s] || []).forEach(function (r) {
              if (String(r.sku) === String(code) || String(r.name) === String(code)) {
                matchedSku = r.sku || r.name;
              }
            });
          }
        });
      }
      ext.stocktakeDraft[matchedSku] = (Number(ext.stocktakeDraft[matchedSku]) || 0) + 1;
      saveKernelExt(ext);
      openKernelHub("stocktake");
    });
  }

  function applyStocktakeAdjustments() {
    var st = getMainState();
    var ext = getKernelExt();
    if (!st || !ext.stocktakeDraft) return;

    var adjusted = 0;
    var activeBr = st.activeBranch === "ALL" ? ((st.branches && st.branches[0]) || "الفرع الرئيسي") : st.activeBranch;

    (st.sections || []).forEach(function (s) {
      if (st.sectionTypes && st.sectionTypes[s] === "inventory") {
        (st.sectionRecords[s] || []).forEach(function (r) {
          var sku = r.sku || r.name || r.title;
          if (Object.prototype.hasOwnProperty.call(ext.stocktakeDraft, sku)) {
            var newQty = Number(ext.stocktakeDraft[sku]);
            if (r.qty != null) r.qty = newQty;
            if (r.amount != null) r.amount = newQty;
            if (ext.branchStock[sku]) ext.branchStock[sku][activeBr] = newQty;
            adjusted++;
          }
        });
      }
    });

    ext.stocktakeLogs.unshift({
      date: new Date().toLocaleString("ar-EG"),
      user: ext.activeUserName || "المدير العام",
      itemsAdjusted: adjusted
    });
    ext.stocktakeDraft = {};
    saveMainState(st);
    saveKernelExt(ext);
    closeHub();
    setTimeout(function () { window.location.reload(); }, 250);
    notify("📦 " + tr("تم اعتماد الجرد وتحديث أرصدة المخزون بنجاح!", "Stocktake reconciled and inventory updated!"));
  }

  /* --- 9D. Batch / Lot & Expiry Radar Management --- */
  function renderExpiryLotsTab() {
    var st = getMainState();
    var ext = getKernelExt();
    var stockOpts = [];

    if (st) {
      (st.sections || []).forEach(function (s) {
        if (st.sectionTypes && st.sectionTypes[s] === "inventory") {
          (st.sectionRecords[s] || []).forEach(function (r) {
            var nm = r.name || r.title;
            if (nm) stockOpts.push('<option value="' + esc(nm) + '">' + esc(nm) + '</option>');
          });
        }
      });
    }

    var now = Date.now();
    var sorted = (ext.batchLots || []).slice().sort(function (a, b) {
      return new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime();
    });

    var rowsHtml = sorted.map(function (b, idx) {
      var diffDays = Math.ceil((new Date(b.expiryDate).getTime() - now) / 86400000);
      var badge = diffDays <= 0
        ? '<span class="badge-st st-bad">' + esc(tr("منتهي", "Expired")) + '</span>'
        : (diffDays <= 30
          ? '<span class="badge-st st-warn">' + diffDays + ' ' + esc(tr("يوم", "d")) + '</span>'
          : '<span class="badge-st st-ok">' + diffDays + ' ' + esc(tr("يوم", "d")) + '</span>');

      return '<tr>' +
        '<td><b>' + esc(b.itemName) + '</b><br><small style="color:var(--muted)">Lot: ' + esc(b.batchNo) + '</small></td>' +
        '<td>' + esc(b.expiryDate) + '</td>' +
        '<td>' + b.qty + '</td>' +
        '<td>' + badge + '</td>' +
        '<td><button type="button" class="btn-sm" style="color:#ef4444" onclick="GitiKernel.removeBatch(\'' + esc(b.id) + '\')">🗑️</button></td>' +
      '</tr>';
    }).join("");

    return (
      '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:10px">' +
        '<b style="font-size:12.5px">📅 ' + esc(tr("تسجيل تشغيلة وتاريخ صلاحية لصنف (FEFO)", "Register Item Batch & Expiry Date")) + '</b>' +
        '<div class="row2" style="margin-top:7px">' +
          '<select class="inp" id="lotItemSel">' + (stockOpts.join("") || '<option value="صنف عام">صنف عام</option>') + '</select>' +
          '<input class="inp" id="lotCodeInp" placeholder="' + esc(tr("رقم التشغيلة (Batch No)", "Batch / Lot #")) + '">' +
        '</div>' +
        '<div class="row2" style="margin-top:7px">' +
          '<input type="date" class="inp" id="lotExpInp">' +
          '<input type="number" class="inp" id="lotQtyInp" value="10" min="1" placeholder="' + esc(tr("الكمية", "Qty")) + '">' +
        '</div>' +
        '<button type="button" class="btn btn-ok" style="margin-top:7px" onclick="GitiKernel.addBatch()">➕ ' + esc(tr("إضافة التشغيلة للرقابة", "Add Batch to Radar")) + '</button>' +
      '</div>' +
      '<div class="tbl-wrap"><table class="dyn-table" style="min-width:100%">' +
        '<thead><tr><th>' + esc(tr("الصنف / التشغيلة", "Item / Lot")) + '</th><th>' + esc(tr("الانتهاء", "Expiry")) + '</th><th>' + esc(tr("الكمية", "Qty")) + '</th><th>' + esc(tr("المتبقي", "Left")) + '</th><th></th></tr></thead>' +
        '<tbody>' + (rowsHtml || '<tr><td colspan="5" style="text-align:center">' + esc(tr("لا توجد تشغيلات مسجلة", "No batches tracked")) + '</td></tr>') + '</tbody>' +
      '</table></div>'
    );
  }

  function addBatchLot() {
    var itemName = (document.getElementById("lotItemSel") || {}).value;
    var batchNo = ((document.getElementById("lotCodeInp") || {}).value || "").trim() || ("LOT-" + Date.now().toString().slice(-4));
    var expiryDate = (document.getElementById("lotExpInp") || {}).value;
    var qty = Math.max(1, Number((document.getElementById("lotQtyInp") || {}).value) || 1);

    if (!itemName || !expiryDate) {
      notify("⚠️ " + tr("اختر الصنف وتاريخ انتهاء الصلاحية", "Select item and expiry date"));
      return;
    }

    var ext = getKernelExt();
    ext.batchLots.push({
      id: "B-" + Date.now(),
      itemName: itemName,
      batchNo: batchNo,
      expiryDate: expiryDate,
      qty: qty
    });
    saveKernelExt(ext);
    openKernelHub("expiry");
    notify("📅 " + tr("تم تسجيل التشغيلة وتفعيل تنبيه الصلاحية!", "Batch registered for expiry tracking!"));
  }

  function removeBatchLot(id) {
    var ext = getKernelExt();
    ext.batchLots = (ext.batchLots || []).filter(function (b) { return b.id !== id; });
    saveKernelExt(ext);
    openKernelHub("expiry");
  }

  /* --- 9E. Multi-Treasury Channels & Profit/Loss Statement --- */
  function renderTreasuryAndPnlTab() {
    var st = getMainState();
    var ext = getKernelExt();
    var cashBal = 0, bankBal = 0, walletBal = 0;
    var grossSales = 0, cogs = 0, discounts = 0, expenses = 0;

    if (st) {
      (st.savedInvoices || []).forEach(function (iv) {
        if (iv.payStatus === "returned") return;
        grossSales = roundMoney(grossSales + roundMoney(iv.subtotal || iv.total));
        discounts = roundMoney(discounts + roundMoney(iv.discount));
        cogs = roundMoney(cogs + roundMoney(iv.cogs));

        var paid = iv.payStatus === "credit" ? 0 : roundMoney(iv.paidAmount != null ? iv.paidAmount : iv.total);
        var m = String(iv.payMethod || "");
        if (m.indexOf("بنك") !== -1 || m.indexOf("InstaPay") !== -1 || m.indexOf("بطاقة") !== -1) {
          bankBal = roundMoney(bankBal + paid);
        } else if (m.indexOf("محفظة") !== -1) {
          walletBal = roundMoney(walletBal + paid);
        } else {
          cashBal = roundMoney(cashBal + paid);
        }
      });

      (st.sections || []).forEach(function (s) {
        if (st.sectionTypes && st.sectionTypes[s] === "finance") {
          (st.sectionRecords[s] || []).forEach(function (r) {
            var amt = roundMoney(r.amount);
            expenses = roundMoney(expenses + amt);
            var pm = String(r.method || "");
            if (pm.indexOf("بنك") !== -1) bankBal = roundMoney(bankBal - amt);
            else if (pm.indexOf("محفظة") !== -1) walletBal = roundMoney(walletBal - amt);
            else cashBal = roundMoney(cashBal - amt);
          });
        }
      });
    }

    (ext.treasuryTransfers || []).forEach(function (t) {
      var a = roundMoney(t.amount);
      if (t.from === "cash") cashBal = roundMoney(cashBal - a);
      if (t.from === "bank") bankBal = roundMoney(bankBal - a);
      if (t.from === "wallet") walletBal = roundMoney(walletBal - a);
      if (t.to === "cash") cashBal = roundMoney(cashBal + a);
      if (t.to === "bank") bankBal = roundMoney(bankBal + a);
      if (t.to === "wallet") walletBal = roundMoney(walletBal + a);
    });

    var netSales = roundMoney(grossSales - discounts);
    var grossProfit = roundMoney(netSales - cogs);
    var netProfit = roundMoney(grossProfit - expenses);

    return (
      '<div class="kpi3">' +
        '<div class="kpi"><small>💵 ' + esc(tr("الخزينة النقدية", "Cash Drawer")) + '</small><b style="color:#10b981">' + cashBal.toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
        '<div class="kpi"><small>🏦 ' + esc(tr("البنك / InstaPay", "Bank / InstaPay")) + '</small><b style="color:#38bdf8">' + bankBal.toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
        '<div class="kpi"><small>📱 ' + esc(tr("المحافظ الإلكترونية", "E-Wallets")) + '</small><b style="color:#f59e0b">' + walletBal.toLocaleString() + ' ' + esc(cur()) + '</b></div>' +
      '</div>' +
      '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:10px">' +
        '<b style="font-size:12.5px">🔁 ' + esc(tr("تحويل نقدية بين الخزائن والحسابات", "Internal Treasury Transfer")) + '</b>' +
        '<div class="row3" style="margin-top:7px">' +
          '<select class="inp" id="trFromAcc"><option value="cash">' + esc(tr("من: الخزينة النقدية", "From: Cash")) + '</option><option value="bank">' + esc(tr("من: البنك", "From: Bank")) + '</option><option value="wallet">' + esc(tr("من: المحفظة", "From: Wallet")) + '</option></select>' +
          '<select class="inp" id="trToAcc"><option value="bank">' + esc(tr("إلى: البنك / InstaPay", "To: Bank")) + '</option><option value="cash">' + esc(tr("إلى: الخزينة", "To: Cash")) + '</option><option value="wallet">' + esc(tr("إلى: المحفظة", "To: Wallet")) + '</option></select>' +
          '<input type="number" class="inp" id="trAccAmt" placeholder="' + esc(tr("المبلغ", "Amount")) + '">' +
        '</div>' +
        '<button type="button" class="btn btn-ok" style="margin-top:7px" onclick="GitiKernel.transferTreasury()">✅ ' + esc(tr("تنفيذ التحويل المالي", "Execute Transfer")) + '</button>' +
      '</div>' +
      '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:10px">' +
        '<b style="font-size:12.5px">📑 ' + esc(tr("قائمة الدخل والأرباح والخسائر (P&L Statement)", "Income Statement (P&L)")) + '</b>' +
        '<div class="tbl-wrap" style="margin-top:7px"><table class="dyn-table" style="min-width:100%">' +
          '<tbody>' +
            '<tr><td>' + esc(tr("إجمالي المبيعات", "Gross Revenue")) + '</td><td style="text-align:end"><b>' + grossSales.toLocaleString() + ' ' + esc(cur()) + '</b></td></tr>' +
            '<tr><td>' + esc(tr("(-) الخصومات الممنوحة", "(-) Sales Discounts")) + '</td><td style="text-align:end;color:#f59e0b">-' + discounts.toLocaleString() + '</td></tr>' +
            '<tr><td>' + esc(tr("صافي المبيعات", "Net Sales")) + '</td><td style="text-align:end"><b>' + netSales.toLocaleString() + '</b></td></tr>' +
            '<tr><td>' + esc(tr("(-) تكلفة البضاعة المباعة (COGS)", "(-) Cost of Goods Sold")) + '</td><td style="text-align:end;color:#ef4444">-' + cogs.toLocaleString() + '</td></tr>' +
            '<tr><td><b>' + esc(tr("مجمل الربح التشغيلي", "Gross Profit")) + '</b></td><td style="text-align:end;color:#10b981"><b>' + grossProfit.toLocaleString() + '</b></td></tr>' +
            '<tr><td>' + esc(tr("(-) المصروفات الإدارية والتشغيلية", "(-) Operating Expenses")) + '</td><td style="text-align:end;color:#ef4444">-' + expenses.toLocaleString() + '</td></tr>' +
            '<tr style="background:rgba(16,185,129,.12)"><td><b>' + esc(tr("صافي الربح النهائي", "Net Income")) + '</b></td><td style="text-align:end;color:#10b981;font-size:14px"><b>' + netProfit.toLocaleString() + ' ' + esc(cur()) + '</b></td></tr>' +
          '</tbody>' +
        '</table></div>' +
      '</div>'
    );
  }

  function executeTreasuryTransfer() {
    var from = (document.getElementById("trFromAcc") || {}).value;
    var to = (document.getElementById("trToAcc") || {}).value;
    var amt = roundMoney(Number((document.getElementById("trAccAmt") || {}).value) || 0);
    if (!from || !to || from === to || amt <= 0) {
      notify("⚠️ " + tr("اختر حسابين مختلفين ومبلغ صحيح", "Select two different accounts and valid amount"));
      return;
    }
    var ext = getKernelExt();
    ext.treasuryTransfers.unshift({ from: from, to: to, amount: amt, date: new Date().toLocaleDateString("ar-EG") });
    saveKernelExt(ext);
    openKernelHub("treasury");
    notify("🏦 " + tr("تم تسجيل التحويل بين الخزائن بنجاح!", "Treasury transfer recorded!"));
  }

  /* --- 9F. Barcode & Price Tag Label Studio --- */
  function renderBarcodeLabelStudioTab() {
    var st = getMainState();
    var stockList = [];
    if (st) {
      (st.sections || []).forEach(function (s) {
        if (st.sectionTypes && st.sectionTypes[s] === "inventory") {
          (st.sectionRecords[s] || []).forEach(function (r) {
            stockList.push({
              sku: r.sku || "1001",
              name: r.name || r.title || "منتج",
              price: roundMoney(r.price != null ? r.price : r.meta)
            });
          });
        }
      });
    }
    if (!stockList.length) {
      stockList.push({ sku: "101", name: "منتج تجاري أساسي", price: 250 });
    }

    var opts = stockList.map(function (it, idx) {
      return '<option value="' + idx + '" data-sku="' + esc(it.sku) + '" data-name="' + esc(it.name) + '" data-price="' + it.price + '">' +
        esc(it.name) + ' [' + esc(it.sku) + '] — ' + it.price + ' ' + esc(cur()) +
      '</option>';
    }).join("");

    return (
      '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:10px">' +
        '<b style="font-size:12.5px">🏷️ ' + esc(tr("استوديو توليد وطباعة ملصقات الباركود", "Barcode & Price Tag Label Studio")) + '</b>' +
        '<div class="row2" style="margin-top:7px">' +
          '<select class="inp" id="lblStockSel" onchange="GitiKernel.drawBarcodeLabel()">' + opts + '</select>' +
          '<input type="number" class="inp" id="lblCopyCnt" value="6" min="1" max="40" placeholder="' + esc(tr("عدد الملصقات", "Copies")) + '">' +
        '</div>' +
        '<div style="text-align:center;margin:12px 0;padding:10px;background:#ffffff;border-radius:12px;border:1px solid #cbd5e1">' +
          '<canvas id="gitiBarcodeLabelCanvas" style="max-width:100%;height:auto"></canvas>' +
        '</div>' +
        '<div class="row2">' +
          '<button type="button" class="btn btn-blue" onclick="GitiKernel.downloadBarcodePng()">🖼️ ' + esc(tr("حفظ الملصق PNG", "Download PNG")) + '</button>' +
          '<button type="button" class="btn btn-dark" onclick="GitiKernel.printBarcodeSheet()">🖨️ ' + esc(tr("طباعة شيت ملصقات", "Print Label Sheet")) + '</button>' +
        '</div>' +
      '</div>'
    );
  }

  function drawBarcodeLabelCanvas() {
    var canvas = document.getElementById("gitiBarcodeLabelCanvas");
    var sel = document.getElementById("lblStockSel");
    if (!canvas || !sel) return;

    var opt = sel.options[sel.selectedIndex];
    var sku = (opt && opt.getAttribute("data-sku")) || "101";
    var name = (opt && opt.getAttribute("data-name")) || "Product";
    var price = (opt && opt.getAttribute("data-price")) || "0";
    var st = getMainState();
    var org = (st && st.profile && st.profile.orgName) || "GITI ERP";

    var W = 320, H = 175;
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, W - 8, H - 8);

    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.font = "bold 13px system-ui, Tahoma";
    ctx.fillText(org.slice(0, 26), W / 2, 24);

    ctx.font = "bold 15px system-ui, Tahoma";
    ctx.fillText(name.slice(0, 26), W / 2, 46);

    var codeStr = String(sku || "101");
    var x = 36;
    var barAreaW = W - 72;
    var pattern = "101";
    for (var i = 0; i < codeStr.length; i++) {
      var code = codeStr.charCodeAt(i);
      pattern += ((code >> 6) & 1) ? "110" : "100";
      pattern += ((code >> 4) & 1) ? "101" : "110";
      pattern += ((code >> 2) & 1) ? "110" : "101";
      pattern += (code & 1) ? "100" : "110";
    }
    pattern += "101";

    var unitW = Math.max(2, barAreaW / pattern.length);
    for (var p = 0; p < pattern.length; p++) {
      if (pattern[p] === "1") {
        ctx.fillRect(x + p * unitW, 56, Math.ceil(unitW), 62);
      }
    }

    ctx.font = "bold 13px monospace";
    ctx.fillText("*" + codeStr + "*", W / 2, 134);

    ctx.font = "bold 17px system-ui, Tahoma";
    ctx.fillText(Number(price).toLocaleString() + " " + cur(), W / 2, 160);
  }

  function downloadBarcodePng() {
    var canvas = document.getElementById("gitiBarcodeLabelCanvas");
    if (!canvas) return;
    var a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "Barcode_Label.png";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    notify("🖼️ " + tr("تم تنزيل ملصق الباركود!", "Barcode label downloaded!"));
  }

  function printBarcodeSheet() {
    var canvas = document.getElementById("gitiBarcodeLabelCanvas");
    if (!canvas) return;
    var count = Math.max(1, Math.min(40, Number((document.getElementById("lblCopyCnt") || {}).value) || 6));
    var dataUrl = canvas.toDataURL("image/png");
    var win = window.open("", "_blank");
    if (!win) { window.print(); return; }
    var imgs = "";
    for (var i = 0; i < count; i++) {
      imgs += '<img src="' + dataUrl + '" style="width:46%;margin:4px;border:1px dashed #94a3b8">';
    }
    win.document.write('<html><body style="margin:10px;text-align:center">' + imgs + '<script>window.onload=function(){window.print();}<\/script></body></html>');
    win.document.close();
  }

  /* --- 9G. Multi-Branch Stock Matrix & Transfers --- */
  function renderBranchStockTab() {
    var st = getMainState();
    var ext = getKernelExt();
    if (!st) return '<div style="padding:12px;color:var(--muted)">' + esc(tr("قم بإضافة صنف أو إصدار فاتورة لتفعيل مخزون الفروع", "Add stock or issue an invoice first")) + '</div>';

    var branches = st.branches || ["الفرع الرئيسي"];
    var stockItems = [];
    (st.sections || []).forEach(function (s) {
      if (st.sectionTypes && st.sectionTypes[s] === "inventory") {
        (st.sectionRecords[s] || []).forEach(function (r) {
          stockItems.push({
            key: r.sku || r.name || r.title,
            name: r.name || r.title,
            totalQty: Number(r.qty != null ? r.qty : r.amount) || 0
          });
        });
      }
    });

    stockItems.forEach(function (it) {
      if (!ext.branchStock[it.key]) {
        ext.branchStock[it.key] = {};
        ext.branchStock[it.key][branches[0]] = it.totalQty;
        for (var bi = 1; bi < branches.length; bi++) ext.branchStock[it.key][branches[bi]] = 0;
      }
    });
    saveKernelExt(ext);

    var itemOpts = stockItems.map(function (it) {
      return '<option value="' + esc(it.key) + '">' + esc(it.name) + '</option>';
    }).join("");
    var brOpts = branches.map(function (b) {
      return '<option value="' + esc(b) + '">' + esc(b) + '</option>';
    }).join("");

    var thBranches = branches.map(function (b) { return '<th>' + esc(b) + '</th>'; }).join("");
    var rows = stockItems.map(function (it) {
      var tds = branches.map(function (b) {
        var q = Number((ext.branchStock[it.key] && ext.branchStock[it.key][b]) || 0);
        return '<td><b>' + q + '</b></td>';
      }).join("");
      return '<tr><td><b>' + esc(it.name) + '</b></td>' + tds + '</tr>';
    }).join("");

    var transferLog = (ext.stockTransfers || []).slice(0, 5).map(function (trf) {
      return '<div style="font-size:11px;padding:5px 0;border-bottom:1px solid var(--border)">' +
        '🔄 <b>' + esc(trf.item) + '</b> (' + trf.qty + ') : ' + esc(trf.from) + ' ➔ ' + esc(trf.to) +
        ' <span style="color:var(--muted)">(' + esc(trf.date) + ')</span>' +
      '</div>';
    }).join("");

    return (
      '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:10px">' +
        '<b style="font-size:12.5px">🔄 ' + esc(tr("إذن تحويل بضاعة بين الفروع", "Inter-Branch Stock Transfer")) + '</b>' +
        '<div class="row2" style="margin-top:7px">' +
          '<select class="inp" id="trfItemSel">' + itemOpts + '</select>' +
          '<input type="number" class="inp" id="trfQtyInp" value="1" min="1" placeholder="' + esc(tr("الكمية", "Qty")) + '">' +
        '</div>' +
        '<div class="row2" style="margin-top:7px">' +
          '<select class="inp" id="trfFromSel">' + brOpts + '</select>' +
          '<select class="inp" id="trfToSel">' + brOpts + '</select>' +
        '</div>' +
        '<button type="button" class="btn btn-ok" style="margin-top:8px" onclick="GitiKernel.executeTransfer()">✅ ' + esc(tr("اعتماد التحويل المخزني", "Execute Stock Transfer")) + '</button>' +
      '</div>' +
      '<div class="tbl-wrap"><table class="dyn-table" style="min-width:100%">' +
        '<thead><tr><th>' + esc(tr("الصنف", "Item")) + '</th>' + thBranches + '</tr></thead>' +
        '<tbody>' + (rows || '<tr><td colspan="3">لا توجد أصناف</td></tr>') + '</tbody>' +
      '</table></div>' +
      (transferLog ? '<div><b style="font-size:11.5px">' + esc(tr("سجل التحويلات الأخيرة:", "Recent Transfers:")) + '</b>' + transferLog + '</div>' : '')
    );
  }

  function executeBranchStockTransfer() {
    var itemKey = (document.getElementById("trfItemSel") || {}).value;
    var qty = Math.max(1, Number((document.getElementById("trfQtyInp") || {}).value) || 0);
    var fromBr = (document.getElementById("trfFromSel") || {}).value;
    var toBr = (document.getElementById("trfToSel") || {}).value;

    if (!itemKey || !fromBr || !toBr || fromBr === toBr) {
      notify("⚠️ " + tr("يرجى اختيار فرعين مختلفين وصنف صحيح", "Select two different branches and a valid item"));
      return;
    }

    var ext = getKernelExt();
    if (!ext.branchStock[itemKey]) ext.branchStock[itemKey] = {};
    var avail = Number(ext.branchStock[itemKey][fromBr]) || 0;
    if (avail < qty) {
      notify("❌ " + tr("الرصيد غير كافٍ في ", "Insufficient stock in ") + fromBr + " (" + avail + ")");
      return;
    }

    ext.branchStock[itemKey][fromBr] = avail - qty;
    ext.branchStock[itemKey][toBr] = (Number(ext.branchStock[itemKey][toBr]) || 0) + qty;
    ext.stockTransfers.unshift({
      item: itemKey,
      qty: qty,
      from: fromBr,
      to: toBr,
      date: new Date().toLocaleDateString("ar-EG")
    });
    saveKernelExt(ext);
    openKernelHub("branches");
    notify("🔄 " + tr("تم تحويل البضاعة بين الفروع بنجاح!", "Inter-branch stock transferred!"));
  }

  /* --- 9H. Suppliers & Vouchers --- */
  function renderSuppliersTab() {
    var st = getMainState();
    var ext = getKernelExt();
    var supMap = {};
    if (st) {
      (st.sections || []).forEach(function (s) {
        if (st.sectionTypes && st.sectionTypes[s] === "purchases") {
          (st.sectionRecords[s] || []).forEach(function (r) {
            var sup = (r.supplier || "مورد عام").trim();
            if (!supMap[sup]) supMap[sup] = { totalPurchases: 0, creditPurchases: 0, paidVouchers: 0 };
            var c = roundMoney(r.cost);
            supMap[sup].totalPurchases = roundMoney(supMap[sup].totalPurchases + c);
            if (r.payStatus === "credit") {
              supMap[sup].creditPurchases = roundMoney(supMap[sup].creditPurchases + c);
            }
          });
        }
      });
    }

    (ext.supplierPayments || []).forEach(function (vp) {
      if (!supMap[vp.supplier]) supMap[vp.supplier] = { totalPurchases: 0, creditPurchases: 0, paidVouchers: 0 };
      supMap[vp.supplier].paidVouchers = roundMoney(supMap[vp.supplier].paidVouchers + roundMoney(vp.amount));
    });

    var supNames = Object.keys(supMap);
    var supOpts = supNames.map(function (n) { return '<option value="' + esc(n) + '">' + esc(n) + '</option>'; }).join("");

    var rows = supNames.map(function (n) {
      var d = supMap[n];
      var balance = roundMoney(Math.max(0, d.creditPurchases - d.paidVouchers));
      return '<tr>' +
        '<td><b>' + esc(n) + '</b></td>' +
        '<td>' + d.totalPurchases.toLocaleString() + '</td>' +
        '<td style="color:#10b981">' + d.paidVouchers.toLocaleString() + '</td>' +
        '<td style="color:' + (balance > 0 ? "#ef4444" : "#10b981") + '"><b>' + balance.toLocaleString() + ' ' + esc(cur()) + '</b></td>' +
      '</tr>';
    }).join("");

    return (
      '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:10px">' +
        '<b style="font-size:12.5px">💸 ' + esc(tr("إصدار سند صرف دفعة لمورد", "Issue Supplier Payment Voucher")) + '</b>' +
        '<div class="row2" style="margin-top:7px">' +
          '<select class="inp" id="supPayNameSel">' + (supOpts || '<option value="مورد عام">مورد عام</option>') + '</select>' +
          '<input type="number" class="inp" id="supPayAmtInp" placeholder="' + esc(tr("المبلغ المسدد", "Paid Amount")) + '">' +
        '</div>' +
        '<button type="button" class="btn btn-ok" style="margin-top:8px" onclick="GitiKernel.recordSupplierVoucher()">✅ ' + esc(tr("تسجيل سند الصرف وتخفيض المديونية", "Save Supplier Voucher")) + '</button>' +
      '</div>' +
      '<div class="tbl-wrap"><table class="dyn-table" style="min-width:100%">' +
        '<thead><tr><th>' + esc(tr("المورد", "Supplier")) + '</th><th>' + esc(tr("إجمالي التوريدات", "Total Supply")) + '</th><th>' + esc(tr("المسدد بسندات", "Paid Vouchers")) + '</th><th>' + esc(tr("المستحق للمورد", "Balance Due")) + '</th></tr></thead>' +
        '<tbody>' + (rows || '<tr><td colspan="4" style="text-align:center">لا توجد حركات موردين</td></tr>') + '</tbody>' +
      '</table></div>'
    );
  }

  function recordSupplierVoucher() {
    var sup = (document.getElementById("supPayNameSel") || {}).value;
    var amt = roundMoney(Math.max(0, Number((document.getElementById("supPayAmtInp") || {}).value) || 0));
    if (!sup || amt <= 0) {
      notify("⚠️ " + tr("أدخل مبلغ سداد صحيح", "Enter a valid payment amount"));
      return;
    }
    var ext = getKernelExt();
    ext.supplierPayments.unshift({
      id: "VP-" + Date.now().toString().slice(-4),
      supplier: sup,
      amount: amt,
      date: new Date().toLocaleDateString("ar-EG")
    });
    saveKernelExt(ext);
    openKernelHub("suppliers");
    notify("💸 " + tr("تم تسجيل سند صرف المورد وتحديث رصيده!", "Supplier voucher recorded!"));
  }

  /* --- 9I. Quotations & Installments --- */
  function renderQuotesAndInstallmentsTab() {
    var ext = getKernelExt();
    var quotesHtml = (ext.quotations || []).map(function (q, idx) {
      return '<div style="display:flex;justify-content:space-between;align-items:center;padding:7px;background:var(--inp-bg);border:1px solid var(--border);border-radius:10px;font-size:12px">' +
        '<div><b>' + esc(q.title) + '</b> — ' + esc(q.customer) + '<br><small style="color:var(--brand)">' + roundMoney(q.total).toLocaleString() + ' ' + esc(cur()) + '</small></div>' +
        '<button type="button" class="btn-sm" style="background:#10b981;color:#fff;border-color:#10b981" onclick="GitiKernel.convertQuoteToInv(' + idx + ')">🧾 ' + esc(tr("تحويل لفاتورة", "Convert to Invoice")) + '</button>' +
      '</div>';
    }).join("");

    var instHtml = (ext.installments || []).map(function (ins, idx) {
      return '<tr>' +
        '<td><b>' + esc(ins.customer) + '</b></td>' +
        '<td>' + esc(ins.dueDate) + '</td>' +
        '<td><b>' + roundMoney(ins.amount).toLocaleString() + ' ' + esc(cur()) + '</b></td>' +
        '<td>' + (ins.paid
          ? '<span class="badge-st st-ok">' + esc(tr("مسدد", "Paid")) + '</span>'
          : '<button type="button" class="btn-sm" onclick="GitiKernel.markInstallmentPaid(' + idx + ')">✅ ' + esc(tr("تحصيل", "Collect")) + '</button>') +
        '</td>' +
      '</tr>';
    }).join("");

    return (
      '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:10px">' +
        '<b style="font-size:12.5px">📋 ' + esc(tr("إنشاء عرض سعر سريع (بدون خصم مخزون)", "Quick Price Quotation")) + '</b>' +
        '<div class="row3" style="margin-top:7px">' +
          '<input class="inp" id="qtCustInp" placeholder="' + esc(tr("اسم العميل", "Client Name")) + '">' +
          '<input class="inp" id="qtItemInp" placeholder="' + esc(tr("البيان / الصنف", "Item / Scope")) + '">' +
          '<input type="number" class="inp" id="qtTotInp" placeholder="' + esc(tr("القيمة", "Total")) + '">' +
        '</div>' +
        '<button type="button" class="btn btn-blue" style="margin-top:7px" onclick="GitiKernel.createQuotation()">➕ ' + esc(tr("حفظ عرض السعر", "Save Quotation")) + '</button>' +
        '<div style="display:flex;flex-direction:column;gap:6px;margin-top:8px">' + quotesHtml + '</div>' +
      '</div>' +
      '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:10px">' +
        '<b style="font-size:12.5px">📅 ' + esc(tr("جدولة مديونية إلى أقساط شهرية", "Generate Monthly Installments")) + '</b>' +
        '<div class="row3" style="margin-top:7px">' +
          '<input class="inp" id="insCustInp" placeholder="' + esc(tr("اسم العميل", "Client")) + '">' +
          '<input type="number" class="inp" id="insTotInp" placeholder="' + esc(tr("إجمالي المبلغ", "Total Amount")) + '">' +
          '<input type="number" class="inp" id="insCountInp" value="3" min="2" max="36" placeholder="' + esc(tr("عدد الشهور", "Months")) + '">' +
        '</div>' +
        '<button type="button" class="btn btn-ok" style="margin-top:7px" onclick="GitiKernel.generateInstallments()">🗓️ ' + esc(tr("توليد جدول الأقساط", "Generate Schedule")) + '</button>' +
        '<div class="tbl-wrap" style="margin-top:8px"><table class="dyn-table" style="min-width:100%">' +
          '<thead><tr><th>' + esc(tr("العميل", "Client")) + '</th><th>' + esc(tr("الاستحقاق", "Due Date")) + '</th><th>' + esc(tr("القسط", "Amount")) + '</th><th>' + esc(tr("الحالة", "Status")) + '</th></tr></thead>' +
          '<tbody>' + (instHtml || '<tr><td colspan="4" style="text-align:center">لا توجد أقساط مجدولة</td></tr>') + '</tbody>' +
        '</table></div>' +
      '</div>'
    );
  }

  function createQuotation() {
    var cust = ((document.getElementById("qtCustInp") || {}).value || "").trim();
    var title = ((document.getElementById("qtItemInp") || {}).value || "").trim();
    var tot = roundMoney(Number((document.getElementById("qtTotInp") || {}).value) || 0);
    if (!cust || !title || tot <= 0) { notify("⚠️ أكمل بيانات عرض السعر"); return; }
    var ext = getKernelExt();
    ext.quotations.unshift({ customer: cust, title: title, total: tot, date: new Date().toLocaleDateString("ar-EG") });
    saveKernelExt(ext);
    openKernelHub("quotes");
    notify("📋 " + tr("تم حفظ عرض السعر بنجاح!", "Quotation saved!"));
  }

  function convertQuoteToInv(idx) {
    var ext = getKernelExt();
    var qt = ext.quotations[idx];
    var st = getMainState();
    if (!qt || !st) {
      notify("⚠️ " + tr("قم بحفظ أي إعداد أولاً لتفعيل سجل الفواتير", "Save an initial setting first"));
      return;
    }

    var invNum = ((st.profile && st.profile.invPrefix) || "INV-") + (1000 + st.savedInvoices.length + 1);
    st.savedInvoices.unshift({
      number: invNum,
      branch: st.activeBranch === "ALL" ? (st.branches[0] || "الفرع الرئيسي") : st.activeBranch,
      customer: qt.customer,
      customerPhone: "",
      payStatus: "paid",
      payMethod: "نقدي",
      paidAmount: qt.total,
      dueDate: "",
      date: new Date().toLocaleDateString("ar-EG"),
      items: [{ name: qt.title, qty: 1, cost: 0, price: qt.total }],
      customVals: {},
      discount: 0,
      vat: 0,
      subtotal: qt.total,
      cogs: 0,
      total: qt.total,
      hasVat: false,
      hasQr: true
    });
    ext.quotations.splice(idx, 1);
    saveKernelExt(ext);
    saveMainState(st);
    closeHub();
    setTimeout(function () { window.location.reload(); }, 250);
    notify("✅ " + tr("تم تحويل عرض السعر إلى فاتورة معتمدة!", "Quotation converted to invoice!"));
  }

  function generateInstallments() {
    var cust = ((document.getElementById("insCustInp") || {}).value || "").trim();
    var tot = roundMoney(Number((document.getElementById("insTotInp") || {}).value) || 0);
    var months = Math.max(2, Math.min(36, Number((document.getElementById("insCountInp") || {}).value) || 3));
    if (!cust || tot <= 0) { notify("⚠️ أدخل اسم العميل وإجمالي المبلغ"); return; }

    var ext = getKernelExt();
    var each = roundMoney(tot / months);
    var baseDate = new Date();
    for (var m = 1; m <= months; m++) {
      var d = new Date(baseDate.getFullYear(), baseDate.getMonth() + m, baseDate.getDate());
      ext.installments.push({
        customer: cust,
        dueDate: d.toISOString().slice(0, 10),
        amount: m === months ? roundMoney(tot - each * (months - 1)) : each,
        paid: false
      });
    }
    saveKernelExt(ext);
    openKernelHub("quotes");
    notify("🗓️ " + tr("تم توليد جدول الأقساط بنجاح!", "Installment schedule generated!"));
  }

  function markInstallmentPaid(idx) {
    var ext = getKernelExt();
    if (ext.installments[idx]) {
      ext.installments[idx].paid = true;
      saveKernelExt(ext);
      openKernelHub("quotes");
      notify("✅ " + tr("تم تحصيل القسط بنجاح!", "Installment collected!"));
    }
  }

  /* --- 9J. Per-Rep Commissions --- */
  function renderCommissionsTab() {
    var st = getMainState();
    var ext = getKernelExt();
    var repSalesMap = {};
    var totalSales = 0;

    if (st) {
      (st.savedInvoices || []).forEach(function (iv) {
        if (iv.payStatus === "returned") return;
        var val = roundMoney(iv.total);
        totalSales = roundMoney(totalSales + val);
        var rid = (ext.invoiceRepMap && ext.invoiceRepMap[iv.number]) || "rep1";
        repSalesMap[rid] = roundMoney((repSalesMap[rid] || 0) + val);
      });
    }

    var rows = (ext.salesReps || []).map(function (rep, idx) {
      var repSales = repSalesMap[rep.id] || 0;
      var comm = roundMoney(repSales * ((Number(rep.commissionPct) || 0) / 100));
      return '<tr>' +
        '<td><b>' + esc(rep.name) + '</b><br><small style="color:var(--muted)">' + esc(tr("مبيعاته:", "Sales:")) + ' ' + repSales.toLocaleString() + '</small></td>' +
        '<td>' + rep.commissionPct + '%</td>' +
        '<td style="color:#10b981"><b>' + comm.toLocaleString() + ' ' + esc(cur()) + '</b></td>' +
        '<td><button type="button" class="btn-sm" style="color:#ef4444" onclick="GitiKernel.removeSalesRep(' + idx + ')">🗑️</button></td>' +
      '</tr>';
    }).join("");

    return (
      '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:10px">' +
        '<b style="font-size:12.5px">💼 ' + esc(tr("إضافة مندوب / كاشير لحساب العمولات", "Add Sales Rep / Cashier")) + '</b>' +
        '<div class="row2" style="margin-top:7px">' +
          '<input class="inp" id="newRepNameInp" placeholder="' + esc(tr("اسم المندوب / البائع", "Rep Name")) + '">' +
          '<input type="number" class="inp" id="newRepPctInp" step="0.5" value="2" placeholder="' + esc(tr("نسبة العمولة %", "Commission %")) + '">' +
        '</div>' +
        '<button type="button" class="btn btn-ok" style="margin-top:7px" onclick="GitiKernel.addSalesRep()">➕ ' + esc(tr("إضافة للقائمة", "Add Rep")) + '</button>' +
      '</div>' +
      '<div class="tbl-wrap"><table class="dyn-table" style="min-width:100%">' +
        '<thead><tr><th>' + esc(tr("المندوب", "Rep")) + '</th><th>' + esc(tr("النسبة", "Rate")) + '</th><th>' + esc(tr("العمولة المستحقة", "Commission")) + '</th><th></th></tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
      '</table></div>'
    );
  }

  function addSalesRep() {
    var name = ((document.getElementById("newRepNameInp") || {}).value || "").trim();
    var pct = Number((document.getElementById("newRepPctInp") || {}).value) || 0;
    if (!name) return;
    var ext = getKernelExt();
    ext.salesReps.push({ id: "rep_" + Date.now(), name: name, commissionPct: pct });
    saveKernelExt(ext);
    openKernelHub("reps");
  }

  function removeSalesRep(idx) {
    var ext = getKernelExt();
    ext.salesReps.splice(idx, 1);
    saveKernelExt(ext);
    openKernelHub("reps");
  }

  /* --- 9K. RBAC Permissions & Cloud Sync --- */
  function renderRolesAndSyncTab() {
    var ext = getKernelExt();
    var roleBtns = (ext.roles || []).map(function (r) {
      var active = ext.activeUserName === r.name;
      return '<button type="button" class="btn-sm" style="' + (active ? "background:var(--brand);color:#fff;border-color:var(--brand)" : "") + '" onclick="GitiKernel.switchRole(\'' + esc(r.id) + '\')">' +
        (active ? "✅ " : "👤 ") + esc(r.name) + (r.pin ? " (PIN: " + esc(r.pin) + ")" : "") +
      '</button>';
    }).join(" ");

    return (
      '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:10px">' +
        '<b style="font-size:12.5px">🔐 ' + esc(tr("نظام الصلاحيات وتعدد المستخدمين (RBAC)", "Multi-Role User Permissions")) + '</b>' +
        '<p style="font-size:11.5px;color:var(--muted);margin:5px 0 8px">' +
          esc(tr("عند التبديل إلى (كاشير) يتم إخفاء التكلفة وصافي الربح وصانع النظام وحذف الفواتير تلقائياً.", "Switching to Cashier hides costs, net profit, ERP builder, and invoice deletion.")) +
        '</p>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap">' + roleBtns + '</div>' +
      '</div>' +
      '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:10px">' +
        '<b style="font-size:12.5px">☁️ ' + esc(tr("قاعدة IndexedDB وطابور المزامنة السحابية", "IndexedDB & Offline Sync Queue")) + '</b>' +
        '<div style="font-size:11.5px;color:var(--muted);margin:6px 0">' +
          esc(tr("العمليات المعلقة في الطابور:", "Queued Offline Ops:")) + ' <b>' + (ext.syncQueue || []).length + '</b> • ' +
          esc(tr("آخر مزامنة:", "Last Sync:")) + ' <b>' + esc(ext.lastCloudSync || "-") + '</b>' +
        '</div>' +
        '<div class="row2">' +
          '<button type="button" class="btn btn-blue" onclick="GitiKernel.flushSync()">☁️ ' + esc(tr("مزامنة الطابور الآن", "Flush Sync Queue")) + '</button>' +
          '<button type="button" class="btn btn-sec" onclick="GitiKernel.restoreIdb()">🗄️ ' + esc(tr("استعادة من IndexedDB", "Restore IndexedDB")) + '</button>' +
        '</div>' +
      '</div>'
    );
  }

  /* ==========================================================================
     10. AUTOMATIC DOM ENHANCER (FULL VISIBLE HEADER BUTTONS + GUARDED OBSERVER)
     ========================================================================== */
  function injectKernelSafeStyles() {
    if (document.getElementById("gitiKernelSafeStyles")) return;
    var style = document.createElement("style");
    style.id = "gitiKernelSafeStyles";
    style.textContent =
      "header, .hdr, .topbar, .app-header, .header { flex-wrap: wrap !important; height: auto !important; min-height: auto !important; gap: 8px !important; }" +
      "#appTitle, .brand-title { white-space: nowrap !important; word-break: keep-all !important; }" +
      ".brand, .hdr-brand { flex: 1 1 auto !important; min-width: 0 !important; }" +
      ".brand-sub { white-space: normal !important; line-height: 1.3 !important; }" +
      ".hdr-actions { display: flex !important; align-items: center !important; justify-content: flex-start !important; gap: 6px !important; flex-wrap: wrap !important; overflow: visible !important; max-width: 100% !important; }" +
      ".hdr-actions .icon-pill { padding: 6px 9px !important; font-size: 12px !important; white-space: nowrap !important; flex-shrink: 0 !important; }" +
      "@media (max-width: 768px) {" +
        ".hdr-actions { width: 100% !important; flex-basis: 100% !important; justify-content: space-between !important; }" +
        ".hdr-actions .icon-pill { flex: 1 1 auto !important; justify-content: center !important; text-align: center !important; }" +
      "}";
    document.head.appendChild(style);
  }

  function enhanceExistingDom() {
    try {
      if (kernelObserver) kernelObserver.disconnect();
      injectKernelSafeStyles();

      syncInvoicesWithKernel();
      var st = getMainState();

      // 1. Inject Compact Kernel Hub button into Top Header (.hdr-actions)
      var hdrActions = document.querySelector(".hdr-actions");
      if (hdrActions && !document.getElementById("gitiKernelTopBtn")) {
        var kBtn = document.createElement("button");
        kBtn.type = "button";
        kBtn.id = "gitiKernelTopBtn";
        kBtn.className = "icon-pill";
        kBtn.style.background = "rgba(var(--brand-rgb),0.22)";
        kBtn.style.borderColor = "var(--brand)";
        kBtn.innerHTML = "🧠 " + esc(tr("النواة", "Kernel"));
        kBtn.onclick = function () { openKernelHub("shift"); };
        hdrActions.insertBefore(kBtn, hdrActions.firstChild);
      }

      // 2. Inject Camera Barcode Scanner + Voice Mic + Quick POS Touch Tiles beside #skuQuickInp
      var skuInp = document.getElementById("skuQuickInp");
      if (skuInp && !document.getElementById("gitiCamScanBtn")) {
        var wrapper = document.createElement("div");
        wrapper.id = "gitiSkuScanWrapper";
        wrapper.style.cssText = "display:flex;gap:5px;width:100%;min-width:0";
        skuInp.style.minWidth = "0";
        skuInp.style.flex = "1";
        skuInp.parentNode.insertBefore(wrapper, skuInp);
        wrapper.appendChild(skuInp);

        var camBtn = document.createElement("button");
        camBtn.type = "button";
        camBtn.id = "gitiCamScanBtn";
        camBtn.className = "btn-sm";
        camBtn.style.cssText = "padding:0 10px;background:var(--brand);color:#fff;border-color:var(--brand);flex-shrink:0";
        camBtn.title = tr("مسح الباركود بالكاميرا", "Scan Barcode with Camera");
        camBtn.innerHTML = "📷";
        camBtn.onclick = function () { openCameraBarcodeScanner(null); };
        wrapper.appendChild(camBtn);

        var micBtn = document.createElement("button");
        micBtn.type = "button";
        micBtn.id = "gitiMicScanBtn";
        micBtn.className = "btn-sm";
        micBtn.style.cssText = "padding:0 10px;background:#0284c7;color:#fff;border-color:#0284c7;flex-shrink:0";
        micBtn.title = tr("إملاء صوتي للأصناف", "Voice Item Entry");
        micBtn.innerHTML = "🎙️";
        micBtn.onclick = startVoicePosAssistant;
        wrapper.appendChild(micBtn);

        injectQuickPosTouchTiles(wrapper);
      }

      // 3. Enhance Customer Lookup Banner with Loyalty Points & Ledger Button
      enhanceCustomerBannerWithLoyalty();

      if (st) {
        // 4. Enhance Invoice Receipt (#printArea) with Accurate TLV QR Canvas & Bluetooth Print
        var printArea = document.getElementById("printArea");
        if (printArea && !printArea.getAttribute("data-kernel-qr")) {
          printArea.setAttribute("data-kernel-qr", "1");
          var org = (st.profile && st.profile.orgName) || st.appName || "GITI ERP";
          var taxId = (st.profile && st.profile.taxId) || "000000000";
          var activeInv = resolveDisplayedInvoice();
          var tlvPayload = encodeTlvBase64(org, taxId, new Date().toISOString(), activeInv.total, activeInv.vat);

          var qrBox = document.createElement("div");
          qrBox.style.cssText = "margin-top:10px;padding-top:8px;border-top:1px dashed #cbd5e1;display:flex;justify-content:space-between;align-items:center;gap:10px";
          qrBox.innerHTML =
            '<div style="font-size:10.5px;color:#475569">' +
              '<b>🔐 ' + esc(tr("رمز الاستجابة السريعة المشفّر (TLV E-Invoice)", "Encrypted TLV E-Invoice QR")) + '</b><br>' +
              '<span style="font-size:9.5px;color:#64748b">' + esc(tr("الفاتورة: ", "Invoice: ")) + '#' + esc(activeInv.number) + ' • ' + esc(tr("امسح للتحقق الضريبي", "Scan to verify VAT")) + '</span>' +
            '</div>' +
            '<canvas id="gitiRealQrCanvas" style="border:1px solid #cbd5e1;border-radius:6px"></canvas>';

          var invBody = printArea.querySelector(".inv-body");
          if (invBody) invBody.appendChild(qrBox);

          var qrCanvas = document.getElementById("gitiRealQrCanvas");
          if (qrCanvas) QRGen.drawToCanvas(qrCanvas, tlvPayload, 96);

          var wrap = document.getElementById("mainWrap");
          if (wrap && !document.getElementById("gitiBtPrintBtn")) {
            var btBtn = document.createElement("button");
            btBtn.type = "button";
            btBtn.id = "gitiBtPrintBtn";
            btBtn.className = "btn btn-sec";
            btBtn.innerHTML = "🔵 " + esc(tr("طباعة حرارية عربية عبر البلوتوث (ESC/POS Raster)", "Arabic Bluetooth Thermal Print (ESC/POS)"));
            btBtn.onclick = printBluetoothEscPos;
            wrap.appendChild(btBtn);
          }
        }

        // 5. Enhance Dashboard (when .hero-wallet is visible)
        var wrapEl = document.getElementById("mainWrap");
        if (wrapEl && wrapEl.querySelector(".hero-wallet")) {
          if (!document.getElementById("gitiExpiryRadarCard")) {
            renderExpiryRadar(wrapEl);
          }
          if (!document.getElementById("gitiDueDebtRadarCard")) {
            renderDueDebtRadar(wrapEl);
          }
          if (!document.getElementById("gitiKernelAnalyticsCard")) {
            renderAnalyticsWidget(wrapEl);
          }
        }
      }

      // 6. Enforce Multi-Role Permissions
      applyRolePermissionsToDom();
    } catch (err) {
      console.error("[GITI Kernel]", err);
    } finally {
      var wrapTarget = document.getElementById("mainWrap");
      if (kernelObserver && wrapTarget) {
        kernelObserver.observe(wrapTarget, { childList: true });
      }
    }
  }

  /* ==========================================================================
     11. BOOTSTRAP OBSERVER & PUBLIC KERNEL API
     ========================================================================== */
  function initKernel() {
    try {
      var st = getMainState();
      if (st) mirrorToIndexedDB(resolveActiveStoreKey(), st);

      var wrap = document.getElementById("mainWrap");
      if (wrap && window.MutationObserver) {
        kernelObserver = new MutationObserver(function () {
          clearTimeout(enhanceTimer);
          enhanceTimer = setTimeout(enhanceExistingDom, 35);
        });
      }

      document.addEventListener("input", function (e) {
        if (e.target && (e.target.type === "tel" || e.target.id === "draftCustNameInp")) {
          setTimeout(enhanceCustomerBannerWithLoyalty, 30);
        }
      });

      enhanceExistingDom();
    } catch (e) {
      console.error("[GITI Kernel Init]", e);
    }
  }

  global.GitiKernel = {
    version: "9.0.2",
    openHub: openKernelHub,
    closeHub: closeHub,
    openScanner: openCameraBarcodeScanner,
    stopScanner: stopCameraScanner,
    startVoice: startVoicePosAssistant,
    quickAdd: quickAddTouchItem,
    setRep: setActiveSalesRep,
    printBluetooth: printBluetoothEscPos,
    setChartMode: switchChartMode,
    redeemPoints: redeemLoyaltyPoints,
    closeCurrentShift: closeCurrentShift,
    printShiftZ: printShiftZReport,
    shareShiftZ: shareShiftZReport,
    openLedgerFor: openLedgerForCustomer,
    shareLedger: shareCustomerLedger,
    setStockCount: setStocktakeCount,
    scanForStocktake: scanBarcodeForStocktake,
    applyStocktake: applyStocktakeAdjustments,
    addBatch: addBatchLot,
    removeBatch: removeBatchLot,
    transferTreasury: executeTreasuryTransfer,
    drawBarcodeLabel: drawBarcodeLabelCanvas,
    downloadBarcodePng: downloadBarcodePng,
    printBarcodeSheet: printBarcodeSheet,
    executeTransfer: executeBranchStockTransfer,
    recordSupplierVoucher: recordSupplierVoucher,
    createQuotation: createQuotation,
    convertQuoteToInv: convertQuoteToInv,
    generateInstallments: generateInstallments,
    markInstallmentPaid: markInstallmentPaid,
    addSalesRep: addSalesRep,
    removeSalesRep: removeSalesRep,
    switchRole: switchActiveRole,
    flushSync: flushSyncQueue,
    restoreIdb: restoreFromIndexedDB
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initKernel);
  } else {
    initKernel();
  }
})(window);
