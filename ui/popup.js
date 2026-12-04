// ── ui/popup.js — Safe Surfing Sentinel toolbar popup controller ─────────────
// Zero configuration (SSS 1.0.0): the only thing this popup lets the user change is the
// protection switch for the site in the active tab (SSS 2.0.0: on = protected, off = on the whitelist —
// as Download Sentinel's switches: knob right and green when on). Everything else — the icon, the status
// title/detail, the "This page" box, the firewall count — is a status report built from the
// service worker's view model (core/view-models.js popupModel). Holds no business logic:
// every change round-trips through the service worker, which returns the fresh view model.
// All text goes into the DOM via textContent (host names and reasons are untrusted).
// ─────────────────────────────────────────────────────────────────────────────

import * as M from "../data/message-types.js";
import { ICON_DIR, ICON_POPUP_LOGO_SIZE, SITE_STATUS, SITE_STATUS_TEXT,
         ICON_STATE, SEVERITY, TAMPER_RATING, POPUP_MATCHED_RULES_MAX } from "../data/constants.js";
import { showError, releaseStatus } from "./status-line.js";
import { WHITELIST_TAB } from "../data/protections.js";
import { ALLOW_SOURCE } from "../data/allow-categories.js";
import { reloadIfWorkerStale } from "./stale-worker.js";   // owner 2026-12-04: never run with an old service worker

// ── Popup-only presentation constants (every switch/magic number here, once) ─
const RISK_TEXT = Object.freeze({ [SEVERITY.SUSPECT]: "Suspicious site", [SEVERITY.PHISHING]: "Dangerous site" });
const RISK_CLASS = Object.freeze({ [SEVERITY.SUSPECT]: "suspect", [SEVERITY.PHISHING]: "danger" });
const LIST_JOIN = ", ";
const BLOCK_COUNT_UNKNOWN = "";    // the count could not be asked (no activeTab grant, quota): nothing shown
// SSS 2.0.0 — the banner's colour class per icon state (ui/popup.css .banner.state-*); ON keeps the base (mint).
const BANNER_CLASS = Object.freeze({ [ICON_STATE.ON]: "banner", [ICON_STATE.FOUND]: "banner state-found",
                                     [ICON_STATE.OFF]: "banner state-off" });
function tamperCountText(t) { return `${t.ratingLabel} tamper ${t.findings === 1 ? "sign" : "signs"}: ${t.findings}`; }

// ── Popup state (guarded: initialised empty, replaced wholesale per response) ─
let tab = null;       // { id, url } of the active tab
let model = null;     // last view model from the service worker
let busy = false;     // guard: ignore actions while a request is in flight

function $(id) { return document.getElementById(id); }

function send(type, extra = {}) {
  return chrome.runtime.sendMessage({ type, tabId: tab && tab.id, url: tab && tab.url, ...extra })
    .then((res) => { if (!res || !res.ok) throw new Error(res && res.error || "no response"); return res.data; });
}

async function act(type, extra, { reloadTab = false } = {}) {
  if (busy) return;
  busy = true;
  try {
    model = await send(type, extra);
    render();
    if (reloadTab && tab && model.scorable) chrome.tabs.reload(tab.id).catch(() => { /* tab closed meanwhile */ });
  } catch (e) {
    showError($("popupStatus"), e);
  } finally {
    busy = false;                                              // release on every path
  }
}

// The status text for a site (SSS 2.0.0: only whether protection is on): enabled, disabled, or "not a site".
function statusTextFor(m) {
  if (!m.scorable) return SITE_STATUS_TEXT[SITE_STATUS.NOT_A_SITE];
  return SITE_STATUS_TEXT[m.status.status] || SITE_STATUS_TEXT[SITE_STATUS.STANDARD];
}

// The toolbar-icon state this site's status maps to — mirrors core/badge.js iconStateOf() so the popup's
// own icon always agrees with the one Chrome is showing in the toolbar.
function iconStateFor(m) {
  if (!m.scorable || m.status.status === SITE_STATUS.OFF) return ICON_STATE.OFF;
  const page = m.page;
  if ((page.risk && page.risk.severity !== SEVERITY.NONE) || page.tamper) return ICON_STATE.FOUND;
  return ICON_STATE.ON;
}

// ── Render ───────────────────────────────────────────────────────────────────
function render() {
  const m = model;
  if (!m) return;

  const iconState = iconStateFor(m);
  $("statusIcon").src = `../${ICON_DIR}/${iconState}_${ICON_POPUP_LOGO_SIZE}.png`;
  $("banner").className = BANNER_CLASS[iconState];
  $("siteHost").textContent = m.host || "—";

  $("statusTitle").textContent = statusTextFor(m);
  $("statusTitle").className = m.scorable && m.whitelisted ? "status-label inactive" : "status-label";
  renderActiveList(m.active || [], m.host);

  const toggle = $("protectToggle");
  toggle.checked = m.scorable && !m.whitelisted;              // on = protected (not on the whitelist)
  toggle.disabled = !m.scorable;

  renderPageBox(m.page);
  $("tamperDetailsBtn").hidden = !(m.page && m.page.tamper);
}

// SSS 2.0.0 — the information line (shown when something is active) opens a panel with one tab per protection group
// (as on 3P Matrix's Protections page) plus the whitelist. In a protection tab: a heading per level group (when the tab
// has more than one) and one bullet per protection — its short name, its explanation on hover (information: all shown
// alike). Built with textContent only. The selected tab stays selected while the model is re-rendered.
const PANEL_OPEN_CLASS = "panel-open";                      // ui/popup.css body.panel-open (the wider popup)
let activeTab = 0;                                          // index of the selected tab (guarded against a shorter list)
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
function tabButton(i, label, title, count) {
  const b = el("button", "tab-btn", label);
  b.type = "button";
  b.id = `activeTab${i}`;
  b.setAttribute("role", "tab");
  b.setAttribute("aria-controls", `activePanel${i}`);
  b.title = title;
  b.append(el("span", "tab-count", String(count)));
  b.addEventListener("click", () => selectTab(i));
  return b;
}
function tabPanel(i) {
  const panel = el("div", "active-group");
  panel.id = `activePanel${i}`;
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", `activeTab${i}`);
  return panel;
}
function protectionPanel(i, g) {
  const panel = tabPanel(i);
  for (const lv of g.levels) {
    const box = el("div", "level-group");
    if (g.levels.length > 1) box.append(el("h3", "level-title", lv.title));
    const ul = el("ul");
    ul.append(...lv.items.map((it) => {
      const li = el("li", "", it.label);
      li.title = it.description;
      return li;
    }));
    box.append(ul);
    panel.append(box);
  }
  return panel;
}
// The whitelist tab: the sites (at most WHITELIST_TAB.maxShown, then "… and N more"), and a button to the Whitelist page.
function whitelistPanel(i, sites) {
  const panel = tabPanel(i);
  if (!sites.length) panel.append(el("p", "panel-note", "No sites on your whitelist."));
  const ul = el("ul", "site-list");
  ul.append(...sites.slice(0, WHITELIST_TAB.maxShown).map((entry) => {
    const li = el("li", "", entry.site);
    if (entry.source === ALLOW_SOURCE.WARNING) li.append(el("span", "site-tag", "from a warning"));
    else if (entry.sessionOnly) li.append(el("span", "site-tag", "this session"));
    return li;
  }));
  if (sites.length) panel.append(ul);
  if (sites.length > WHITELIST_TAB.maxShown) panel.append(el("p", "panel-note", `… and ${sites.length - WHITELIST_TAB.maxShown} more`));
  const edit = el("button", "link-btn", "Edit the whitelist…");
  edit.type = "button";
  edit.addEventListener("click", () => chrome.runtime.openOptionsPage());
  panel.append(edit);
  return panel;
}
let whitelistSites = [];                                    // last list from the service worker (asked when the panel opens)
function renderActiveList(groups, host) {
  $("activeToggle").hidden = groups.length === 0;
  if (!groups.length) closeActive();
  const tabCount = groups.length + 1;                       // + the whitelist tab
  if (activeTab >= tabCount) activeTab = 0;
  $("activeHost").textContent = host || "";
  const wl = groups.length;
  $("activeTabs").replaceChildren(...groups.map((g, i) => tabButton(i, g.tabLabel, g.title, g.count)),
                                  tabButton(wl, WHITELIST_TAB.tabLabel, WHITELIST_TAB.title, whitelistSites.length));
  $("activePanels").replaceChildren(...groups.map((g, i) => protectionPanel(i, g)), whitelistPanel(wl, whitelistSites));
  selectTab(activeTab);
}
function selectTab(i) {
  const tabs = $("activeTabs").children;
  if (!tabs.length) return;
  activeTab = (i + tabs.length) % tabs.length;                // wraps for the arrow keys
  for (let k = 0; k < tabs.length; k++) {
    const on = k === activeTab;
    tabs[k].setAttribute("aria-selected", String(on));
    tabs[k].tabIndex = on ? 0 : -1;
    $(`activePanel${k}`).hidden = !on;
  }
  $("activeHint").hidden = activeTab === tabs.length - 1;     // the hover hint is about protections, not the whitelist
}
async function openActive() {
  try { whitelistSites = (await send(M.MSG_GET_WHITELIST)).sites || []; } catch { whitelistSites = []; }
  renderActiveList(model.active || [], model.host);
  $("activePanel").hidden = false;
  document.querySelector(".content").hidden = true;
  document.body.classList.add(PANEL_OPEN_CLASS);              // wider popup: every protection name on one line
  const tab = $("activeTabs").children[activeTab];
  if (tab) tab.focus();
}
function closeActive() {
  if ($("activePanel").hidden) return;
  $("activePanel").hidden = true;
  document.querySelector(".content").hidden = false;
  document.body.classList.remove(PANEL_OPEN_CLASS);
  $("activeToggle").focus();
}
function onActiveKey(e) {
  if (e.key === "Escape") { e.preventDefault(); closeActive(); return; }
  if (!e.target.classList || !e.target.classList.contains("tab-btn")) return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    e.preventDefault();
    selectTab(activeTab + (e.key === "ArrowRight" ? 1 : -1));
    $("activeTabs").children[activeTab].focus();
  }
}

// 5.1.3 — "This page": each line only when it has something to say; the box hidden when none has.
function renderPageBox(page) {
  const risk = page && page.risk;
  const tamper = page && page.tamper;
  const continued = !!(page && page.continued);
  $("pageRisk").hidden = !risk;
  if (risk) {
    $("pageRisk").className = `page-line ${RISK_CLASS[risk.severity] || ""}`.trim();
    $("pageRiskText").textContent = RISK_TEXT[risk.severity] || "";
    $("pageRiskWhy").textContent = risk.reasons.join(LIST_JOIN);
  }
  $("pageTamper").hidden = !tamper;
  if (tamper) {
    $("pageTamper").className = `page-line page-line-row ${tamper.rating >= TAMPER_RATING.HIGH ? "danger" : "suspect"}`;
    $("pageTamperText").textContent = tamperCountText(tamper);
    $("pageTamperWorst").textContent = tamper.topLabel;
    $("pageTamperWorst").title = tamper.topLabel;
  }
  $("pageContinued").hidden = !continued;
  $("pageBox").hidden = !risk && !tamper && !continued;
}

// 5.1.3 — the firewall count, asked when the popup opens: the rules Chrome says matched in this tab (opening the
// popup grants activeTab for it), counted by the service worker (block rules only). No background counting at all.
async function renderBlockCount() {
  let text = BLOCK_COUNT_UNKNOWN;
  try {
    if (tab && model && model.scorable) {
      const info = await chrome.declarativeNetRequest.getMatchedRules({ tabId: tab.id });
      const ruleIds = (info && info.rulesMatchedInfo || []).slice(0, POPUP_MATCHED_RULES_MAX).map((x) => x.rule.ruleId);
      const n = await send(M.MSG_COUNT_FIREWALL_BLOCKS, { ruleIds });
      text = n === 0 ? "Firewall blocked nothing on this page" : `Firewall blocked ${n} ${n === 1 ? "request" : "requests"} on this page`;
    }
  } catch { /* not granted (the popup opened another way) or over Chrome's quota: no count shown */ }
  $("blockedText").textContent = text;
}

// ── Wiring ───────────────────────────────────────────────────────────────────
function wire() {
  $("activeToggle").addEventListener("click", openActive);       // SSS 2.0.0: the active-protections panel
  $("activeClose").addEventListener("click", closeActive);
  $("activePanel").addEventListener("keydown", onActiveKey);
  $("protectToggle").addEventListener("change", () => act(M.MSG_TOGGLE_WHITELIST, {}, { reloadTab: true }));   // toggles the whitelist entry
  $("tamperDetailsBtn").addEventListener("click", async () => {
    try { await send(M.MSG_SHOW_TAMPER_DETAILS); window.close(); }
    catch (e) { showError($("popupStatus"), e, "Tamper details"); }
  });
  $("whitelistBtn").addEventListener("click", () => chrome.runtime.openOptionsPage());
  window.addEventListener("pagehide", releaseStatus);           // release status timers with the page (matches warning.js/tamper-warning.js)
}

document.addEventListener("DOMContentLoaded", async () => {
  wire();
  try {
    const [t] = await chrome.tabs.query({ active: true, currentWindow: true });
    tab = t ? { id: t.id, url: t.url || "" } : null;
    model = await send(M.MSG_GET_POPUP_STATE);
    if (await reloadIfWorkerStale(model.workerVersion)) return;   // an old service worker: the extension restarts
    render();
    renderBlockCount();                                         // 5.1.3: after the first render, never in its way
  } catch (e) {
    showError($("popupStatus"), e, "Could not load");
  }
});
