/**
 * Oxaide Singapore ACRA UEN & IRAS GST Lookup for Google Sheets.
 *
 * Setup (60 seconds):
 * 1. Open Google Sheets -> Extensions -> Apps Script.
 * 2. Paste this file into Code.gs and save.
 * 3. Reload your sheet -> click menu "Oxaide SG" -> "Set API Key".
 * 4. Mint a free key (50 calls/mo, no card) at https://oxaide.com/developers
 *
 * Formulas:
 *   =OXAIDE_NAME("196800306E")    -> "DBS BANK LTD."
 *   =OXAIDE_STATUS("196800306E")  -> "Live Company"
 *   =OXAIDE_GST("196800306E")     -> "REGISTERED" | "NOT_FOUND" | "UNCHECKED"
 *   =OXAIDE_UEN("196800306E")     -> spills [Name, Status, Entity Type, Reg Date, GST] across 5 columns
 */

const OXAIDE_API_BASE = 'https://oxaide.com/api/v1/sg';
const OXAIDE_KEY_PROP = 'OXAIDE_API_KEY';

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Oxaide SG')
    .addItem('Set API Key', 'oxaidePromptApiKey')
    .addItem('Clear Cache', 'oxaideClearCache')
    .addToUi();
}

function oxaidePromptApiKey() {
  const ui = SpreadsheetApp.getUi();
  const res = ui.prompt(
    'Oxaide API Key',
    'Paste your Bearer key from https://oxaide.com/developers (free 50 calls/mo):',
    ui.ButtonSet.OK_CANCEL
  );
  if (res.getSelectedButton() === ui.Button.OK) {
    const key = res.getResponseText().trim();
    PropertiesService.getUserProperties().setProperty(OXAIDE_KEY_PROP, key);
    ui.alert('Saved. You can now use =OXAIDE_UEN(A2), =OXAIDE_NAME(A2), =OXAIDE_STATUS(A2), and =OXAIDE_GST(A2).');
  }
}

function oxaideClearCache() {
  SpreadsheetApp.getUi().alert('Sheet formula cache refreshes automatically every 6 hours.');
}

function fetchEntity_(rawUen) {
  const uen = String(rawUen || '').trim().toUpperCase();
  if (!uen) return null;

  const cache = CacheService.getUserCache();
  const cacheKey = 'oxaide_uen_' + uen;
  const cached = cache.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }

  const key = (PropertiesService.getUserProperties().getProperty(OXAIDE_KEY_PROP) || '').trim();
  if (!key) {
    throw new Error('Set your Oxaide API key first: menu Oxaide SG -> Set API Key (get a free key at oxaide.com/developers)');
  }

  const resp = UrlFetchApp.fetch(OXAIDE_API_BASE + '/entity/' + encodeURIComponent(uen), {
    method: 'get',
    muteHttpExceptions: true,
    headers: {
      Authorization: 'Bearer ' + key,
      Accept: 'application/json',
    },
  });

  const code = resp.getResponseCode();
  const body = JSON.parse(resp.getContentText() || '{}');
  if (code === 404) {
    const notFound = { found: false, name: 'NOT FOUND', status: 'NOT FOUND', entity_type: '', registration_date: '', gst_registered: null };
    cache.put(cacheKey, JSON.stringify(notFound), 21600);
    return notFound;
  }
  if (code !== 200 || !body.ok || !body.data) {
    throw new Error(body.error || ('Oxaide API HTTP ' + code));
  }

  const shaped = {
    found: true,
    name: body.data.name || '',
    status: body.data.status || '',
    entity_type: body.data.entity_type || '',
    registration_date: body.data.registration_date || '',
    gst_registered: body.data.gst_registered,
  };
  cache.put(cacheKey, JSON.stringify(shaped), 21600);
  return shaped;
}

function formatGst_(val) {
  if (val === true) return 'REGISTERED';
  if (val === false) return 'NOT_FOUND';
  return 'UNCHECKED';
}

/**
 * Returns [Registered Name, ACRA Status, Entity Type, Registration Date, GST Status] across 5 columns.
 * @param {string} uen Singapore UEN (e.g. "196800306E").
 * @return {Array<Array<string>>} Row of 5 fields.
 * @customfunction
 */
function OXAIDE_UEN(uen) {
  const rec = fetchEntity_(uen);
  if (!rec) return [['', '', '', '', '']];
  return [[rec.name, rec.status, rec.entity_type, rec.registration_date, formatGst_(rec.gst_registered)]];
}

/**
 * Returns the ACRA registered company name for a Singapore UEN.
 * @param {string} uen Singapore UEN.
 * @return {string} Registered name.
 * @customfunction
 */
function OXAIDE_NAME(uen) {
  const rec = fetchEntity_(uen);
  return rec ? rec.name : '';
}

/**
 * Returns the ACRA status (e.g. Live Company, Struck Off) for a Singapore UEN.
 * @param {string} uen Singapore UEN.
 * @return {string} ACRA status.
 * @customfunction
 */
function OXAIDE_STATUS(uen) {
  const rec = fetchEntity_(uen);
  return rec ? rec.status : '';
}

/**
 * Returns the cached IRAS GST registration status (REGISTERED, NOT_FOUND, or UNCHECKED).
 * @param {string} uen Singapore UEN.
 * @return {string} GST status.
 * @customfunction
 */
function OXAIDE_GST(uen) {
  const rec = fetchEntity_(uen);
  return rec ? formatGst_(rec.gst_registered) : '';
}
