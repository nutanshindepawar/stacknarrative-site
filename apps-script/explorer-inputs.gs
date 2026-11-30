/**
 * State of Hotel Tech Brands: explorer-user-inputs (Google Apps Script web app).
 *
 * Records everything visitors do on the explorer and competition analysis pages, one row per action,
 * in the "User inputs" tab: categories chosen, competitors searched (and whether we had them),
 * research requests (with email if the visitor gave one), tabs opened, buttons clicked.
 * Research requests also send an email to NOTIFY_EMAIL so new companies can be added quickly.
 *
 * Setup (5 minutes):
 *   1. Create a Google Sheet named "explorer-user-inputs" with the account that owns nutan@stacknarrative.com.
 *   2. Extensions > Apps Script. Delete the sample code, paste this file, save.
 *   3. Choose setup in the function dropdown, click Run, allow access. The "User inputs" tab appears.
 *   4. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Deploy.
 *   5. Copy the Web app URL (ends in /exec) and send it to be added to the site (HTB_LOG_ENDPOINT in lib/site.ts).
 *
 * After editing: Deploy > Manage deployments > Edit > Version: New version > Deploy. The URL stays the same.
 */

const NOTIFY_EMAIL = "nutan@stacknarrative.com";
const SHEET_NAME = "User inputs";
const HEADERS = ["Received", "When (visitor's clock)", "Visitor", "Page", "Action", "What they chose or typed", "Context / result", "Email", "Time zone", "Came from", "Device"];
const ACTIONS = {
  page_view: "Opened page",
  category_selected: "Chose a category",
  tab_opened: "Opened a section",
  competition_click: "Clicked Competition analysis",
  competitor_search: "Searched a competitor",
  research_request: "Asked us to research a company",
  research_declined: "Declined research offer",
  table_search: "Searched the table",
  company_click: "Opened a company website",
  cta_click: "Clicked Talk to us",
};

function doPost(e) {
  let data;
  try {
    data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  } catch (err) {
    return out_({ ok: false });
  }
  const events = (Array.isArray(data.events) ? data.events : []).slice(0, 50);
  if (!events.length) return out_({ ok: true, saved: 0 });

  const now = new Date();
  const rows = events.map(function (ev) {
    const action = clean_(ev.action, 60);
    return [now, clean_(ev.at, 40), clean_(ev.visitor, 40), clean_(ev.page, 300), ACTIONS[action] || action,
      clean_(ev.value, 300), clean_(ev.context, 200), clean_(ev.email, 200), clean_(ev.tz, 60), clean_(ev.ref, 300), clean_(ev.device, 20)];
  });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_();
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, HEADERS.length).setValues(rows);
  } finally {
    lock.releaseLock();
  }

  const asks = events.filter(function (ev) { return ev.action === "research_request"; });
  if (asks.length) {
    try {
      const list = asks.map(function (ev) { return "- " + clean_(ev.value, 300) + (ev.email ? "  (email: " + clean_(ev.email, 200) + ")" : "") + "  [category: " + clean_(ev.context, 200) + "]"; }).join("\n");
      MailApp.sendEmail(NOTIFY_EMAIL, "Explorer: research request (" + asks.length + ")", "Visitors asked us to research these companies:\n\n" + list + "\n\nAll inputs: " + SpreadsheetApp.getActiveSpreadsheet().getUrl());
    } catch (err) { /* the rows are saved; email is a bonus */ }
  }
  return out_({ ok: true, saved: rows.length });
}

function doGet() {
  return out_({ ok: true, service: "explorer-user-inputs" });
}

function setup() {
  const sh = sheet_();
  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight("bold").setBackground("#F2EBE5");
  sh.setFrozenRows(1);
  sh.setColumnWidths(1, HEADERS.length, 160);
  sh.setColumnWidth(6, 260);
}

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight("bold");
    sh.setFrozenRows(1);
  }
  return sh;
}

function clean_(v, max) {
  // Strip characters that would make a cell run as a formula when the sheet is opened.
  let s = String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
