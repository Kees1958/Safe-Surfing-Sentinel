// ── data/allow-categories.js ──────────────────────────────────────────────────
// 5.1.3 (owner decisions 2026-11-24) — the ONE allow (white) list, with categories. A site under a category is
// exempt from everything of that category: warnings are ignored, blocks are allowed. "All" = the former allow list
// (a site locked at level 1 — no protection at all). Written one per line as "Category: domain"; a bare domain is
// read as "All: domain" (core/site-locks.js parseAllowListText). On save "All" for a domain removes its other lines.
//
// Where each category is stored (single source each):
//   ALL      — state.siteLocks at LEVEL.ALLOW_ALL (unchanged)
//   FIREWALL, SCAM, TAMPER — state.allowCategories[category]: registered domains
//
// Which category a protection belongs to follows its Protections-page tab (ALLOW_CATEGORY_OF_TAB).
// DOWNLOAD category removed (SSS 1.0.0, owner decision 2026-11-26) — Download Protection dropped entirely,
// along with state.downloads.trustedDomains.
// ─────────────────────────────────────────────────────────────────────────────

import { PROTECTION_TAB } from "./protections.js";

export const ALLOW_CATEGORY = Object.freeze({ ALL: "all", FIREWALL: "firewall", SCAM: "scam", TAMPER: "tamper" });
// Display order of the list (and of a save's sorting) and the word written in front of the domain.
export const ALLOW_CATEGORY_ORDER = Object.freeze([ALLOW_CATEGORY.ALL, ALLOW_CATEGORY.FIREWALL,
                                                   ALLOW_CATEGORY.SCAM, ALLOW_CATEGORY.TAMPER]);
export const ALLOW_CATEGORY_LABEL = Object.freeze({ [ALLOW_CATEGORY.ALL]: "All",
  [ALLOW_CATEGORY.FIREWALL]: "Firewall", [ALLOW_CATEGORY.SCAM]: "Scam", [ALLOW_CATEGORY.TAMPER]: "Tamper" });
// The categories kept in state.allowCategories (ALL has its own storage, see above).
export const ALLOW_CATEGORIES_STORED = Object.freeze([ALLOW_CATEGORY.FIREWALL, ALLOW_CATEGORY.SCAM, ALLOW_CATEGORY.TAMPER]);
// 1.0.3 (owner decision 2026-12-01) — the Whitelist page (SSS's only settings page) shows every allowed site, from
// either source, as one list; `source` on each row (core/site-locks.js allowListSites) says which: USER = added by
// hand (whitelistSite, LEVEL.ALLOW_ALL — every protection off). WARNING = added by a warning's "Always allow"/
// "Always ignore" button (addToAllowList, any of the three ALLOW_CATEGORIES_STORED — only THAT one kind of warning
// is silenced; the other categories still run). The row never names which of Firewall/Scam/Tamper it was — the
// page has no tabs, so the three are folded into the one "warning" source. A site already on the real (USER)
// whitelist is shown once, as USER — a category entry adds nothing a full whitelist entry doesn't already cover.
export const ALLOW_SOURCE = Object.freeze({ USER: "user", WARNING: "warning" });
// A protection's category = its tab's.
export const ALLOW_CATEGORY_OF_TAB = Object.freeze({
  [PROTECTION_TAB.BROWSING]: ALLOW_CATEGORY.FIREWALL,
  [PROTECTION_TAB.SCAM]:     ALLOW_CATEGORY.SCAM,
  [PROTECTION_TAB.TAMPER]:   ALLOW_CATEGORY.TAMPER
});
