export const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
export const WEEKDAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

const pad = (n: number) => String(n).padStart(2, '0');

/** Fecha local del dispositivo como AAAA-MM-DD. */
export const localDateKey = (d = new Date()) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Todo el cálculo de cuadrícula usa UTC para no depender de la zona del servidor. */
const utcKey = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);

export function isDateKey(value: string) {
  if (!/^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  return m >= 1 && m <= 12 && utcKey(y, m - 1, d) === value;
}

export const isMonthKey = (value: string) => isDateKey(`${value}-01`);

export function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split('-').map(Number);
  return utcKey(y, m - 1 + delta, 1).slice(0, 7);
}

/** Días visibles del mes, completando semanas de domingo a sábado. */
export function monthGrid(month: string) {
  const [y, m] = month.split('-').map(Number);
  const lead = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const total = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = Math.ceil((lead + total) / 7) * 7;
  return Array.from({ length: cells }, (_, i) => utcKey(y, m - 1, i - lead + 1));
}

export function monthTitle(month: string) {
  const [y, m] = month.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

export function longDate(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday} ${d} de ${MONTHS[m - 1].toLowerCase()} de ${y}`;
}
