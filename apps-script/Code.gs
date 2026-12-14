// Deploy as Web App: Execute as Me, Access: Anyone. Script Property SECRET must equal admin_secrets.apps_script_secret.
// Deployed automatically by .github/workflows/deploy-apps-script.yml when this file changes on main (same /exec URL).
// Then run ONCE from the editor: fixAllSheets  (sorts old rows by date + marks missed days)
//                          and:  installDailyTrigger  (marks yesterday as missed every morning if nobody entered it)
var VERSION = '2026-12-14 github-deploy';
var TZ = 'Asia/Colombo';
var OLD_SALES_HDR = ['Date','B/F Amount','POS Sales','Card Sale','PickMe/Uber Sale','Net Cash Sale Today','Total Expenses','Excess / Short','Daily Net Cash','C/F Amount'];
var SALES_HDR = OLD_SALES_HDR.concat(['Status']);
var C = { bf: 2, total: 7, cashOut: 8, dnc: 9, cf: 10, status: 11 };   // Sales tab column numbers
var MISSED = 'NOT ENTERED';
var RED = '#c0392b', RED_BG = '#fde8e6', GREEN = '#0d7a55', LATE = '#b36b00';
var TABS = ['Sales', 'Expenses', 'Total Expenses', 'POS Breakdown'];

function doPost(e) {
  var lock = null;
  try {
    var p = JSON.parse(e.postData.contents);
    if (p.secret !== PropertiesService.getScriptProperties().getProperty('SECRET')) return out({ok:false,error:'bad secret'});
    if (!allowed(p.sheet_id)) return out({ok:false,error:'This sheet is not in the SHEET_IDS script property. Add it in Apps Script > Project Settings > Script properties.'});
    lock = LockService.getScriptLock(); lock.waitLock(20000);
    var ss = SpreadsheetApp.openById(p.sheet_id);
    var rows = (p.rows || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    rows.forEach(function (r) { writeDay(ss, r); });
    var maxD = rows.length ? rows[rows.length - 1].date : null;
    fillGaps(ss, maxD);
    return out({ok:true});
  } catch (err) { return out({ok:false,error:String(err)}); }
  finally { if (lock) { try { lock.releaseLock(); } catch (x) {} } }
}

// One real (entered) day -> every tab. If the date already has a row (real or a red "missed" placeholder) it is overwritten in place;
// a new date is inserted in date order, so back-dated entries never end up at the bottom.
function writeDay(ss, r) {
  var at = upsert(ss, 'Expenses', ['Date'], r.date, function (hdr) {
    return hdr.map(function (h, i) { return i == 0 ? r.date : (r.exp[h] != null ? r.exp[h] : ''); });
  }, Object.keys(r.exp || {}));
  clearMiss(ss.getSheetByName('Expenses'), at);
  at = upsert(ss, 'Total Expenses', ['Date', 'Total Expenses'], r.date, function () { return [r.date, r.total]; });
  clearMiss(ss.getSheetByName('Total Expenses'), at);
  var pos = r.pos || {}, pk = Object.keys(pos);
  if (pk.length || ss.getSheetByName('POS Breakdown')) {
    at = upsert(ss, 'POS Breakdown', ['Date'], r.date, function (hdr) {
      return hdr.map(function (h, i) { return i == 0 ? r.date : (pos[h] != null ? pos[h] : ''); });
    }, pk);
    clearMiss(ss.getSheetByName('POS Breakdown'), at);
  }
  var st = status(r);
  at = upsert(ss, 'Sales', SALES_HDR, r.date, function () {
    return [r.date, r.bf, r.cash, r.card, r.pickme, r.netCash, r.total, r.cashOut == null ? '' : r.cashOut, r.dnc, r.cf, st.text];
  }, null, true);
  var sh = ss.getSheetByName('Sales');
  clearMiss(sh, at);
  var v = Number(r.cashOut);
  sh.getRange(at, C.cashOut).setFontColor(r.cashOut == null || v === 0 ? null : (v > 0 ? GREEN : RED)); // green = excess, red = short
  sh.getRange(at, C.status).setFontColor(st.color);
}

// "Entered" or "Entered late (+N days)" using the time the manager actually saved it.
function status(r) {
  if (!r.saved) return {text:'Entered', color:GREEN};
  var savedDay = Utilities.formatDate(new Date(r.saved), TZ, 'yyyy-MM-dd');
  var late = Math.round((Date.parse(savedDay) - Date.parse(r.date)) / 864e5);
  if (late > 0) return {text:'Entered late (+' + late + (late == 1 ? ' day' : ' days') + ', on ' + savedDay + ')', color:LATE};
  return {text:'Entered', color:GREEN};
}

// Every date between the first day in the Sales tab and upTo (never later than today) must have a row in every tab.
// Missing dates get zeros + red "NOT ENTERED". Then missed rows' B/F and C/F are re-chained from the day before.
function fillGaps(ss, upTo) {
  var sales = ss.getSheetByName('Sales');
  if (!sales || sales.getLastRow() < 2) return;
  var tz = ss.getSpreadsheetTimeZone();
  var dates = sales.getRange(2, 1, sales.getLastRow() - 1, 1).getValues().map(function (x) { return norm(x[0], tz); })
    .filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); });
  if (!dates.length) return;
  var have = {}; dates.forEach(function (d) { have[d] = 1; });
  dates.sort();
  var todayStr = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  var end = dates[dates.length - 1];
  if (upTo && upTo > end) end = upTo;
  if (end > todayStr) end = todayStr;
  var missing = [];
  for (var d = dates[0]; d <= end; d = addDay(d)) if (!have[d]) missing.push(d);
  missing.forEach(function (d) {
    TABS.forEach(function (name) {
      if (name !== 'Sales' && !ss.getSheetByName(name)) return;
      var hdrDefault = name === 'Sales' ? SALES_HDR : name === 'Total Expenses' ? ['Date', 'Total Expenses'] : ['Date'];
      var at = upsert(ss, name, hdrDefault, d, function (hdr) {
        if (name === 'Sales') return [d, 0, 0, 0, 0, 0, 0, '', 0, 0, MISSED];
        return hdr.map(function (h, i) { return i == 0 ? d : 0; });
      }, null, name === 'Sales');
      paintMiss(ss.getSheetByName(name), at);
    });
  });
  rechain(sales, tz);
}

// A missed day had no sales and no expenses, so its B/F = C/F = the previous day's C/F.
// Runs after every sync, so when an earlier day is entered late the placeholders after it update too.
function rechain(sh, tz) {
  var n = sh.getLastRow() - 1;
  if (n < 1) return;
  var v = sh.getRange(2, 1, n, SALES_HDR.length).getValues(), prevCF = null;
  for (var i = 0; i < n; i++) {
    if (v[i][C.status - 1] === MISSED) {
      var bf = prevCF == null ? 0 : prevCF;
      if (Number(v[i][C.bf - 1]) !== bf || Number(v[i][C.cf - 1]) !== bf) {
        sh.getRange(i + 2, C.bf).setValue(bf);
        sh.getRange(i + 2, C.cf).setValue(bf);
      }
      prevCF = bf;
    } else {
      prevCF = Number(v[i][C.cf - 1]) || 0;
    }
  }
}

function paintMiss(sh, at) {
  var r = sh.getRange(at, 1, 1, sh.getLastColumn());
  r.setFontColor(RED).setBackground(RED_BG);
  sh.getRange(at, 1).setFontWeight('bold');
}
function clearMiss(sh, at) {
  var r = sh.getRange(at, 1, 1, sh.getLastColumn());
  r.setFontColor(null).setBackground(null);
  sh.getRange(at, 1).setFontWeight(null);
}

// Opening the web address in a browser shows this, so you can confirm the script is deployed and public.
function doGet(e) {
  var q = (e && e.parameter) || {};
  if (q.sheet && q.secret && q.secret === PropertiesService.getScriptProperties().getProperty('SECRET')) return out(checkOne(q.sheet));
  return out({ok:true, service:'Daily Cashbook sync', version:VERSION});
}
// Tells you whether a sheet ID is a real Google Sheet this script can open (Excel files and missing access fail here).
function checkOne(id) {
  try { var ss = SpreadsheetApp.openById(id); return {ok:true, name:ss.getName(), tabs:ss.getSheets().map(function (t) { return t.getName(); })}; }
  catch (err) { return {ok:false, error:String(err)}; }
}
// Branch sheet IDs are NOT in this file (the GitHub repo is public). They live in Project Settings > Script properties:
//   SHEET_IDS = {"Cafe 1886":"10rw...","Cake Republic":"1Dp7..."}   (JSON, one entry per branch)
// The script ONLY writes to sheets listed there. New branch? Add its sheet to that property (no redeploy needed).
function sheetIds() {
  var raw = PropertiesService.getScriptProperties().getProperty('SHEET_IDS');
  if (!raw) throw new Error('Script property SHEET_IDS is not set (Project Settings > Script properties).');
  return JSON.parse(raw);
}
function allowed(id) { var m = sheetIds(); return Object.keys(m).some(function (k) { return m[k] === id; }); }

// RUN THIS ONCE from the Apps Script editor (select checkSheets, click Run, then open Execution log).
function checkSheets() {
  var good = 0;
  var ids = sheetIds();
  Object.keys(ids).forEach(function (n) {
    var r = checkOne(ids[n]);
    Logger.log((r.ok ? 'OK    ' : 'FAIL  ') + n + (r.ok ? '  (tabs: ' + r.tabs.join(', ') + ')' : '  ->  ' + r.error));
    if (r.ok) good++;
  });
  Logger.log(good + ' of ' + Object.keys(ids).length + ' sheets can be opened by this script.');
}

// RUN ONCE after deploying: puts existing rows of every tab in date order (fixes back-dated rows that were appended at the bottom),
// adds the Status column, and marks every missed day up to yesterday in red.
function fixAllSheets() {
  var y = yesterday(), ids = sheetIds();
  Object.keys(ids).forEach(function (n) {
    try {
      var ss = SpreadsheetApp.openById(ids[n]), tz = ss.getSpreadsheetTimeZone();
      TABS.forEach(function (name) { sortTab(ss.getSheetByName(name), tz); });
      migrateSales(ss.getSheetByName('Sales'));
      fillGaps(ss, y);
      Logger.log('OK    ' + n);
    } catch (err) { Logger.log('FAIL  ' + n + '  ->  ' + err); }
  });
}

// Every morning: any branch that did not enter yesterday gets a red NOT ENTERED row, even if nobody syncs.
function dailyGapCheck() {
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    var y = yesterday(), ids = sheetIds();
    Object.keys(ids).forEach(function (n) {
      try { fillGaps(SpreadsheetApp.openById(ids[n]), y); } catch (err) { Logger.log('FAIL  ' + n + '  ->  ' + err); }
    });
  } finally { lock.releaseLock(); }
}
// RUN ONCE: creates the 6 AM (Colombo) daily trigger for dailyGapCheck. Safe to run again (removes the old one first).
function installDailyTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'dailyGapCheck') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('dailyGapCheck').timeBased().everyDays(1).atHour(6).inTimezone(TZ).create();
  Logger.log('Daily trigger installed (about 6 AM Colombo time).');
}

function sortTab(sh, tz) {
  if (!sh || sh.getLastRow() < 3) return;
  var n = sh.getLastRow() - 1, col = sh.getRange(2, 1, n, 1);
  var txt = col.getValues().map(function (x) { return [norm(x[0], tz)]; }); // real Date cells -> 'yyyy-MM-dd' text so they sort with the rest
  col.setNumberFormat('@').setValues(txt);
  sh.getRange(2, 1, n, sh.getLastColumn()).sort({column: 1, ascending: true}); // formatting (red / green text) moves with its row
}
// Old 10-column Sales tab -> add the Status column instead of starting a new tab.
function migrateSales(sh) {
  if (!sh || sh.getLastRow() === 0) return;
  if (sh.getLastColumn() === OLD_SALES_HDR.length && sh.getRange(1, 1, 1, OLD_SALES_HDR.length).getValues()[0].join('|') === OLD_SALES_HDR.join('|')) {
    sh.getRange(1, C.status).setValue('Status');
    if (sh.getLastRow() > 1) sh.getRange(2, C.status, sh.getLastRow() - 1, 1).setValue('Entered').setFontColor(GREEN);
  }
}

function upsert(ss, name, defaultHdr, date, build, newCats, exact) {
  var sh = ss.getSheetByName(name);
  if (exact && sh) migrateSales(sh);
  if (exact && sh && sh.getLastRow() > 0) { // unknown layout? keep it safe under a new name and start a fresh tab
    var h = sh.getRange(1, 1, 1, defaultHdr.length).getValues()[0];
    if (h.join('|') !== defaultHdr.join('|') || sh.getLastColumn() !== defaultHdr.length) {
      sh.setName(name + ' (old ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HHmm') + ')'); sh = null;
    }
  }
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) sh.appendRow(defaultHdr);
  var hdr = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  (newCats || []).forEach(function (c) { if (hdr.indexOf(c) < 0) { sh.getRange(1, hdr.length + 1).setValue(c); hdr.push(c); } });
  var row = build(hdr), last = sh.getLastRow(), at = last + 1, before = 0;
  if (last > 1) {
    var d = sh.getRange(2, 1, last - 1, 1).getValues(), tz = ss.getSpreadsheetTimeZone();
    for (var i = 0; i < d.length; i++) {
      var x = norm(d[i][0], tz);
      if (x === date) { at = i + 2; before = 0; break; }        // same date: overwrite (works for text dates AND real Date cells)
      if (!before && x > date) before = i + 2;                // first later date: the new row goes just above it
    }
    if (before) { sh.insertRowBefore(before); at = before; sh.getRange(at, 1, 1, sh.getLastColumn()).clearFormat(); }
  }
  sh.getRange(at, 1).setNumberFormat('@');
  sh.getRange(at, 1, 1, row.length).setValues([row]);
  return at;
}
function yesterday() { return Utilities.formatDate(new Date(Date.now() - 864e5), TZ, 'yyyy-MM-dd'); }
function addDay(s) { var d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); }
function norm(v, tz) { return Object.prototype.toString.call(v) === '[object Date]' ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : String(v).trim(); }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
