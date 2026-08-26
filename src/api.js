import { auth } from "./firebase";

// رابط تطبيق الويب الصادر عن Google Apps Script (بعد النشر)
const APPS_SCRIPT_URL = import.meta.env.VITE_APPS_SCRIPT_URL;

async function getToken() {
  const user = auth.currentUser;
  if (!user) throw new Error("NOT_AUTHENTICATED");
  return user.getIdToken();
}

// GET بسيط (بدون تعقيدات CORS)
async function callGet(params) {
  const token = await getToken();
  const url = new URL(APPS_SCRIPT_URL);
  Object.entries({ ...params, token }).forEach(([k, v]) => url.searchParams.set(k, v));
  const res = await fetch(url.toString(), { method: "GET" });
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || "REQUEST_FAILED");
  return json.data;
}

// POST — نرسل بصيغة text/plain لتفادي طلب CORS التمهيدي (preflight) الذي لا يدعمه Apps Script جيدًا
async function callPost(action, payload) {
  const token = await getToken();
  const res = await fetch(APPS_SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action, token, ...payload })
  });
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || "REQUEST_FAILED");
  return json.data;
}

export async function whoami() {
  return callGet({ action: "whoami" });
}

export async function getProvinceData(province, year) {
  return callGet({ action: "getProvinceData", province, year });
}

export async function saveProvinceData(province, year, data) {
  return callPost("saveProvinceData", { province, year, data });
}

export async function getAllProvincesData(year) {
  return callGet({ action: "getAllData", year });
}