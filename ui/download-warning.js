// ── ui/download-warning.js — the download check's warning window (next version) ─────────────────
// Shows the file, where it comes from and what does not add up. OK closes it; "Always ignore on this site" also puts
// the site on the allow list (Scam). The service worker takes the warning id from this page's URL, never from a
// message. Texts go in via textContent. State: busy (one action at a time), released when an action fails.
// ─────────────────────────────────────────────────────────────────────────────

import * as M from "../data/message-types.js";
import { LOG_PREFIX } from "../data/constants.js";
import { showError, releaseStatus } from "./status-line.js";

// ── Settings (one place) ─────────────────────────────────────────────────────
const BUTTON_IDS = Object.freeze(["btnOk", "btnNever"]);
const TITLE = Object.freeze({ HARD: "This download hides what it really is", POINTS: "This download does not add up" });
const GONE_TEXT = "This warning is no longer available — you can close this window.";
const NO_NAME = "(file without a name)";

let busy = false;
function $(id) { return document.getElementById(id); }
function setButtons(disabled) { for (const id of BUTTON_IDS) $(id).disabled = disabled; }

async function ask(message) {
  const res = await chrome.runtime.sendMessage(message);
  if (!res || !res.ok) throw new Error((res && res.error) || "no response");
  return res.data;
}

function render(m) {
  $("dlTitle").textContent = m.hardFact ? TITLE.HARD : TITLE.POINTS;
  $("dlFile").textContent = m.filename || NO_NAME;
  $("dlHost").textContent = `From ${m.host}`;
  $("dlSigns").replaceChildren(...m.signs.map((text) => {
    const li = document.createElement("li");
    li.className = "tg-signal-name";
    li.textContent = text;
    return li;
  }));
}

async function act(action) {
  if (busy) return;
  busy = true;
  setButtons(true);
  try {
    await ask({ type: M.MSG_DOWNLOAD_WARNING_ACTION, action });
    window.close();                                            // the service worker closes it too; either is fine
  } catch (e) {
    showError($("dlStatus"), e, "That did not work");
    busy = false;
    setButtons(false);
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  $("btnOk").addEventListener("click", (e) => { if (e.isTrusted) act(M.DOWNLOAD_WARNING_ACTION.CLOSE); });
  $("btnNever").addEventListener("click", (e) => { if (e.isTrusted) act(M.DOWNLOAD_WARNING_ACTION.ALWAYS_IGNORE); });
  try {
    const model = await ask({ type: M.MSG_GET_DOWNLOAD_WARNING });
    if (!model) { $("dlTitle").textContent = GONE_TEXT; setButtons(true); return; }
    render(model);
    $("btnOk").focus({ preventScroll: true });
  } catch (e) {
    showError($("dlStatus"), e, "Could not load the warning");
    console.warn(LOG_PREFIX, "download warning:", e);
  }
});
window.addEventListener("pagehide", releaseStatus);
