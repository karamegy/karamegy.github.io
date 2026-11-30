<div align="center">
  <img src="logo.png" alt="شعار منظومة GITI التقنية" width="110" height="110" />

  # 🚀 منظومة GITI التقنية | GITI Enterprise Tech
  **البوابة الرسمية لتطبيقات الأعمال الهجينة، أنظمة ERP، الحلول اللوجستية، والأمان السحابي**

  [![Website](https://img.shields.io/badge/Portal-karamegy.github.io-0b2238?style=for-the-badge&logo=githubpages&logoColor=white)](https://karamegy.github.io/)
  [![Google Play](https://img.shields.io/badge/Google_Play-karam.apk-01875f?style=for-the-badge&logo=googleplay&logoColor=white)](https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2)
  [![Architecture](https://img.shields.io/badge/Architecture-Offline--First_%7C_Firebase_UID-d97706?style=for-the-badge&logo=firebase&logoColor=white)](#العمارة-التقنية-والأمان-السحابي)
  [![PWA Ready](https://img.shields.io/badge/PWA_%26_TWA-Android_Ready-0284c7?style=for-the-badge&logo=android&logoColor=white)](#هيكل-ملفات-المستودع)
</div>

---

## 🌐 نبذة عن المنظومة

**منظومة GITI التقنية (GITI Enterprise Tech & Software Solutions)** هي شبكة برمجية متكاملة أسسها ويطورها المهندس **كرم حمدي عبدالعظيم محمود عجاج** (`karam.apk`)، تهدف إلى تمكين الشركات والمتاجر وقطاعات النقل والتجارة في مصر والوطن العربي عبر تطبيقات أندرويد هجينة ومنصات سحابية فائقة السرعة تعمل **دون اتصال بالإنترنت (Offline-First)** وتعتمد على التشفير السحابي وعزل البيانات.

---

## 📱 تطبيقات ومنصات منظومة GITI

| التطبيق / المنصة | التخصص والمميزات الرئيسية | الرابط المباشر |
| :--- | :--- | :--- |
| **📊 GITI - الفواتير والحسابات (ERP)** | إدارة المبيعات والمشتريات والمخازن وحسابات العملاء، وتصدير فواتير A5 وPDF بدون إنترنت مع مزامنة سحابية. | [تثبيت من Google Play](https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2) |
| **💼 EIDCO Business OS** | نظام إدارة المؤسسات للتحكم بالخزينة وحركة المخازن الفورية وفواتير العمليات التجارية. | [فتح المنصة](https://karamegy.github.io/Nal/) |
| **🛡️ أيبكس شيلد إيه آي (Apex Shield AI)** | تطبيق حماية البيانات وتشفير الاتصال وفحص أمان الشبكات لحماية الخصوصية. | [تشغيل التطبيق](https://karamegy.github.io/Vpn/) |
| **🚚 نقلة (Na2la)** | منصة إدارة أساطيل نقل البضائع والشحن اللوجستي وتتبع الرحلات التجارية في مصر. | [تصفح المنصة](https://karamegy.github.io/Na2la/) |
| **🌾 منصة العمدة للأعلاف والحبوب** | منصة تجارة إلكترونية وإمدادات متخصصة لطلبات الأعلاف والحبوب وتوزيع التوريدات. | [دخول المنصة](https://karamegy.github.io/el-omda-app/) |
| **🖨️ PR3 Studio Pro** | تطبيق الطباعة الحرارية السريعة عبر البلوتوث (بالعربية ومتعددة اللغات) لطابعات Intermec PR3 و PR2. | [فتح التطبيق](https://karamegy.github.io/Pr3/) |
| **🎮 مكتبة ألعاب السيما والفضاء** | لعبة آركيد فضائية تفاعلية تعتمد الرسوميات المتجهة (SVG) لتجربة لعب خفيفة وسريعة. | [العب الآن](https://karamegy.github.io/giti/) |

---

## ⚙️ العمارة التقنية والأمان السحابي

* **معمارية بدون خوادم تقليدية (Zero-Server & Offline-First):** التخزين المحلي الفوري عبر `IndexedDB` و`LocalStorage` و`Service Worker` لضمان استمرارية العمل عند انقطاع الإنترنت.
* **حماية وعزل البيانات (Firebase UID Isolation):** الاعتماد الكلي على قواعد بيانات **Google Cloud & Firebase Firestore** المحمية بقواعد أمان تربط كل سجل بالمعرف الفريد المشفر للمستخدم (`request.auth.uid`).
* **تطبيقات ويب تقدمية وأندرويد (PWA & TWA):** دعم التثبيت المباشر على الهواتف الذكية عبر `manifest.json` وحزم **Trusted Web Activity** و**Capacitor**.
* **تهيئة محركات البحث والذكاء الاصطناعي (SEO / GEO / ASO):** تضمين بيانات منظمة شاملة (`JSON-LD Schema Graph`)، خريطة موقع محدثة (`sitemap.xml`)، وقواعد زحف مهيأة لمحركات البحث ونماذج الذكاء الاصطناعي.

---

## 📂 هيكل ملفات المستودع

```text
karamegy.github.io/
├── index.html              # البوابة الرئيسية للمنظومة، عرض التطبيقات، والملف المهني للمطور
├── apps.html               # دليل تطبيقات ومنصات منظومة GITI
├── montda.html             # منتدى التكنولوجيا والنقاش التقني
├── tork.html               # قسم الأمان الرقمي والأدوات التقنية
├── about.html              # التعريف بالمنظومة والرؤية التقنية
├── contact.html            # قنوات التواصل والدعم الفني
├── privacy.html            # سياسة الخصوصية وحماية البيانات المعتمدة لـ Google Play
├── master.html              # لوحة إدارة المحتوى السحابية (GITI CMS)
├── 404.html                # صفحة معالجة المسارات غير الموجودة والعمل بدون اتصال
├── style.css               # ملف التنسيقات المتجاوبة والهوية البصرية
├── app.js                  # المنطق البرمجي، إدارة المقالات السحابية، التقييمات، والتعليقات
├── sw.js                   # Service Worker لإدارة التخزين المؤقت (Network-First) وعزل الإعلانات
├── manifest.json           # إعدادات تطبيق الويب التقدمي (PWA Manifest)
├── twa-manifest.json       # إعدادات حزمة أندرويد (Bubblewrap TWA)
├── robots.txt              # توجيهات الزحف لمحركات البحث وبوتات الذكاء الاصطناعي
├── sitemap.xml             # خريطة الموقع الرسمية للأرشفة
├── ads.txt                 # ملف التحقق الرسمي لحساب Google AdSense
├── logo.png                # الشعار الرسمي لمنظومة GITI التقنية
└── .well-known/            # ملفات التحقق الرقمي للروابط العميقة (Digital Asset Links)
```

---

## 👨‍💻 المؤسس والمطور

**كرم حمدي عبدالعظيم محمود عجاج** (`كرم عجاج` / `karam.apk`)  
مطور تطبيقات أندرويد وأنظمة سحابية ومؤسس **منظومة GITI التقنية** — شبرامنت، الجيزة، مصر.

* **مطور معتمد على Google Play:** حساب المطور الرسمي [`karam.apk`](https://play.google.com/store/apps/details?id=io.github.karamegy.Ton2).
* **شهادة Google Play Academy Ignite:** معتمدة برقم `194308580`.
* **شهادة أساسيات التسويق الرقمي (مهارات من Google):** معتمدة من Google و IAB Europe برقم `BH3 UNS EE5`.
* **مرشد محلي معتمد من Google (المستوى 7 — مصر):** أكثر من **2.1 مليون مشاهدة** و **6,500 مساهمة** موثقة على خرائط Google.

---

## 📜 الخصوصية والتواصل

* **سياسة الخصوصية وحذف البيانات:** [privacy.html](https://karamegy.github.io/privacy.html) | [سياسة خصوصية تطبيق الفواتير](https://karamegy.github.io/7esabat/privacy.html)
* **البريد الإلكتروني الرسمي للدعم:** `eelkady188@gmail.com`
* **البوابة الإلكترونية:** [https://karamegy.github.io/](https://karamegy.github.io/)

---

<div align="center">
  <sub>جميع الحقوق محفوظة &copy; 2026–2027 منظومة GITI التقنية (GITI Enterprise Tech — karam.apk)</sub>
</div>
