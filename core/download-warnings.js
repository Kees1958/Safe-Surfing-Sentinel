// ── core/download-warnings.js ─────────────────────────────────────────────────
// Next version — the warning windows of the download check (core/download-check.js decides). An extension page in its
// own small window (ui/download-warning.html): the website cannot remove, hide or click it.
//
// Public interface:
//   showDownloadWarning(w)  — Promise<bool>; w = { site, host, filename, hardFact, signs: [source] }
//   downloadWarningModel(id) — Promise: { site, host, filename, hardFact, signs: [text] } or null
//   closeDownloadWarning(id) — Promise: closes the window and releases the record
//   onDownloadWarningWindowRemoved(windowId) — the user closed it: release
//
// State owned: _open, id → record, in chrome.storage.session (core/session-map.js): a window left open keeps working
// when Chrome stops the idle service worker; gone when the browser closes.
// Guards: OPEN_MAX windows; the same file from the same host opens no second window; every way a warning ends releases
// its record; records whose window is gone are dropped before a new one opens.
// ─────────────────────────────────────────────────────────────────────────────

import { LOG_PREFIX, SESSION_KEY } from "../data/constants.js";
import { DOWNLOAD_WARNING, DOWNLOAD_SIGN_TEXT } from "../data/download-signs.js";
import { createSessionMap } from "./session-map.js";

const WINDOW_TYPE_POPUP = "popup";
const _open = createSessionMap(SESSION_KEY.DOWNLOAD_WARNINGS);

function newId() {
  let id = Date.now();
  while (_open.map.has(id)) id++;
  return id;
}

async function release(id) {
  if (_open.map.delete(id)) await _open.save();
}

// A window can be gone without us hearing it (browser restored, worker asleep).
async function dropOrphans() {
  for (const [id, w] of [..._open.map]) {
    if (w.windowId === null) continue;                         // still opening
    const alive = await chrome.windows.get(w.windowId).then(() => true, () => false);
    if (!alive) _open.map.delete(id);
  }
}

export async function showDownloadWarning({ site, host, filename, hardFact, signs }) {
  await _open.ready();
  await dropOrphans();
  if (_open.map.size >= DOWNLOAD_WARNING.OPEN_MAX) return false;
  if ([..._open.map.values()].some((w) => w.host === host && w.filename === filename)) return false;
  const id = newId();
  const record = { site, host, filename, hardFact: !!hardFact, signs: [...signs], windowId: null };
  _open.map.set(id, record);
  await _open.save();                                          // before the window: its page asks for the record at once
  try {
    const url = `${chrome.runtime.getURL(DOWNLOAD_WARNING.PAGE)}?${DOWNLOAD_WARNING.ID_PARAM}=${id}`;
    const win = await chrome.windows.create({ url, type: WINDOW_TYPE_POPUP, ...DOWNLOAD_WARNING.WINDOW, focused: true });
    if (!win || win.id === undefined) throw new Error("no window");
    record.windowId = win.id;
    await _open.save();
    return true;
  } catch (e) {
    console.error(LOG_PREFIX, "download warning window failed:", e);
    await release(id);
    return false;
  }
}

export async function downloadWarningModel(id) {
  await _open.ready();
  const w = _open.map.get(id);
  if (!w) return null;
  return { site: w.site, host: w.host, filename: w.filename, hardFact: w.hardFact,
           signs: w.signs.map((s) => DOWNLOAD_SIGN_TEXT[s]).filter(Boolean) };
}

export async function closeDownloadWarning(id) {
  await _open.ready();
  const w = _open.map.get(id);
  await release(id);
  if (w && w.windowId !== null) await chrome.windows.remove(w.windowId).catch(() => { /* already closed */ });
}

export async function onDownloadWarningWindowRemoved(windowId) {
  await _open.ready();
  for (const [id, w] of [..._open.map]) if (w.windowId === windowId) await release(id);
}
