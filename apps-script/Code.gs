/**
 * ============================================================
 * حصيلة مشروع المؤسسة — Backend (Google Apps Script)
 * ============================================================
 * طريقة التركيب:
 * 1) افتحوا ملف Google Sheets الأصلي (نفس الذي رفعتموه، يحتوي على 8 أوراق مديريات + ورقة "الأكاديمية").
 * 2) أضيفوا ورقة جديدة باسم "Users" بعمودين: Email | Province
 *    - في عمود Province ضعوا اسم المديرية بالضبط كما في أسماء الأوراق
 *      (مثال: مراكش) أو الكلمة ACADEMY لحساب الأكاديمية (وصول شامل).
 * 3) من القائمة: Extensions > Apps Script. الصقوا هذا الملف كاملاً في Code.gs.
 * 4) من القائمة اليسرى: Project Settings > Script Properties، أضيفوا خاصية باسم
 *    FIREBASE_WEB_API_KEY وقيمتها Web API Key من إعدادات مشروع Firebase الخاص بكم
 *    (Firebase Console > Project settings > General > Web API Key).
 * 5) Deploy > New deployment > Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone
 *    انسخوا الرابط المنتهي بـ /exec وضعوه في VITE_APPS_SCRIPT_URL بملف .env بالواجهة.
 * ============================================================
 */

const PROVINCES = ["الصويرة", "مراكش", "قلعة السراغنة", "شيشاوة", "اليوسفية", "الحوز", "آسفي", "الرحامنة"];

const CYCLES = [
  "السلك الابتدائي (دون احتساب مؤسسات الريادة)",
  "السلك الابتدائي (مؤسسات الريادة)",
  "السلك الثانوي الإعدادي (دون احتساب إعداديات الريادة)",
  "السلك الثانوي الإعدادي (إعداديات الريادة)",
  "السلك الثانوي التأهيلي"
];

// ترتيب المفاتيح يطابق ترتيب الأعمدة C..I في كل ورقة مديرية
const METRIC_KEYS = [
  "institutions", "dirProgrammed", "dirTrained",
  "projectsPrepared", "validatedByDirector", "validatedByDP", "associationsFunded"
];

const DATA_START_ROW = 3;   // أول صف بيانات (بعد صف العناوين)
const DATA_START_COL = 3;   // العمود C
const TOTAL_ROW = 8;        // صف "المجموع"

// ------------------------------------------------------------
// نقاط الدخول
// ------------------------------------------------------------
function doGet(e) {
  try {
    const action = e.parameter.action;
    const email = verifyToken(e.parameter.token);
    const userRecord = getUserRecord(email);

    if (action === "whoami") {
      return jsonOut({ ok: true, data: userRecord });
    }

    if (action === "getProvinceData") {
      const province = e.parameter.province;
      assertCanAccessProvince(userRecord, province);
      return jsonOut({ ok: true, data: readProvinceSheet(province) });
    }

    if (action === "getAllData") {
      if (userRecord.role !== "academy") throw new Error("FORBIDDEN");
      const out = {};
      PROVINCES.forEach(p => {
        const sheet = getSheet(p);
        if (!sheet) return;
        out[p] = { cycles: readProvinceSheet(p), updatedAt: getLastUpdate(p) };
      });
      return jsonOut({ ok: true, data: out });
    }

    return jsonOut({ ok: false, error: "UNKNOWN_ACTION" });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err.message || err) });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const email = verifyToken(body.token);
    const userRecord = getUserRecord(email);

    if (body.action === "saveProvinceData") {
      assertCanAccessProvince(userRecord, body.province);
      writeProvinceSheet(body.province, body.data);
      setLastUpdate(body.province);
      return jsonOut({ ok: true, data: { saved: true } });
    }

    return jsonOut({ ok: false, error: "UNKNOWN_ACTION" });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err.message || err) });
  }
}

// ------------------------------------------------------------
// المصادقة والصلاحيات
// ------------------------------------------------------------
function verifyToken(token) {
  if (!token) throw new Error("MISSING_TOKEN");
  const apiKey = PropertiesService.getScriptProperties().getProperty("FIREBASE_WEB_API_KEY");
  const url = "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + apiKey;
  const res = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({ idToken: token }),
    muteHttpExceptions: true
  });
  const body = JSON.parse(res.getContentText());
  if (!body.users || !body.users[0]) throw new Error("INVALID_TOKEN");
  return body.users[0].email;
}

function getUserRecord(email) {
  const sheet = getSheet("Users");
  if (!sheet) throw new Error("USERS_SHEET_MISSING");
  const values = sheet.getDataRange().getValues(); // [ [Email, Province], ... ]
  for (let i = 1; i < values.length; i++) {
    const rowEmail = String(values[i][0] || "").trim().toLowerCase();
    if (rowEmail === email.trim().toLowerCase()) {
      const provinceCell = String(values[i][1] || "").trim();
      if (provinceCell.toUpperCase() === "ACADEMY") {
        return { role: "academy", email };
      }
      if (PROVINCES.indexOf(provinceCell) === -1) throw new Error("INVALID_PROVINCE_MAPPING");
      return { role: "coordinator", province: provinceCell, email };
    }
  }
  throw new Error("USER_NOT_AUTHORIZED");
}

function assertCanAccessProvince(userRecord, province) {
  if (userRecord.role === "academy") return;
  if (userRecord.role === "coordinator" && userRecord.province === province) return;
  throw new Error("FORBIDDEN");
}

// ------------------------------------------------------------
// قراءة/كتابة الأوراق
// ------------------------------------------------------------
function getSheet(name) {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
}

function readProvinceSheet(province) {
  const sheet = getSheet(province);
  if (!sheet) throw new Error("PROVINCE_SHEET_MISSING");
  const range = sheet.getRange(DATA_START_ROW, DATA_START_COL, CYCLES.length, METRIC_KEYS.length);
  const values = range.getValues();
  const out = {};
  CYCLES.forEach((cycle, i) => {
    const rowObj = {};
    METRIC_KEYS.forEach((key, j) => { rowObj[key] = Number(values[i][j]) || 0; });
    out[cycle] = rowObj;
  });
  return out;
}

function writeProvinceSheet(province, dataByCycle) {
  const sheet = getSheet(province);
  if (!sheet) throw new Error("PROVINCE_SHEET_MISSING");

  const grid = CYCLES.map(cycle => {
    const row = dataByCycle[cycle] || {};
    return METRIC_KEYS.map(key => Number(row[key]) || 0);
  });
  sheet.getRange(DATA_START_ROW, DATA_START_COL, CYCLES.length, METRIC_KEYS.length).setValues(grid);

  // إعادة حساب صف "المجموع" وكتابته
  const totals = METRIC_KEYS.map((_, colIdx) => grid.reduce((s, row) => s + row[colIdx], 0));
  sheet.getRange(TOTAL_ROW, DATA_START_COL, 1, METRIC_KEYS.length).setValues([totals]);
}

function setLastUpdate(province) {
  PropertiesService.getScriptProperties().setProperty("updatedAt_" + province, new Date().toISOString());
}
function getLastUpdate(province) {
  return PropertiesService.getScriptProperties().getProperty("updatedAt_" + province) || null;
}

// ------------------------------------------------------------
// أدوات
// ------------------------------------------------------------
function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
