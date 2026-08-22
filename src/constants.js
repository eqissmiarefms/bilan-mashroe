// ============================================================
// نموذج البيانات — يعكس بنية الملف الأصلي بالحرف
// ============================================================

export const PROVINCES = [
  "الصويرة", "مراكش", "قلعة السراغنة", "شيشاوة",
  "اليوسفية", "الحوز", "آسفي", "الرحامنة"
];

export const CYCLES = [
  "السلك الابتدائي (دون احتساب مؤسسات الريادة)",
  "السلك الابتدائي (مؤسسات الريادة)",
  "السلك الثانوي الإعدادي (دون احتساب إعداديات الريادة)",
  "السلك الثانوي الإعدادي (إعداديات الريادة)",
  "السلك الثانوي التأهيلي"
];

// الترتيب هنا يطابق ترتيب الأعمدة C..I في كل ورقة مديرية بالملف الأصلي
export const METRICS = [
  { key: "institutions", label: "عدد المؤسسات التعليمية" },
  { key: "dirProgrammed", label: "عدد المديرين المبرمج للتكوين" },
  { key: "dirTrained", label: "عدد المديرين المكونين في حالة تم التكوين" },
  { key: "projectsPrepared", label: "عدد مشاريع المؤسسة التي تم إعدادها" },
  { key: "validatedByDirector", label: "عدد المشاريع المصادق عليها من طرف المدير" },
  { key: "validatedByDP", label: "عدد المشاريع المصادق عليها من طرف المديرية الإقليمية" },
  { key: "associationsFunded", label: "عدد جمعيات دعم مدرسة النجاح الممولة" }
];

// نسب مركبة، كما في ورقة "الأكاديمية" الأصلية
export const PCT_DEFS = [
  { key: "pctTrained", label: "نسبة المديرين المكونين", num: "dirTrained", den: "dirProgrammed" },
  { key: "pctProjectsPrepared", label: "نسبة مشاريع المؤسسة المعدة", num: "projectsPrepared", den: "institutions" },
  { key: "pctValidatedByDirector", label: "نسبة المصادقة من طرف المدير", num: "validatedByDirector", den: "institutions" },
  { key: "pctValidatedByDP", label: "نسبة المصادقة من طرف المديرية الإقليمية", num: "validatedByDP", den: "institutions" },
  { key: "pctAssociationsFunded", label: "نسبة الجمعيات الممولة", num: "associationsFunded", den: "institutions" }
];

export function emptyCycleData() {
  const o = {};
  METRICS.forEach(m => { o[m.key] = 0; });
  return o;
}

export function emptyProvinceData() {
  const o = {};
  CYCLES.forEach(c => { o[c] = emptyCycleData(); });
  return o;
}

export function sumRaw(rows) {
  const t = emptyCycleData();
  rows.forEach(r => METRICS.forEach(m => { t[m.key] += Number(r?.[m.key]) || 0; }));
  return t;
}

export function pct(n, d) {
  if (!d) return null;
  return (n / d) * 100;
}

export function fmtPct(v) {
  if (v === null || v === undefined || isNaN(v)) return "—";
  return v.toFixed(1) + "%";
}
