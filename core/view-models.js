// ── core/view-models.js ───────────────────────────────────────────────────────
// What each page receives from the service worker: one function per page, state in, plain data
// out (JSON-serializable, C31). Pages hold no business logic — they render these models.
//
// SSS 1.0.0: zero configuration. The popup is the ONLY page with a model now (an on/off switch
// for the current site + a one-sentence status, uBD-style) — the level slider, the Protections
// tab counts, the DNS/allow-list/download-settings options page and Show Matrix are all gone
// (data/message-types.js, ARCHITECTURE.md). The whitelist page (ui/whitelist.*) talks to
// core/site-locks.js directly (sites: string[]) and needs no model of its own.
//
// Public interface:
//   popupModel(state, tabId, url)   — Promise (4.5.4: awaits the badge restore) — popup: whether this
//                                     site is whitelisted, its automatic status, and the "This page"
//                                     box (site risk, tamper rating, Continue once — 5.1.3, unchanged)
//                                     SSS 2.0.0: + `active` — the protections that run on this site, in three groups
//                                     (data/protections.js ACTIVE_LIST_GROUPS) → level groups → { label, description }
//   firewallBlockCount(ruleIds)     — Promise<number> — 5.1.3: of the rules Chrome says matched in the tab (the popup's
//                                     getMatchedRules), how many are block rules (all of 3P Matrix's block rules are firewall)
// ─────────────────────────────────────────────────────────────────────────────

import { SEVERITY, TAMPER_RATING, POPUP_RISK_REASONS_MAX, POPUP_MATCHED_RULES_MAX } from "../data/constants.js";
import { TAMPER_RATING_LABEL, TAMPER_RULE_BY_ID } from "../data/tamper-rules.js";
import { scoreLocal } from "./site-scorer.js";
import { isAllowedOnce } from "./navigation-guard.js";
import { pageRisk, pageFindings, tamperView } from "./tamper-guard.js";
import { siteStatus } from "./policy.js";
import { SCAM_GROUPS, SCAM_LIST_ORDER, PROTECTION_TAB, PROTECTION_BY_KEY } from "../data/protections.js";   // next version
import { PROTECTIONS, ACTIVE_LIST_GROUPS, ACTIVE_LIST_SKIP, ACTIVE_LIST_LEVELS, ACTIVE_LIST_COUNT_TOKEN, ACTIVE_LIST_TAMPER_SIGNS, ACTIVE_LIST_LEVEL_RULES, ACTIVE_LIST_ORDER_FIRST, ACTIVE_LIST_ORDER_LAST, ACTIVE_LIST_WARN_LAST_TABS, ACTIVE_LIST_WARN_PREFIX, tabOf } from "../data/protections.js";
import { HIGH_RISK_HOSTNAMES } from "../data/network-data.js";        // = core/auto-levels.js AUTO_ADULT_DOMAINS
import { getCompiledRules } from "./apply-manager.js";
import { isWhitelisted } from "./site-locks.js";
import * as Badge from "./badge.js";
import { parseHttpUrl, registeredDomain } from "../util/domain.js";

// 5.1.3 — the popup's "This page" box: only what there is to know (each part null / false when there is nothing).
//   risk      — the site check's verdict for the tab's site (core/badge.js keeps it per tab) with its top reasons
//   tamper    — the page's tamper rating when Suspicious or worse, how many findings, and (owner, 2026-11-24) the name
//               of the most serious one (`topLabel`, data/tamper-rules.js label) so the line says WHAT was found
//   continued — "Continue once" was chosen for this site in this tab (core/navigation-guard.js)
// The most serious finding's name (most points; on equal points the one found first).
function topFindingLabel(tabId) {
  const top = pageFindings(tabId).reduce((best, f) => (!best || f.points > best.points ? f : best), null);
  return top ? TAMPER_RULE_BY_ID[top.rule].label : "";
}

async function pageBox(tabId, url, p) {
  const stored = Badge.getRisk(tabId);
  const severity = stored && p && stored.site === registeredDomain(p.host) ? stored.severity : SEVERITY.NONE;
  const local = severity !== SEVERITY.NONE ? scoreLocal(url) : null;
  const risk = severity === SEVERITY.NONE ? null
    : { severity, reasons: local ? local.signals.slice(0, POPUP_RISK_REASONS_MAX) : [] };
  const t = pageRisk(tabId);
  const tamper = t && t.armed && t.rating >= TAMPER_RATING.SUSPICIOUS     // owner 2026-11-24: watched pages only
    ? { rating: t.rating, ratingLabel: TAMPER_RATING_LABEL[t.rating], findings: t.findings, topLabel: topFindingLabel(tabId) } : null;
  const continued = !!p && Number.isInteger(tabId) && await isAllowedOnce(tabId, registeredDomain(p.host));
  return { risk, tamper, continued };
}

// 4.5.4: async — waits until the badge's per-tab state is restored (core/badge.js ready()), so a popup
// that wakes the service worker still shows the site's risk.
// SSS 1.0.0: no level, no groups, no counts — `whitelisted` is the popup's one switch, `status` is its
// one status line (data/constants.js SITE_STATUS_TEXT; core/policy.js siteStatus — whitelist, else the
// automatic reason: adult / abused-TLD / risky-domain / standard).
// SSS 2.0.0 — the popup's "what protections are active" panel (information — everything is shown, owner 2026-12-03):
// one tab per ACTIVE_LIST_GROUPS group; within a tab the protections (all but the settings in ACTIVE_LIST_SKIP) grouped
// by the level they start at (ACTIVE_LIST_LEVELS; a level group without protections is left out). Each protection: its
// short name (`label`) and explanation (`description`, shown on hover) — the same texts as 3P Matrix. `count` = the
// tab's protections. Empty for a whitelisted site or a non-web page (no panel there).
// Display order within a level: ACTIVE_LIST_ORDER_FIRST first (in its order), then the rest in PROTECTIONS order (stable).
// ACTIVE_LIST_ORDER_LAST after everything else (in its order).
function orderRank(x) {
  const first = ACTIVE_LIST_ORDER_FIRST.indexOf(x.key);
  if (first !== -1) return first;
  const last = ACTIVE_LIST_ORDER_LAST.indexOf(x.key);
  return last === -1 ? ACTIVE_LIST_ORDER_FIRST.length : ACTIVE_LIST_ORDER_FIRST.length + 1 + last;
}
// A row counts as a warning when its label starts with ACTIVE_LIST_WARN_PREFIX (warnings go last on some tabs).
function isWarnRow(x) { return x.label.startsWith(ACTIVE_LIST_WARN_PREFIX); }
function levelTitle(t) { return t.replace(ACTIVE_LIST_COUNT_TOKEN, String(HIGH_RISK_HOSTNAMES.length)); }
// The Tamper tab's sign list (ACTIVE_LIST_TAMPER_SIGNS): one more section after the protections, every sign of the table.
function tamperSigns() {
  const T = ACTIVE_LIST_TAMPER_SIGNS;
  const items = tamperView().rules.map((r) => ({
    label: r.label + (r.warnsAtOnce ? T.atOnce : ""),
    description: `${r.description} ${T.points.replace(T.pointsToken, String(r.points))}${r.context ? ` ${T.contextNote}` : ""}`
  }));
  return { title: T.title, items };
}
// Next version (owner 2026-12-08, as 3P Matrix): the Scam tab lists its rows under the three switches
// (SCAM_GROUPS, in SCAM_LIST_ORDER — blocks before warnings) instead of per level.
function scamGroupSections() {
  function rank(x) { const i = SCAM_LIST_ORDER.indexOf(x.key); return i < 0 ? SCAM_LIST_ORDER.length : i; }
  return SCAM_GROUPS.map((key) => ({
    title: PROTECTION_BY_KEY[key].label,
    items: PROTECTIONS.filter((x) => x.requires === key && !ACTIVE_LIST_SKIP.includes(x.key)).sort((a, b) => rank(a) - rank(b))
      .map((x) => ({ label: x.label, description: x.description }))
  })).filter((s) => s.items.length);
}
function activeProtections(p, whitelisted) {
  if (!p || whitelisted) return [];
  return ACTIVE_LIST_GROUPS.map((g) => {
    if (g.tab === PROTECTION_TAB.SCAM) {
      const levels = scamGroupSections();
      return { title: g.title, tabLabel: g.tabLabel, count: levels.reduce((n, l) => n + l.items.length, 0), levels };
    }
    const mine = PROTECTIONS.filter((x) => !ACTIVE_LIST_SKIP.includes(x.key) && tabOf(x) === g.tab);
    const levels = ACTIVE_LIST_LEVELS.map((l, i) => {
      const next = ACTIVE_LIST_LEVELS[i + 1];
      const rows = ACTIVE_LIST_LEVEL_RULES.filter((r) => r.tab === g.tab && r.fromLevel === l.fromLevel);   // owner 2026-12-03
      const inLevel = mine.filter((x) => x.fromLevel >= l.fromLevel && (!next || x.fromLevel < next.fromLevel))
        .sort((a, b) => orderRank(a) - orderRank(b));
      // a level row with `after` follows that protection; the others lead the level
      let items = [...rows.filter((r) => !r.after), ...inLevel.flatMap((x) => [x, ...rows.filter((r) => r.after === x.key)])]
        .map((x) => ({ label: x.label, description: x.description }));
      if (ACTIVE_LIST_WARN_LAST_TABS.includes(g.tab)) {                 // owner 2026-12-03: warnings last (stable)
        items = [...items.filter((x) => !isWarnRow(x)), ...items.filter(isWarnRow)];
      }
      return { title: levelTitle(l.title), items };
    }).filter((l) => l.items.length);
    if (g.tab === ACTIVE_LIST_TAMPER_SIGNS.tab) levels.push(tamperSigns());          // owner 2026-12-03: all signs too
    const count = levels.reduce((n, l) => n + l.items.length, 0);
    return { title: g.title, tabLabel: g.tabLabel, count, levels };
  }).filter((g) => g.levels.length);
}

export async function popupModel(state, tabId, url) {
  await Badge.ready();
  const p = parseHttpUrl(url || "");
  const host = p ? p.host : "";
  const site = p ? registeredDomain(host) : "";
  return {
    host, site,
    scorable: !!p,
    whitelisted: p ? isWhitelisted(state, site) : false,
    active: activeProtections(p, p ? isWhitelisted(state, site) : false),          // SSS 2.0.0
    status: p ? siteStatus(state, p) : null,
    page: await pageBox(tabId, url, p)                 // 5.1.3
  };
}

// 5.1.3 — every block rule of 3P Matrix belongs to the firewall (the level rules and the Firewall protection tab's DNR
// rules; Scam protection's frame rule is a header rule, Download and Tamper protection have no DNR rules). Header and
// allow rules are not counted. Ids are those the popup got from chrome.declarativeNetRequest.getMatchedRules.
export async function firewallBlockCount(ruleIds) {
  if (!Array.isArray(ruleIds)) return 0;
  const blocks = new Set((await getCompiledRules()).filter((r) => r.action === "block").map((r) => r.id));
  return ruleIds.slice(0, POPUP_MATCHED_RULES_MAX).filter((id) => blocks.has(id)).length;
}
