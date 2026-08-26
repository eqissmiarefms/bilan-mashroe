import { useEffect, useState, useCallback, useRef } from 'react';
import { CYCLES, METRICS, PCT_DEFS, emptyProvinceData, sumRaw, pct, fmtPct, SCHOOL_YEARS, getDefaultSchoolYear } from '../constants';
import { getProvinceData, saveProvinceData } from '../api';
import * as XLSX from 'xlsx';

// حفظ تلقائي مع تأخير بسيط (debounce) لتقليل عدد الطلبات نحو الخادوم
function useDebouncedCallback(callback, delay) {
  const timer = useRef(null);
  return useCallback((...args) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => callback(...args), delay);
  }, [callback, delay]);
}

export default function ProvinceForm({ province, onLogout }) {
  const [year, setYear] = useState(getDefaultSchoolYear());
  const [data, setData] = useState(emptyProvinceData());
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState('idle'); // idle | saving | saved | error
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setSaveState('idle');
    getProvinceData(province, year)
      .then(remote => { if (active) setData({ ...emptyProvinceData(), ...remote }); })
      .catch(() => { if (active) setLoadError('تعذّر تحميل البيانات. تحققوا من الاتصال بالإنترنت.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [province, year]);

  const doSave = useCallback((nextData) => {
    setSaveState('saving');
    saveProvinceData(province, year, nextData)
      .then(() => setSaveState('saved'))
      .catch(() => setSaveState('error'));
  }, [province, year]);

  const debouncedSave = useDebouncedCallback(doSave, 900);

  function updateCell(cycle, key, value) {
    const v = value === '' ? 0 : Math.max(0, Number(value) || 0);
    const next = { ...data, [cycle]: { ...data[cycle], [key]: v } };
    setData(next);
    debouncedSave(next);
  }

  if (loading) {
    return <div className="center-loading"><div className="spinner"></div>جارٍ تحميل بيانات مديرية {province} — السنة الدراسية {year}...</div>;
  }

  const totalRow = sumRaw(CYCLES.map(c => data[c]));

  return (
    <div className="wrap">
      {loadError && <div className="banner err">{loadError}</div>}
      <div className="banner ok">
        {saveState === 'saving' && '⏳ جارٍ حفظ التعديلات...'}
        {saveState === 'saved' && '✓ تم حفظ آخر تعديلاتكم .'}
        {saveState === 'error' && '⚠ تعذّر الحفظ. تحققوا من الاتصال ثم أعيدوا المحاولة (سيُعاد تلقائيًا عند أي تعديل جديد).'}
        {saveState === 'idle' && `المرجو تعبئة المعطيات المطلوبة بدقة`}
      </div>

      <div className="card">
        <div className="card-head">
          <h3><span className="dot"></span>جدول المعطيات — مديرية {province}</h3>
          <select className="select-filter" value={year} onChange={e => setYear(e.target.value)}>
            {SCHOOL_YEARS.map(y => <option key={y} value={y}>السنة الدراسية {y}</option>)}
          </select>
        </div>
        <div className="tbl-scroll">
          <table className="data">
            <thead>
              <tr>
                <th>السلك</th>
                {METRICS.map(m => <th key={m.key}>{m.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {CYCLES.map(cycle => (
                <tr key={cycle}>
                  <td className="rowlabel">{cycle}</td>
                  {METRICS.map(m => (
                    <td key={m.key}>
                      <input
                        type="number" min="0"
                        value={data[cycle][m.key]}
                        onChange={e => updateCell(cycle, m.key, e.target.value)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="total-row">
                <td className="rowlabel">المجموع</td>
                {METRICS.map(m => <td key={m.key} className="num">{totalRow[m.key]}</td>)}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-head"><h3><span className="dot"></span>مؤشرات لمديرية {province}</h3></div>
        <div className="kpi-grid">
          {PCT_DEFS.map(pd => {
            const v = pct(totalRow[pd.num], totalRow[pd.den]);
            return (
              <div className="kpi" key={pd.key}>
                <div className="val">{fmtPct(v)}</div>
                <div className="lbl">{pd.label}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <div className="card-head"><h3><span className="dot"></span>تحميل نسخة بصيغة Excel</h3></div>
        
        <div className="btn-row">
          <button className="btn btn-gold" onClick={() => exportExcel(province, year, data, totalRow)}>تحميل نسخة Excel</button>
          <button className="btn btn-ghost" onClick={onLogout}>تسجيل الخروج</button>
        </div>
      </div>
    </div>
  );
}

function exportExcel(province, year, data, totalRow) {
  const wb = XLSX.utils.book_new();
  const rows = [["السلك", ...METRICS.map(m => m.label)]];
  CYCLES.forEach(c => rows.push([c, ...METRICS.map(m => data[c][m.key])]));
  rows.push(["المجموع", ...METRICS.map(m => totalRow[m.key])]);
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 42 }, ...METRICS.map(() => ({ wch: 16 }))];
  XLSX.utils.book_append_sheet(wb, ws, province.slice(0, 31));
  XLSX.writeFile(wb, `${province}_${year.replace('/', '-')}.xlsx`);
}