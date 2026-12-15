/**
 * Xim · guardado en una hoja de Google
 *
 * Pega este código en Extensiones → Apps Script de una hoja de cálculo nueva,
 * cambia CLAVE por una contraseña larga inventada y publícalo como
 * aplicación web (Ejecutar como: yo · Quién tiene acceso: cualquier usuario).
 * Los pasos completos están en el README del repositorio.
 *
 * La hoja tendrá tres pestañas:
 *  - Días: una fila por día con un resumen legible (semáforo, ejercicios, notas…).
 *  - Series: una fila por serie hecha (fecha, ejercicio, kg, reps), útil para gráficas.
 *  - Ajustes: la configuración del plan.
 * La última columna de «Días» guarda los datos completos de la app: no la edites a mano.
 */
const CLAVE = 'cambia-esto-por-una-clave-larga';

const DIAS = ['Fecha', 'Semana', 'Semáforo', '% hecho', 'Gimnasio', 'Ejercicios hechos', 'Noche', 'Notas', 'Actualizado', 'Datos de la app (no tocar)'];
const SERIES = ['Fecha', 'Ejercicio', 'Serie', 'kg', 'Reps'];
const COLOR = { g: '#c9ecd6', y: '#fbe7a6', r: '#f6c2bd' };

function doPost(e) {
  let out;
  try {
    const req = JSON.parse(e.postData.contents);
    if (CLAVE === 'cambia-esto-por-una-clave-larga') throw new Error('Cambia la CLAVE del script antes de usarlo');
    if (req.key !== CLAVE) throw new Error('Clave incorrecta');
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      if (req.action === 'ping') out = { ok: true };
      else if (req.action === 'load') out = Object.assign({ ok: true }, load_());
      else if (req.action === 'save') { (req.items || []).forEach(save_); out = { ok: true }; }
      else throw new Error('Acción desconocida');
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return ContentService.createTextOutput('Xim: el script funciona. Vuelve a la app y pega esta dirección en Ajustes.');
}

function sheet_(name, head) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange('A:A').setNumberFormat('@');
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function key_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'yyyy-MM-dd');
  return String(v || '');
}

function load_() {
  const days = {};
  const sh = sheet_('Días', DIAS), n = sh.getLastRow();
  if (n > 1) {
    sh.getRange(2, 1, n - 1, DIAS.length).getValues().forEach(function (r) {
      const k = key_(r[0]), raw = r[DIAS.length - 1];
      if (k && raw) { try { days[k] = JSON.parse(raw); } catch (e) {} }
    });
  }
  const aj = sheet_('Ajustes', ['Datos de la app (no tocar)']);
  const v = aj.getLastRow() > 1 ? aj.getRange(2, 1).getValue() : '';
  return { days: days, settings: v ? JSON.parse(v) : null };
}

function save_(it) {
  if (it.id === 'settings') {
    sheet_('Ajustes', ['Datos de la app (no tocar)']).getRange(2, 1).setValue(JSON.stringify(it.settings));
    return;
  }
  const k = it.id, r = it.row || {};
  const sh = sheet_('Días', DIAS);
  const row = [k, r.semana, r.semaforo, r.pct, r.gimnasio, r.ejercicios, r.noche, r.notas, new Date(), JSON.stringify(it.day || {})]
    .map(function (v) { return v == null ? '' : v; });
  const n = sh.getLastRow();
  const keys = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues().map(function (x) { return key_(x[0]); }) : [];
  let i = keys.indexOf(k);
  if (i < 0) { i = keys.length; }
  const at = i + 2;
  sh.getRange(at, 1, 1, row.length).setValues([row]);
  sh.getRange(at, 3).setBackground(COLOR[r.luz] || null);
  if (i === keys.length && n > 1) sh.getRange(2, 1, n, DIAS.length).sort(1);

  // series: se reescriben las de ese día
  const ss = sheet_('Series', SERIES), m = ss.getLastRow();
  let rows = m > 1 ? ss.getRange(2, 1, m - 1, SERIES.length).getValues().filter(function (x) { return key_(x[0]) !== k; }) : [];
  rows = rows.map(function (x) { x[0] = key_(x[0]); return x; }).concat(it.sets || []);
  rows.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
  if (m > 1) ss.getRange(2, 1, m - 1, SERIES.length).clearContent();
  if (rows.length) ss.getRange(2, 1, rows.length, SERIES.length).setValues(rows);
}
