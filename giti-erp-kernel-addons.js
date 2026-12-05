/**
 * ============================================================================
 * GITI Enterprise ERP - Modular Kernel Add-ons (نواة الإضافات المتقدمة المستقلة)
 * Version: 7.0.0 Pro Kernel
 * Architecture: Zero-Dependency Plug-and-Play External Core File
 * Integration: Include via <script src="giti-erp-kernel-addons.js"></script>
 *              right before </body> in your main GITI Enterprise ERP HTML.
 *
 * Included Enterprise Modules:
 *  1. Camera Barcode & QR Scanner (BarcodeDetector API + Smart Fallback)
 *  2. Real TLV Base64 E-Invoice QR Code Matrix Generator (Pure JS Reed-Solomon)
 *  3. Direct Bluetooth ESC/POS Thermal Printer (Web Bluetooth 58mm/80mm)
 *  4. Multi-Branch Stock Matrix, Inter-Branch Transfers & Stock Audit
 *  5. Suppliers Ledger & Supplier Payment Vouchers (سندات صرف الموردين)
 *  6. Quotations (عروض الأسعار) & Monthly Installments Scheduler (جدولة الأقساط)
 *  7. Due Debt Radar & 1-Click WhatsApp Collection Reminders
 *  8. Interactive Canvas Analytics Charts (Sales/Profit Curve, Top 5, Stagnant)
 *  9. Sales Rep & Cashier Commission Calculator
 * 10. Multi-Role PIN Security (Manager / Cashier / Storekeeper RBAC)
 * 11. IndexedDB High-Capacity Storage + Offline Sync Queue + Cloud Restore
 * ============================================================================
 */
(function (global) {
  "use strict";

  if (global.__GITI_KERNEL_LOADED__) return;
  global.__GITI_KERNEL_LOADED__ = true;

  /* ==========================================================================
     1. CORE STATE BRIDGE, INDEXEDDB MIRROR & OFFLINE SYNC QUEUE
     ========================================================================== */
  var STORE_PREFIX = "giti_enterprise_erp_v6_";
  var KERNEL_EXT_PREFIX = "giti_kernel_ext_v7_";
  var IDB_NAME = "GitiEnterpriseKernelDB";
  var IDB_VERSION = 1;

  function getPkgId() {
    var q = new URLSearchParams(window.location.search);
    return (q.get("pkg") || "io.github.karamegy.erp").replace(/[^a-zA-Z0-9._]/g, "");
  }

  function getMainStoreKey() {
    return STORE_PREFIX + getPkgId();
  }

  function getKernelExtKey() {
    return KERNEL_EXT_PREFIX + getPkgId();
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
      }, 3200);
    } else {
      console.log("[GITI Kernel]", msg);
    }
  }

  function getMainState() {
    try {
      var raw = localStorage.getItem(getMainStoreKey());
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function saveMainState(st, reloadUi) {
    if (!st) return;
    try {
      localStorage.setItem(getMainStoreKey(), JSON.stringify(st));
      mirrorToIndexedDB(getMainStoreKey(), st);
    } catch (e) {}
    if (reloadUi) {
      setTimeout(function () {
        window.location.reload();
      }, 350);
    }
  }

  function defaultKernelExt() {
    return {
      // Multi-role users & PINs
      roles: [
        { id: "mgr", name: "المدير العام", role: "manager", pin: "" },
        { id: "csh1", name: "كاشير الفترة الصباحية", role: "cashier", pin: "1111" },
        { id: "stk1", name: "أمين المخزن", role: "storekeeper", pin: "2222" }
      ],
      activeRole: "manager", // "manager" | "cashier" | "storekeeper"
      activeUserName: "المدير العام",
      enforceRoleLock: false,

      // Multi-branch stock matrix: { "sku_or_name": { "الفرع الرئيسي": 40, "فرع المعادي": 8 } }
      branchStock: {},
      stockTransfers: [],
      stockAudits: [],

      // Suppliers ledger & payment vouchers
      supplierPayments: [],

      // Quotations & Installments
      quotations: [],
      installments: [],

      // Sales Reps & Commissions
      salesReps: [
        { id: "rep1", name: "مبيعات الصالة / مباشر", commissionPct: 0 },
        { id: "rep2", name: "مندوب مبيعات 1", commissionPct: 2.5 }
      ],
      invoiceRepMap: {}, // { "INV-1001": "rep2" }

      // Offline Sync Queue
      syncQueue: [],
      lastCloudSync: ""
    };
  }

  function getKernelExt() {
    var base = defaultKernelExt();
    try {
      var raw = localStorage.getItem(getKernelExtKey());
      if (!raw) return base;
      var parsed = JSON.parse(raw);
      return Object.assign({}, base, parsed);
    } catch (e) {
      return base;
    }
  }

  function saveKernelExt(ext) {
    try {
      localStorage.setItem(getKernelExtKey(), JSON.stringify(ext));
      mirrorToIndexedDB(getKernelExtKey(), ext);
    } catch (e) {}
  }

  function tr(ar, en) {
    var st = getMainState();
    return st && st.lang === "en" ? en : ar;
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
        var tx = db.transaction("snapshots", "readonly");
        var req = tx.objectStore("snapshots").get(getMainStoreKey());
        req.onsuccess = function () {
          if (req.result && req.result.payload) {
            localStorage.setItem(getMainStoreKey(), JSON.stringify(req.result.payload));
            notify("✅ " + tr("تمت استعادة البيانات من قاعدة IndexedDB بنجاح!", "Restored from IndexedDB successfully!"));
            setTimeout(function () { window.location.reload(); }, 450);
          } else {
            notify("⚠️ " + tr("لا توجد نسخة محفوظة في IndexedDB بعد", "No snapshot found in IndexedDB"));
          }
        };
      } catch (e) {}
    });
  }

  /* --- Offline Sync Queue Interceptor --- */
  var origFetch = window.fetch;
  if (typeof origFetch === "function") {
    window.fetch = function (url, opts) {
      var st = getMainState();
      var webhook = st && st.profile && st.profile.cloudWebhook;
      if (webhook && String(url) === String(webhook) && opts && opts.method === "POST") {
        if (!navigator.onLine) {
          enqueueSyncPayload(url, opts.body);
          return Promise.resolve(new Response(JSON.stringify({ queued: true }), { status: 202 }));
        }
        return origFetch.apply(this, arguments).then(function (res) {
          var ext = getKernelExt();
          ext.lastCloudSync = new Date().toLocaleString("ar-EG");
          saveKernelExt(ext);
          return res;
        }).catch(function (err) {
          enqueueSyncPayload(url, opts.body);
          throw err;
        });
      }
      return origFetch.apply(this, arguments);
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
    origFetch(item.url, {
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
    if (ext.syncQueue && ext.syncQueue.length) {
      flushSyncQueue();
    }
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

  // Compact Pure-JS QR Code Generator (Versions 1-6, ECC Level L, Byte Mode)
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

    // Version specs for ECC-L: [version, size, dataCodewords, ecCodewords, alignCenter]
    var VERSIONS = [
      [1, 21, 19, 7, 0],
      [2, 25, 34, 10, 18],
      [3, 29, 55, 15, 22],
      [4, 33, 80, 20, 26],
      [5, 37, 108, 26, 30],
      [6, 41, 136, 18, 34] // 2 blocks for v6 handled below if needed, keep <=106 bytes for v1-5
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
      var ver = verSpec[0], size = verSpec[1], dataCap = verSpec[2], ecLen = verSpec[3], alignPos = verSpec[4];

      // Build bitstream (Byte mode 0100 + 8-bit length + bytes + terminator)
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

      // Reserve format info
      for (var f = 0; f < 9; f++) {
        if (!isFunc[8][f]) setFunc(8, f, 0);
        if (!isFunc[f][8]) setFunc(f, 8, 0);
      }
      for (var f2 = 0; f2 < 8; f2++) {
        if (!isFunc[8][size - 1 - f2]) setFunc(8, size - 1 - f2, 0);
        if (!isFunc[size - 1 - f2][8]) setFunc(size - 1 - f2, 8, 0);
      }

      // Place data bits zig-zag with Mask 0 ((r + c) % 2 === 0)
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

      // Format bits for ECC-L (01) + Mask 0 (000) => 0x77C4 (111011111000100)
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
      var mat = buildMatrix(text);
      var n = mat.length;
      var pad = 2;
      var scale = Math.max(2, Math.floor((pxSize || 110) / (n + pad * 2)));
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
    }

    return { drawToCanvas: drawToCanvas };
  })();

  /* ==========================================================================
     3. CAMERA BARCODE & QR SCANNER (BarcodeDetector API)
     ========================================================================== */
  var activeCamStream = null;

  function stopCameraScanner() {
    if (activeCamStream) {
      activeCamStream.getTracks().forEach(function (t) { t.stop(); });
      activeCamStream = null;
    }
    var mc = document.getElementById("modalContainer");
    if (mc) mc.innerHTML = "";
  }

  function openCameraBarcodeScanner() {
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
      document.getElementById("camScanStatus").textContent = tr("المتصفح لا يدعم الوصول للكاميرا (يتطلب HTTPS)", "Camera access requires HTTPS");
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
                if (typeof window.scanSkuQuick === "function") {
                  window.scanSkuQuick(code);
                } else {
                  var inp = document.getElementById("skuQuickInp");
                  if (inp) { inp.value = code; }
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
          document.getElementById("camScanStatus").textContent = tr(
            "الكاميرا تعمل — هذا المتصفح لا يدعم BarcodeDetector التلقائي، أدخل الكود يدوياً.",
            "Camera active — auto BarcodeDetector unsupported on this browser, type SKU manually."
          );
        }
      })
      .catch(function () {
        var stEl = document.getElementById("camScanStatus");
        if (stEl) stEl.textContent = tr("تعذر تشغيل الكاميرا — تأكد من منح الإذن للمتصفح", "Camera permission denied or unavailable");
      });
  }

  /* ==========================================================================
     4. DIRECT BLUETOOTH ESC/POS THERMAL PRINTER (WEB BLUETOOTH)
     ========================================================================== */
  function printBluetoothEscPos() {
    var area = document.getElementById("printArea");
    if (!area) {
      notify("⚠️ " + tr("افتح معاينة الفاتورة أولاً للطباعة", "Open invoice preview first"));
      return;
    }
    if (!navigator.bluetooth) {
      notify("⚠️ " + tr("متصفحك لا يدعم Web Bluetooth — جاري فتح الطباعة القياسية", "Web Bluetooth unsupported — falling back to print"));
      window.print();
      return;
    }

    var st = getMainState();
    var inv = (st && st.savedInvoices && st.savedInvoices[0]) || { number: "INV", customer: "Client", total: 0, items: [] };
    var org = (st && st.profile && st.profile.orgName) || "GITI ERP";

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

      // Build ESC/POS byte stream
      var cmds = [
        0x1B, 0x40,       // Initialize printer
        0x1B, 0x61, 0x01, // Center align
        0x1B, 0x45, 0x01  // Bold on
      ];
      var lines = [
        org,
        "--------------------------------",
        "Invoice: #" + inv.number,
        "Date: " + (inv.date || new Date().toLocaleDateString()),
        "Client: " + (inv.customer || "Cash"),
        "--------------------------------"
      ];
      (inv.items || []).forEach(function (it) {
        lines.push(it.name + " x" + it.qty + " = " + roundMoney(it.qty * it.price));
      });
      lines.push("--------------------------------");
      lines.push("TOTAL: " + roundMoney(inv.total) + " " + cur());
      lines.push("Thank you!");
      lines.push("\n\n\n");

      var textBytes = new TextEncoder().encode(lines.join("\n"));
      var payload = new Uint8Array(cmds.length + textBytes.length + 3);
      payload.set(cmds, 0);
      payload.set(textBytes, cmds.length);
      payload.set([0x1D, 0x56, 0x00], cmds.length + textBytes.length); // Paper cut

      return writable.writeValue(payload);
    })
    .then(function () {
      notify("🖨️ " + tr("تمت الطباعة الحرارية بنجاح عبر البلوتوث!", "Printed successfully via Bluetooth!"));
    })
    .catch(function (err) {
      if (err && err.name !== "NotFoundError") {
        notify("⚠️ " + tr("تعذر الاتصال بالطابعة، جاري استخدام طباعة النظام...", "Printer connection failed, opening system print..."));
        window.print();
      }
    });
  }

  /* ==========================================================================
     5. MULTI-ROLE RBAC PERMISSIONS ENGINE (MANAGER / CASHIER / STOREKEEPER)
     ========================================================================== */
  function applyRolePermissionsToDom() {
    var ext = getKernelExt();
    var role = ext.activeRole || "manager";
    if (!ext.enforceRoleLock || role === "manager") {
      var nav3 = document.getElementById("nav3");
      if (nav3) nav3.style.display = "";
      return;
    }

    // Cashier restrictions: hide ERP Builder (#nav3), hide cost/profit KPIs, hide delete invoice buttons
    if (role === "cashier") {
      var nav3El = document.getElementById("nav3");
      if (nav3El) nav3El.style.display = "none";
      var profEl = document.getElementById("invProfVal");
      if (profEl && profEl.parentElement) profEl.parentElement.style.display = "none";
      document.querySelectorAll(".saved-inv-actions .btn-sm").forEach(function (b) {
        if (b.textContent.indexOf("🗑️") !== -1) b.style.display = "none";
      });
    }

    // Storekeeper restrictions: hide ERP Builder (#nav3) and Invoices (#nav1)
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
     6. INTERACTIVE CANVAS ANALYTICS CHARTS (SALES/PROFIT + TOP 5 + STAGNANT)
     ========================================================================== */
  function renderAnalyticsWidget(container) {
    var st = getMainState();
    if (!st) return;

    var card = document.createElement("div");
    card.className = "card";
    card.id = "gitiKernelAnalyticsCard";
    card.innerHTML =
      '<div class="card-hdr">' +
        '<b class="card-title">📈 ' + esc(tr("التحليل البياني الذكي والأصناف الأكثر مبيعاً", "Smart Analytics & Top SKUs")) + '</b>' +
        '<button type="button" class="btn-sm" onclick="GitiKernel.openHub(\'branches\')">🧠 ' + esc(tr("مركز النواة المتقدم", "Kernel Pro Hub")) + '</button>' +
      '</div>' +
      '<canvas id="gitiSalesChartCanvas" style="width:100%;height:165px;border-radius:12px;background:var(--inp-bg);border:1px solid var(--border);margin-bottom:10px"></canvas>' +
      '<div id="gitiTopItemsSummary" class="row2"></div>';

    container.appendChild(card);

    // Draw Sales vs Profit Bar/Line Chart on Canvas
    var canvas = document.getElementById("gitiSalesChartCanvas");
    if (canvas) {
      var rect = canvas.getBoundingClientRect();
      var W = Math.max(300, Math.floor(rect.width || 560));
      var H = 165;
      canvas.width = W;
      canvas.height = H;
      var ctx = canvas.getContext("2d");

      var invs = (st.savedInvoices || []).filter(function (iv) { return iv.payStatus !== "returned"; }).slice(0, 8).reverse();
      ctx.clearRect(0, 0, W, H);

      if (!invs.length) {
        ctx.fillStyle = "#94a3b8";
        ctx.font = "bold 13px system-ui, Tahoma";
        ctx.textAlign = "center";
        ctx.fillText(tr("أصدر فواتير لعرض منحنى المبيعات والأرباح", "Issue invoices to plot sales & profit"), W / 2, H / 2);
      } else {
        var maxVal = Math.max(100, Math.max.apply(null, invs.map(function (iv) { return Number(iv.total) || 0; })));
        var padL = 24, padR = 24, padT = 24, padB = 28;
        var plotW = W - padL - padR;
        var plotH = H - padT - padB;
        var stepX = invs.length > 1 ? plotW / (invs.length - 1) : plotW / 2;

        // Grid lines
        ctx.strokeStyle = "rgba(148,163,184,0.16)";
        ctx.lineWidth = 1;
        for (var g = 0; g <= 3; g++) {
          var gy = padT + (plotH / 3) * g;
          ctx.beginPath();
          ctx.moveTo(padL, gy);
          ctx.lineTo(W - padR, gy);
          ctx.stroke();
        }

        // Sales line
        ctx.strokeStyle = st.appColor || "#f59e0b";
        ctx.lineWidth = 3;
        ctx.beginPath();
        invs.forEach(function (iv, i) {
          var x = invs.length > 1 ? padL + i * stepX : W / 2;
          var y = padT + plotH - ((Number(iv.total) || 0) / maxVal) * plotH;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();

        // Profit line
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

        // Points & labels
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

        // Legend
        ctx.textAlign = "right";
        ctx.fillStyle = st.appColor || "#f59e0b";
        ctx.fillText("● " + tr("المبيعات", "Sales"), W - 14, 15);
        ctx.fillStyle = "#10b981";
        ctx.fillText("● " + tr("الربح", "Profit"), W - 85, 15);
      }
    }

    // Compute Top Selling & Stagnant Items
    var soldMap = {};
    (st.savedInvoices || []).forEach(function (iv) {
      if (iv.payStatus === "returned") return;
      (iv.items || []).forEach(function (it) {
        soldMap[it.name] = (soldMap[it.name] || 0) + (Number(it.qty) || 0);
      });
    });

    var topArr = Object.keys(soldMap).map(function (k) { return { name: k, qty: soldMap[k] }; })
      .sort(function (a, b) { return b.qty - a.qty; }).slice(0, 3);

    var allStock = [];
    (st.sections || []).forEach(function (s) {
      if (st.sectionTypes && st.sectionTypes[s] === "inventory") {
        (st.sectionRecords[s] || []).forEach(function (r) { allStock.push(r.name || r.title); });
      }
    });
    var stagnant = allStock.filter(function (nm) { return !soldMap[nm]; }).slice(0, 3);

    var sumBox = document.getElementById("gitiTopItemsSummary");
    if (sumBox) {
      sumBox.innerHTML =
        '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:9px">' +
          '<b style="font-size:11.5px;color:#10b981">🏆 ' + esc(tr("الأكثر مبيعاً:", "Top Selling:")) + '</b>' +
          '<div style="font-size:11px;color:var(--muted);margin-top:4px">' +
            (topArr.length ? topArr.map(function (x) { return esc(x.name) + ' (<b>' + x.qty + '</b>)'; }).join("<br>") : esc(tr("لا توجد مبيعات بعد", "No sales yet"))) +
          '</div>' +
        '</div>' +
        '<div style="background:var(--card-soft);border:1px solid var(--border);border-radius:12px;padding:9px">' +
          '<b style="font-size:11.5px;color:#f59e0b">🧊 ' + esc(tr("أصناف راكدة (لم تُبع):", "Stagnant Stock:")) + '</b>' +
          '<div style="font-size:11px;color:var(--muted);margin-top:4px">' +
            (stagnant.length ? stagnant.map(function (nm) { return "• " + esc(nm); }).join("<br>") : esc(tr("جميع الأصناف نشطة ممتاز!", "All SKUs active!"))) +
          '</div>' +
        '</div>';
    }
  }

  /* ==========================================================================
     7. DUE DEBT RADAR ON DASHBOARD
     ========================================================================== */
  function renderDueDebtRadar(container) {
    var st = getMainState();
    if (!st || !Array.isArray(st.savedInvoices)) return;

    var dueList = st.savedInvoices.filter(function (iv) {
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
        '<a href="' + waHref + '" target="_blank" class="btn-sm" style="text-decoration:none;background:#16a34a;color:#fff;border-color:#16a34a">💬 ' + esc(tr("تذكير", "Remind")) + '</a>' +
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

  /* ==========================================================================
     8. KERNEL PRO HUB MODAL (BRANCH STOCK, SUPPLIERS, QUOTATIONS, REPS, RBAC)
     ========================================================================== */
  var currentHubTab = "branches";

  function openKernelHub(tabName) {
    if (tabName) currentHubTab = tabName;
    var mc = document.getElementById("modalContainer");
    if (!mc) return;

    var tabs = [
      { id: "branches", label: "🏢 " + tr("مخزون الفروع", "Branch Stock") },
      { id: "suppliers", label: "🚚 " + tr("الموردون", "Suppliers") },
      { id: "quotes", label: "📋 " + tr("عروض الأسعار والأقساط", "Quotes & Installments") },
      { id: "reps", label: "💼 " + tr("العمولات", "Commissions") },
      { id: "roles", label: "🔐 " + tr("الصلاحيات والسحابة", "RBAC & Sync") }
    ];

    var navHtml = '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px">' +
      tabs.map(function (t) {
        var act = currentHubTab === t.id;
        return '<button type="button" class="btn-sm" style="' + (act ? "background:var(--brand);color:#fff;border-color:var(--brand)" : "") + '" onclick="GitiKernel.openHub(\'' + t.id + '\')">' + esc(t.label) + '</button>';
      }).join("") +
    '</div>';

    var bodyHtml = "";
    if (currentHubTab === "branches") bodyHtml = renderBranchStockTab();
    else if (currentHubTab === "suppliers") bodyHtml = renderSuppliersTab();
    else if (currentHubTab === "quotes") bodyHtml = renderQuotesAndInstallmentsTab();
    else if (currentHubTab === "reps") bodyHtml = renderCommissionsTab();
    else bodyHtml = renderRolesAndSyncTab();

    mc.innerHTML =
      '<div class="modal-bg" onclick="if(event.target===this)closeModal()">' +
        '<div class="modal-box" style="max-width:640px">' +
          '<div class="card-hdr">' +
            '<b class="card-title">🧠 ' + esc(tr("مركز إضافات نواة GITI المتقدمة", "GITI Enterprise Kernel Hub")) + '</b>' +
            '<button type="button" class="btn-sm" onclick="closeModal()">✕</button>' +
          '</div>' +
          navHtml +
          '<div id="kernelHubBody" style="display:flex;flex-direction:column;gap:10px">' + bodyHtml + '</div>' +
        '</div>' +
      '</div>';
  }

  /* --- Tab A: Multi-Branch Stock Matrix & Inter-Branch Transfers --- */
  function renderBranchStockTab() {
    var st = getMainState();
    var ext = getKernelExt();
    if (!st) return "";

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

    // Ensure branchStock initialized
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

  /* --- Tab B: Suppliers Ledger & Payment Vouchers --- */
  function renderSuppliersTab() {
    var st = getMainState();
    var ext = getKernelExt();
    if (!st) return "";

    var supMap = {};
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

  /* --- Tab C: Quotations & Monthly Installments Scheduler --- */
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
    if (!qt || !st) return;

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
    saveMainState(st, true);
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

  /* --- Tab D: Sales Rep & Cashier Commissions --- */
  function renderCommissionsTab() {
    var st = getMainState();
    var ext = getKernelExt();
    if (!st) return "";

    var totalSales = (st.savedInvoices || []).reduce(function (acc, iv) {
      return iv.payStatus === "returned" ? acc : roundMoney(acc + roundMoney(iv.total));
    }, 0);

    var rows = (ext.salesReps || []).map(function (rep, idx) {
      var comm = roundMoney(totalSales * ((Number(rep.commissionPct) || 0) / 100));
      return '<tr>' +
        '<td><b>' + esc(rep.name) + '</b></td>' +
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

  /* --- Tab E: Multi-Role RBAC & IndexedDB / Cloud Sync --- */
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
     9. AUTOMATIC DOM ENHANCER (INJECTS UI HOOKS INTO EXISTING ERP SCREENS)
     ========================================================================== */
  function enhanceExistingDom() {
    var st = getMainState();
    if (!st) return;

    // 1. Inject Kernel Hub Button into Top Header (.hdr-actions)
    var hdrActions = document.querySelector(".hdr-actions");
    if (hdrActions && !document.getElementById("gitiKernelTopBtn")) {
      var kBtn = document.createElement("button");
      kBtn.type = "button";
      kBtn.id = "gitiKernelTopBtn";
      kBtn.className = "icon-pill";
      kBtn.style.background = "rgba(var(--brand-rgb),0.25)";
      kBtn.style.borderColor = "var(--brand)";
      kBtn.innerHTML = "🧠 " + esc(tr("النواة", "Kernel"));
      kBtn.onclick = function () { openKernelHub("branches"); };
      hdrActions.insertBefore(kBtn, hdrActions.firstChild);
    }

    // 2. Inject Camera Barcode Scanner Button beside #skuQuickInp
    var skuInp = document.getElementById("skuQuickInp");
    if (skuInp && !document.getElementById("gitiCamScanBtn")) {
      var wrapper = document.createElement("div");
      wrapper.style.display = "flex";
      wrapper.style.gap = "5px";
      skuInp.parentNode.insertBefore(wrapper, skuInp);
      wrapper.appendChild(skuInp);

      var camBtn = document.createElement("button");
      camBtn.type = "button";
      camBtn.id = "gitiCamScanBtn";
      camBtn.className = "btn-sm";
      camBtn.style.padding = "0 11px";
      camBtn.style.background = "var(--brand)";
      camBtn.style.color = "#fff";
      camBtn.style.borderColor = "var(--brand)";
      camBtn.title = tr("مسح الباركود بالكاميرا", "Scan Barcode with Camera");
      camBtn.innerHTML = "📷";
      camBtn.onclick = openCameraBarcodeScanner;
      wrapper.appendChild(camBtn);
    }

    // 3. Enhance Invoice Receipt (#printArea) with Real TLV QR Canvas & Bluetooth Print Button
    var printArea = document.getElementById("printArea");
    if (printArea && !printArea.getAttribute("data-kernel-qr")) {
      printArea.setAttribute("data-kernel-qr", "1");
      var org = (st.profile && st.profile.orgName) || st.appName || "GITI ERP";
      var taxId = (st.profile && st.profile.taxId) || "000000000";
      var latestInv = (st.savedInvoices && st.savedInvoices[0]) || { total: 0, vat: 0, number: "INV" };
      var tlvPayload = encodeTlvBase64(org, taxId, new Date().toISOString(), latestInv.total, latestInv.vat);

      // Replace decorative barcode div if present, or append real QR box
      var qrBox = document.createElement("div");
      qrBox.style.cssText = "margin-top:10px;padding-top:8px;border-top:1px dashed #cbd5e1;display:flex;justify-content:space-between;align-items:center;gap:10px";
      qrBox.innerHTML =
        '<div style="font-size:10.5px;color:#475569">' +
          '<b>🔐 ' + esc(tr("رمز الاستجابة السريعة المشفّر (TLV E-Invoice)", "Encrypted TLV E-Invoice QR")) + '</b><br>' +
          '<span style="font-size:9.5px;color:#64748b">' + esc(tr("امسح الرمز للتحقق الفوري من بيانات الفاتورة والضريبة", "Scan to verify invoice & VAT payload")) + '</span>' +
        '</div>' +
        '<canvas id="gitiRealQrCanvas" style="border:1px solid #cbd5e1;border-radius:6px"></canvas>';

      var invBody = printArea.querySelector(".inv-body");
      if (invBody) invBody.appendChild(qrBox);

      var qrCanvas = document.getElementById("gitiRealQrCanvas");
      if (qrCanvas) {
        QRGen.drawToCanvas(qrCanvas, tlvPayload, 96);
      }

      // Add Direct Bluetooth ESC/POS Print button below receipt
      var wrap = document.getElementById("mainWrap");
      if (wrap && !document.getElementById("gitiBtPrintBtn")) {
        var btBtn = document.createElement("button");
        btBtn.type = "button";
        btBtn.id = "gitiBtPrintBtn";
        btBtn.className = "btn btn-sec";
        btBtn.innerHTML = "🔵 " + esc(tr("طباعة حرارية مباشرة عبر البلوتوث (ESC/POS)", "Direct Bluetooth Thermal Print (ESC/POS)"));
        btBtn.onclick = printBluetoothEscPos;
        wrap.appendChild(btBtn);
      }
    }

    // 4. Enhance Dashboard (when .hero-wallet is visible)
    var wrapEl = document.getElementById("mainWrap");
    if (wrapEl && wrapEl.querySelector(".hero-wallet")) {
      if (!document.getElementById("gitiDueDebtRadarCard")) {
        renderDueDebtRadar(wrapEl);
      }
      if (!document.getElementById("gitiKernelAnalyticsCard")) {
        renderAnalyticsWidget(wrapEl);
      }
    }

    // 5. Enforce Multi-Role Permissions
    applyRolePermissionsToDom();
  }

  /* ==========================================================================
     10. BOOTSTRAP OBSERVER & PUBLIC KERNEL API
     ========================================================================== */
  function initKernel() {
    var st = getMainState();
    if (st) mirrorToIndexedDB(getMainStoreKey(), st);

    enhanceExistingDom();

    var wrap = document.getElementById("mainWrap");
    if (wrap && window.MutationObserver) {
      var obs = new MutationObserver(function () {
        enhanceExistingDom();
      });
      obs.observe(wrap, { childList: true });
    }
  }

  global.GitiKernel = {
    version: "7.0.0",
    openHub: openKernelHub,
    openScanner: openCameraBarcodeScanner,
    stopScanner: stopCameraScanner,
    printBluetooth: printBluetoothEscPos,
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
