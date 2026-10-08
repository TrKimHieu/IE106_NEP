export const money = (v: number) => `${Math.round(v).toLocaleString('vi-VN')} ₫`;
/** Minutes from midnight → "08:05" */
export const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
/** Duration → "45′", "1h", "1h30" */
export const dur = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` : `${m}′`);
export const km = (v: number) => `${v.toFixed(1).replace('.', ',')} km`;
export const pct = (v: number) => `${Math.round(v * 100)}%`;
