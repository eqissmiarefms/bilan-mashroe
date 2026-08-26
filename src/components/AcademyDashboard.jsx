import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { PROVINCES, CYCLES, METRICS, PCT_DEFS, emptyCycleData, sumRaw, pct, fmtPct, SCHOOL_YEARS, getDefaultSchoolYear } from '../constants';
import { getAllProvincesData } from '../api';
import * as XLSX from 'xlsx';

export default function AcademyDashboard({ onLogout }) {
  const [year, setYear] = useState(getDefaultSchoolYear());
  const [byProvince, setByProvince] = useState(null); // { province: {cycles: {...}, updatedAt} }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedPct, setSelectedPct] = useState(PCT_DEFS[0].key);

  useEffect(() => { load(); }, [year]);

  function load() {
    setLoading(true);
    setError('');
    getAllProvincesData(year)
      .then(setByProvince)
      .catch(() => setError('تعذّر تحميل بيانات المديريات.'))
      .finally(() => setLoading(false));
  }

  if (loading) {
    return <div className="center-loading"><div className="spinner"></div>جارٍ تحميل بيانات جميع المديريات — السنة الدراسية {year}...</div>;
  }
  if (error) {
    return (
      <div className="wrap">
        <div className="banner err">{error}</div>
        <button className="btn btn-primary" onClick={load}>إعادة المحاولة</button>
      </div>
    );
  }

  const importedProvinces = PROVINCES.filter(p => byProvince[p]);
  const perCycleTotals = {};
  CYCLES.forEach(c => {
    const rows = importedProvinces.map(p => byProvince[p].cycles[c] || emptyCycleData());
    perCycleTotals[c] = sumRaw(rows);
  });
  const grandTotal = sumRaw(Object.values(perCycleTotals));

  const chartByProvince = importedProvinces.map(p => {
    const t = sumRaw(CYCLES.map(c => byProvince[p].cycles[c] || emptyCycleData()));
    return { name: p, "عدد المؤسسات": t.institutions, "مصادقة المديرية": t.validatedByDP };
  });

  const chartPctGlobal = PCT_DEFS.map(pd => ({
    name: pd.label,
    "النسبة": Number((pct(grandTotal[pd.num], grandTotal[pd.den]) || 0).toFixed(1))
  }));

  // بيانات مؤشر النسبة المختار، لكل مديرية، مرتبة تنازليًا
  const selectedDef = PCT_DEFS.find(p => p.key === selectedPct) || PCT_DEFS[0];
  const pctByProvinceData = importedProvinces
    .map(p => {
      const t = sumRaw(CYCLES.map(c => byProvince[p].cycles[c] || emptyCycleData()));
      const v = pct(t[selectedDef.num], t[selectedDef.den]);
      return { name: p, value: v === null ? 0 : Number(v.toFixed(1)) };
    })
    .sort((a, b) => b.value - a.value);

  return (
    <div className="wrap">
      {importedProvinces.length < PROVINCES.length
        ? <div className="banner">تتوفر حاليًا بيانات {importedProvinces.length} من أصل {PROVINCES.length} مديريات. اللوحة أدناه تعكس المديريات المتوفرة فقط.</div>
        : <div className="banner ok">✓ بيانات المديريات الثماني متوفرة كاملة.</div>}

      <div className="card">
        <div className="card-head">
          <h3><span className="dot"></span>حالة المديريات — السنة الدراسية {year}</h3>
          <div className="btn-row" style={{ gap: 10 }}>
            <select className="select-filter" value={year} onChange={e => setYear(e.target.value)}>
              {SCHOOL_YEARS.map(y => <option key={y} value={y}>السنة الدراسية {y}</option>)}
            </select>
            <button className="btn btn-outline" onClick={load}>تحديث البيانات</button>
          </div>
        </div>
        <div className="status-grid">
          {PROVINCES.map(p => {
            const rec = byProvince[p];
            if (rec) {
              const t = sumRaw(CYCLES.map(c => rec.cycles[c] || emptyCycleData()));
              return (
                <div className="status-card done" key={p}>
                  <span className="badge">محدّثة</span>
                  <div className="name">{p}</div>
                  <div className="info">عدد المؤسسات: {t.institutions}<br />آخر تحديث: {rec.updatedAt ? new Date(rec.updatedAt).toLocaleString('ar-MA') : '—'}</div>
                </div>
              );
            }
            return (
              <div className="status-card pending" key={p}>
                <span className="badge">بدون بيانات</span>
                <div className="name">{p}</div>
                <div className="info">لم تُدخل هذه المديرية بياناتها بعد.</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <div className="card-head"><h3><span className="dot"></span>لوحة القيادة</h3></div>
        <div className="kpi-grid">
          {PCT_DEFS.map(pd => {
            const v = pct(grandTotal[pd.num], grandTotal[pd.den]);
            return (
              <div className="kpi" key={pd.key}>
                <div className="val">{fmtPct(v)}</div>
                <div className="lbl">{pd.label}</div>
              </div>
            );
          })}
        </div>
        <div className="tbl-scroll">
          <table className="data">
            <thead>
              <tr>
                <th>السلك</th>
                {METRICS.map(m => <th key={m.key}>{m.label}</th>)}
                {PCT_DEFS.map(p => <th key={p.key}>{p.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {CYCLES.map(c => {
                const t = perCycleTotals[c];
                return (
                  <tr key={c}>
                    <td className="rowlabel">{c}</td>
                    {METRICS.map(m => <td key={m.key} className="num">{t[m.key]}</td>)}
                    {PCT_DEFS.map(pd => {
                      const v = pct(t[pd.num], t[pd.den]);
                      return <td key={pd.key} className={`pct-cell ${v !== null && v < 50 ? 'low' : ''}`}>{fmtPct(v)}</td>;
                    })}
                  </tr>
                );
              })}
              <tr className="total-row">
                <td className="rowlabel">المجموع</td>
                {METRICS.map(m => <td key={m.key} className="num">{grandTotal[m.key]}</td>)}
                {PCT_DEFS.map(pd => {
                  const v = pct(grandTotal[pd.num], grandTotal[pd.den]);
                  return <td key={pd.key} className={`pct-cell ${v !== null && v < 50 ? 'low' : ''}`}>{fmtPct(v)}</td>;
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-head"><h3><span className="dot"></span>بيانات المديريات</h3></div>
        <div className="charts-grid">
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartByProvince}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontFamily: 'Almarai', fontSize: 11 }} />
                <YAxis />
                <Tooltip />
                <Legend wrapperStyle={{ fontFamily: 'Almarai', fontSize: 12 }} />
                <Bar dataKey="عدد المؤسسات" fill="#2C3E9E" />
                <Bar dataKey="مصادقة المديرية" fill="#C89B3C" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartPctGlobal} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" domain={[0, 100]} />
                <YAxis type="category" dataKey="name" width={150} tick={{ fontFamily: 'Almarai', fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="النسبة" fill="#1F6F5C" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h3><span className="dot"></span>النسب حسب المديرية الإقليمية (ترتيب تنازلي)</h3>
          <select
            className="select-filter"
            value={selectedPct}
            onChange={e => setSelectedPct(e.target.value)}
          >
            {PCT_DEFS.map(pd => (
              <option key={pd.key} value={pd.key}>{pd.label}</option>
            ))}
          </select>
        </div>
        {pctByProvinceData.length === 0 ? (
          <p className="muted">لا تتوفر بيانات كافية لعرض هذا الرسم بعد.</p>
        ) : (
          <div style={{ height: Math.max(260, pctByProvinceData.length * 46) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pctByProvinceData} layout="vertical" margin={{ left: 10, right: 30 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" domain={[0, 100]} unit="%" />
                <YAxis type="category" dataKey="name" width={140} tick={{ fontFamily: 'Almarai', fontSize: 12 }} />
                <Tooltip formatter={v => `${v}%`} />
                <Bar dataKey="value" name={selectedDef.label} radius={[0, 6, 6, 0]}>
                  <LabelList dataKey="value" position="right" formatter={v => `${v}%`} style={{ fontFamily: 'Almarai', fontSize: 12, fill: '#1B1D2B' }} />
                  {pctByProvinceData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.value < 50 ? '#A63D40' : '#1F6F5C'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-head"><h3><span className="dot"></span>تحميل النتائج النهائية</h3></div>
        <div className="btn-row">
          <button className="btn btn-gold" onClick={() => exportAcademyExcel(year, byProvince, perCycleTotals, grandTotal)}>نحميل Excel شامل</button>
          <button className="btn btn-outline" onClick={() => window.print()}>طباعة / PDF</button>
          <button className="btn btn-ghost" onClick={onLogout}>تسجيل الخروج</button>
        </div>
      </div>
    </div>
  );
}

function exportAcademyExcel(year, byProvince, perCycleTotals, grandTotal) {
  const wb = XLSX.utils.book_new();

  PROVINCES.forEach(p => {
    const rec = byProvince[p];
    const rows = [["السلك", ...METRICS.map(m => m.label)]];
    CYCLES.forEach(c => {
      const d = (rec && rec.cycles[c]) || emptyCycleData();
      rows.push([c, ...METRICS.map(m => d[m.key])]);
    });
    if (rec) {
      const t = sumRaw(CYCLES.map(c => rec.cycles[c] || emptyCycleData()));
      rows.push(["المجموع", ...METRICS.map(m => t[m.key])]);
    }
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [{ wch: 42 }, ...METRICS.map(() => ({ wch: 16 }))];
    XLSX.utils.book_append_sheet(wb, ws, p.slice(0, 31));
  });

  const header = ["السلك", ...METRICS.map(m => m.label), ...PCT_DEFS.map(p => p.label)];
  const academyRows = [header];
  CYCLES.forEach(c => {
    const t = perCycleTotals[c];
    academyRows.push([
      c, ...METRICS.map(m => t[m.key]),
      ...PCT_DEFS.map(pd => { const v = pct(t[pd.num], t[pd.den]); return v === null ? "" : Number(v.toFixed(1)); })
    ]);
  });
  academyRows.push([
    "المجموع", ...METRICS.map(m => grandTotal[m.key]),
    ...PCT_DEFS.map(pd => { const v = pct(grandTotal[pd.num], grandTotal[pd.den]); return v === null ? "" : Number(v.toFixed(1)); })
  ]);
  const wsA = XLSX.utils.aoa_to_sheet(academyRows);
  wsA['!cols'] = [{ wch: 42 }, ...METRICS.map(() => ({ wch: 14 })), ...PCT_DEFS.map(() => ({ wch: 14 }))];
  XLSX.utils.book_append_sheet(wb, wsA, "الأكاديمية");

  XLSX.writeFile(wb, `حصيلة_الأكاديمية_مراكش_آسفي_${year.replace('/', '-')}.xlsx`);
}