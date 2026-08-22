# حصيلة مشروع المؤسسة — منصة مشتركة (React + Google Sheets + Firebase)

منصة تتبع حصيلة مشروع المؤسسة لأكاديمية جهة مراكش-آسفي، بخادوم مشترك حي:
كل منسق إقليمي يُدخل بيانات مديريته مباشرة على نفس ملف Google Sheets، والأكاديمية
ترى لوحة قيادة مجمّعة فوريًا دون الحاجة لأي تصدير/استيراد يدوي.

## البنية العامة

```
المتصفح (React/Vite على GitHub Pages)
   │  1) تسجيل الدخول عبر Firebase Authentication
   │  2) طلبات API (GET/POST) مرفقة برمز Firebase (ID Token)
   ▼
Google Apps Script (Web App)
   │  - يتحقق من الرمز عبر Firebase Auth REST API
   │  - يتحقق من صلاحية المستخدم (ورقة Users)
   ▼
Google Sheets (نفس ملفكم الأصلي: 8 مديريات + ورقة الأكاديمية)
```

---

## الخطوة 1 — إنشاء مشروع Firebase جديد

1. اذهبوا إلى https://console.firebase.google.com وأنشئوا مشروعًا جديدًا.
2. من القائمة الجانبية: **Build > Authentication > Get started**.
3. فعّلوا طريقة **Email/Password**.
4. لكل منسق إقليمي (ولحسابكم كأكاديمية)، أنشئوا حسابًا من تبويب **Users > Add user**
   (بريد إلكتروني + كلمة سر مؤقتة تُسلَّم للمعني بالأمر).
5. من **Project settings (⚙) > General**، انسخوا:
   - `Web API Key` (ستُستعمل في Apps Script)
   - إعدادات SDK الخاصة بتطبيق ويب جديد (Add app > Web): `apiKey`, `authDomain`,
     `projectId`, `appId` (ستُستعمل في ملف `.env`).

---

## الخطوة 2 — تجهيز Google Sheets

1. افتحوا ملف Google Sheets الأصلي (نفس الذي يحتوي على أوراق: الصويرة، مراكش... والأكاديمية).
2. أضيفوا ورقة جديدة باسم **Users** بالضبط، وضعوا فيها:

   | Email | Province |
   |---|---|
   | rachid@aref-mrs.ma | ACADEMY |
   | coord.essaouira@aref-mrs.ma | الصويرة |
   | coord.marrakech@aref-mrs.ma | مراكش |
   | ... | ... |

   > العمود Province يجب أن يطابق بالحرف اسم ورقة المديرية، أو كلمة `ACADEMY` (بحروف
   > إنجليزية كبيرة) لمنح صلاحية الاطلاع الشامل على كل المديريات.

3. تأكدوا أن بنية كل ورقة مديرية لم تتغيّر: الصف 2 عناوين، الصفوف 3 إلى 7 بيانات
   الأسلاك الخمسة، الصف 8 "المجموع" (الأعمدة C إلى I).

---

## الخطوة 3 — نشر الخادوم (Google Apps Script)

1. من داخل ملف Google Sheets: **Extensions > Apps Script**.
2. احذفوا المحتوى الافتراضي، والصقوا محتوى الملف `apps-script/Code.gs` المرفق هنا.
3. من القائمة اليسرى **Project Settings (⚙) > Script Properties > Add script property**:
   - المفتاح: `FIREBASE_WEB_API_KEY`
   - القيمة: `Web API Key` الذي نسختموه في الخطوة 1.
4. **Deploy > New deployment**:
   - Select type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
5. اضغطوا **Deploy**، وامنحوا الأذونات المطلوبة (قد يظهر تحذير Google — اختاروا
   Advanced > Go to project (unsafe) لأنه مشروعكم الخاص).
6. انسخوا الرابط الناتج (ينتهي بـ `/exec`) — هذا هو `VITE_APPS_SCRIPT_URL`.

> **ملاحظة مهمة**: في كل مرة تُعدّلون فيها كود Code.gs، يجب عمل **New deployment**
> من جديد (أو Manage deployments > Edit > New version) ليأخذ التعديل مفعوله.

---

## الخطوة 4 — إعداد الواجهة الأمامية (React)

1. ثبّتوا الحزم:
   ```bash
   npm install
   ```
2. انسخوا `.env.example` إلى `.env` واملؤوا القيم:
   ```
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_APP_ID=...
   VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/XXXXX/exec
   ```
3. جرّبوا محليًا:
   ```bash
   npm run dev
   ```
   افتحوا الرابط المعروض، وسجّلوا الدخول بأحد الحسابات التي أنشأتموها في Firebase.

---

## الخطوة 5 — النشر على GitHub Pages

1. في `vite.config.js`، غيّروا `base` ليطابق اسم مستودعكم على GitHub، مثلاً:
   ```js
   base: '/bilan-mashroe-moassassa/'
   ```
2. أنشئوا مستودع GitHub جديد وارفعوا المشروع إليه (باستثناء `.env` و`node_modules`،
   وهما مستثنيان تلقائيًا عبر `.gitignore`).
3. انشروا:
   ```bash
   npm run deploy
   ```
   هذا الأمر يبني المشروع وينشر مجلد `dist` على فرع `gh-pages` تلقائيًا.
4. من إعدادات المستودع على GitHub: **Settings > Pages**، تأكدوا أن المصدر هو
   فرع `gh-pages`. الموقع سيكون متاحًا على:
   `https://<username>.github.io/bilan-mashroe-moassassa/`

> بما أن ملف `.env` غير مرفوع على GitHub (لأسباب أمنية)، يجب تنفيذ `npm run deploy`
> من جهازكم المحلي حيث يوجد ملف `.env` الحقيقي، وليس عبر GitHub Actions مباشرة إلا
> إذا أضفتم متغيرات البيئة كـ Secrets في إعدادات المستودع.

---

## استكشاف الأخطاء

- **"حسابكم غير مُدرج في قائمة المستخدمين المخوّلين"**: تحقّقوا من وجود البريد
  الإلكتروني بالضبط (بدون فراغات) في ورقة `Users`.
- **فشل تحميل البيانات / خطأ شبكة**: تأكّدوا من أن رابط `VITE_APPS_SCRIPT_URL`
  صحيح وينتهي بـ `/exec`، وأن آخر نشر (`deployment`) في Apps Script محدَّث.
- **قيم غريبة أو فارغة**: تأكّدوا أن أسماء أوراق المديريات في Google Sheets
  مطابقة تمامًا للأسماء المستعملة في الكود (`src/constants.js` و`Code.gs`).

---

## الأمان

- كل طلب من الواجهة يحمل رمز Firebase (ID Token) يتحقق منه Apps Script مباشرة
  مع خوادم Firebase قبل أي قراءة أو كتابة.
- التحقق من الصلاحية (منسق ↔ مديريته فقط) يتم **داخل Apps Script نفسه**، وليس فقط
  في الواجهة — أي لا يمكن لمنسق تعديل بيانات مديرية أخرى حتى لو حاول التلاعب
  بالطلبات مباشرة.
- الأكاديمية (`ACADEMY`) وحدها يمكنها الاطلاع على بيانات كل المديريات مجتمعة.
