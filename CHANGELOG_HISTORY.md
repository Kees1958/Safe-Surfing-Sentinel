# Safe Surfing Sentinel — technical history

The detailed record: what changed, **why** it was done that way, how, known limitations, the source
version worked from, and which of the three zips changed. Written for big changes only (a new feature, a
bug-class fix, a refactor, a batch of principle fixes); every tools version gets at least a
`**tools x.y.z:**` line. The short user-facing summary is `CHANGELOG.md`. Both files live in the docs zip
only — never in the extension zip. Same two-tier convention as 3P Matrix — content firewall's own
CHANGELOG_HISTORY.md, since SSS was forked from that project's runtime.

---

## 1.0.4
Compare at 1.0.3. Changed zips: extension, docs. Own bug, found testing 1.0.3's ported Tamper signs on a
real page (nrc.nl): clicking "Always ignore on this site" on a Tamper warning appeared to do nothing.

- **Root cause (not a 5.2.0-port regression, pre-existing since 5.1.3's three-category allow list was
  added): two separate stores, one visible page.** `core/tamper-guard.js`'s warning and `ui/warning.html`'s
  Scam/Firewall warnings both write "Always allow"/"Always ignore" into `state.allowCategories[category]`
  (Firewall/Scam/Tamper — `core/site-locks.js addToAllowList`), a *narrower* allow list: only that one kind
  of warning is silenced for the site, everything else SSS watches for still runs there. The Whitelist page
  (`ui/whitelist.html`, SSS's only settings page) only ever read `state.siteLocks` (the real, all-protections
  -off whitelist). The warning pages' own note text also still said "you can remove it again on the
  Protections page, Allow list tab" — a page 3P Matrix has and SSS has never had. Net effect: the write
  worked, there was simply no way to see or undo it.
- **Fix — fold both stores into the one Whitelist page, distinguished by a new `source` field** (owner
  decision 2026-12-01, "keep it scoped": folding in does NOT widen a category entry into a full whitelist
  entry — a site added from a Tamper warning still only silences Tamper). `data/allow-categories.js`: new
  `ALLOW_SOURCE = { USER, WARNING }` enum. `core/site-locks.js`: `allowListSites()` returns the real
  whitelist (`source: USER`) PLUS every site in any of the three category lists not already covered by a
  real whitelist entry (`source: WARNING`, deduplicated across Firewall/Scam/Tamper — the row never says
  which category it came from, since the page has no tabs to show one in). `removeSiteFromWhitelist()` and
  `clearWhitelist()` now clear a site from BOTH stores, so a row's ✕ (or "Delete all") always removes it
  completely regardless of which source added it. Owner only named Scam and Tamper; Firewall uses the exact
  same `addToAllowList` mechanism (`background.js` MSG_WARNING_ACTION's TRUST action), so it was folded in
  too rather than left as a second, still-invisible gap.
- **UI** (`ui/whitelist.js`/`.html`/`.css`): a WARNING-sourced row gets a small tag, "From a warning"
  (`--link` blue, same shape as the existing session-only tag but a non-cautionary color), with a title
  attribute spelling out the scope limit. Page subtitle updated to describe both kinds of row. Both warning
  pages' own note text (`ui/tamper-warning.html`, `ui/warning.html`) now says what the entry actually does
  and points at the real Whitelist page instead of the nonexistent one.
- **Left alone, by design:** Export/Import still only round-trip the real (USER) whitelist — exporting a
  WARNING-sourced site and reimporting it would silently turn a narrow, single-warning exception into a
  full all-protections-off entry, which is a scope *widening* no one asked for; that stays out of scope
  for this fix. "Delete all" DOES now clear both stores (it already read as "wipe this whole page").

**tools 1.0.4:** no tooling changes this release — version bumped to stay in step with the extension.

## 1.0.3
Compare at 1.0.2. Changed zips: extension, docs. Source: 3P Matrix 5.2.0, design doc "Tamper false
positives on sign-in pages" (FP1–FP4) plus three new/extended protections (S1, S3) and tamper signs
(T1–T3). **Scoped port, not a full port** — owner decision 2026-11-29, reached item-by-item in
conversation; see each item below for what was left out and why.

- **S1 — new protection `blockInvisibleFormFocus`** ("Block invisible sign-in forms from triggering your
  password manager"), ported as-is into `security/scam-guard-bridge.js` (ISOLATED world, standalone
  closure; no reporting of its own). DOM-based extension clickjacking (Tóth, DEF CON 33): a page hides a
  credential field at near-zero opacity, focuses it to open a password manager's fill menu, hides the menu,
  then waits for a click meant for the menu to land on the page instead. On `focusin` of a credential field
  found near-invisible, waits `CONFIRM_DELAY_MS` and re-reads opacity before blurring — only blurs if the
  second read is still at or below the threshold and has not risen since the first (the false-positive fix
  found 2026-11-28, carried over with the port). Entry added to `data/protections.js`
  (`PROTECTION_KEY.BLOCK_INVISIBLE_FORM_FOCUS`, Scam protection tab, `fromLevel: LEVEL.MILD`,
  `switchable: false`).
- **S3 — `blockClickFix` extended to also block crypto wallet-address swaps**, ported as-is. The
  "Optimizely incident" pattern: a page intercepts a clipboard write and silently swaps a copied wallet
  address for a different one of the same format. `looksLikeWalletSwap()` added to the existing ClickFix
  closure in `security/scam-guard-page.js`, wired into all three interception points (`clipboard.writeText`,
  `clipboard.write`, the `copy` event). New `PAGE_SCAM_KIND.WALLET_SWAP` added to `data/page-scam-reasons.js`
  (own warning page: "This page swapped a wallet address you copied") and mapped back to
  `BLOCK_CLICK_FIX` in `core/page-scam-guard.js`'s `PROTECTION_FOR_KIND`. `security/scam-guard-bridge.js`
  forwards the new `WALLET_SWAP_BLOCKED_EVENT`.
- **T1 — `tgSuspiciousScript` also catches generic-infrastructure hostnames**, ported as-is.
  `looksLikeGenericInfra(host)` (`core/tamper-guard.js`): a registered domain's first label, split on
  dashes, made ENTIRELY of words like cdn/cookie/gtm/pixel/tracker/stat/analytics/etc.
  (`TAMPER_GENERIC_INFRA_WORDS`, `data/constants.js`), excluding anything `TopSitesFilter.mightBeTopSite()`
  recognizes. OR'd into `isSuspiciousHost()`'s verdict.
- **T4 + FP3 — hidden-field detection broadened and split, ported together as one unit (not separable).**
  `INVISIBLE_MAX_OPACITY = 0.1` (was: exactly 0) with `effectiveOpacity()` multiplying up the ancestor
  chain (`OPACITY_ANCESTORS_MAX`) — overlay tricks keep an element just barely non-zero so some browsers
  still deliver clicks/autofill while it reads as invisible. `HIDDEN_KIND.NOT_SHOWN` (type=hidden named like
  a credential field, or `display:none`/`visibility:hidden` — the fields sign-in pages keep for password
  managers) now only arms the closer watching (`hidden`); `HIDDEN_KIND.SHOWN_INVISIBLE` (drawn but
  see-through/tiny/off-page — what a browser may still fill in) is the actual `tgHiddenCredential` finding
  (`hiddenShown`). Both the signals path (`collectSignals()`, two-consecutive-check stability,
  `HIDDEN_RECHECK_MS`/two-check gate) and the MutationObserver path
  (`inspectAdded()`'s `setTimeout(..., HIDDEN_RECHECK_MS)` re-check) in `security/tamper-guard-bridge.js`;
  `core/tamper-guard.js`'s `onSignals()` rewritten to record `HIDDEN_CREDENTIAL` only on `hiddenShown`, arm
  only on `hidden`.
- **FP2 — context-only findings can no longer reach Suspicious alone**, ported as-is; judged *more*
  necessary in SSS than in 3P Matrix given SSS's lower always-warn floor
  (`TAMPER_SUSPICIOUS_WARN.ALWAYS_FROM = LEVEL.MILD` here vs `LEVEL.HIGH` in 3P Matrix). Rules get a new
  `context: true` flag (`data/tamper-rules.js`; 9 existing rules flagged: DATA_PARSING, NETWORK_HOOKS,
  FUNCTION_HOOKS, PROTOTYPE_POLLUTION, ARRAY_EXTENDED, STORAGE_HOOKS, MANY_HOOKS, HIDDEN_CREDENTIAL,
  INVISIBLE_FRAME — these only ever say "something changed," never what or where). New
  `TAMPER_CONTEXT_RULES` export and `TAMPER_CONTEXT_ONLY_MAX_SCORE` constant
  (`TAMPER_RATING_MIN_POINTS[SUSPICIOUS] - 1`). `core/tamper-guard.js`'s `scoreOf()` tracks whether any
  non-context finding has points, and caps the score below Suspicious if not.
- **T2 — new tamper sign `tgLateScript`, ported in SCOPED form only.** A script host not seen in the
  baseline scan, added via MutationObserver after a credential field already existed AND at least
  `LATE_SCRIPT_MIN_MS` (1500ms) has passed since arming (`security/tamper-guard-bridge.js`: `formSeen`
  sticky, `armedAt`); filtered through `isOwnSite()` and the built-in/popular-sites lists
  (`core/tamper-guard.js`: `lateScriptFinding()`). **Explicitly did NOT port** 3P Matrix 5.2.0's FP4 scoring
  half (`findingPoints()` override, `TAMPER_ORIGIN_FACTOR`/`TAMPER_SIGN_IN_ORIGIN_FACTOR`) or FP1's
  call-stack-based origin tracking (`trapTarget()`/`originOf()`, `security/tamper-guard-page.js`) — owner
  decision 2026-11-29: that combination (FP4 scoring without FP1's real origin detection) would be unsafe
  here, since every finding's origin would default to UNKNOWN and
  `TAMPER_SIGN_IN_ORIGIN_FACTOR[UNKNOWN] = 0` would silently zero all tamper risk (including from a
  malicious extension) on every known sign-in page. **Ported instead: FP4's HOST-FILTERING half only** — the
  `TAMPER_SIGN_IN_SERVICES` table (google/microsoft/apple/yahoo: exact sign-in hostnames + owner registered
  domains + owner country-domain names, `data/constants.js`) widens `isOwnSite()` so a known sign-in
  service's own script/data hosts count as the page's own site. Raised directly from the user's own
  real-world need: Microsoft-login-routed, company-specific services at their own workplace must not be
  flagged as "late scripts" on a Microsoft sign-in page. `suspiciousScriptFinding()` and `dynamicFinding()`'s
  `ownSite` check both switched to use `isOwnSite()`.
- **T3 — new tamper signs `tgYoungDomain`/`tgRecentDomain` via RDAP domain age**, ported as-is.
  `core/online-checks.js`'s existing `checkRdap(site)` exported (was module-private) for reuse.
  `core/tamper-guard.js`: `maybeCheckDomainAge()` looks up a destination's registered-domain age only once
  another finding already names it (`RDAP_CANDIDATE_RULES`: PASSWORD_SENT, CARD_SENT, FORM_CHANGED,
  IBAN_SENT, SEED_SENT, SUSPICIOUS_SCRIPT, LATE_SCRIPT), bounded by `TAMPER_RDAP_LOOKUPS_MAX_PER_PAGE` (5)
  per page (guard: `rec.rdapLookupsLeft`/`rec.rdapChecked`, initialised in `freshPage()`) and
  `TAMPER_RDAP_CACHE_CAP` (500) per session (guard: oldest-evicted `_rdapVerdicts` Map,
  `clearRdapVerdicts()` released for tests).
- **`data/spam-tlds.js` refreshed** (generated HaGeZi abused-TLD list, 2026.1123.0244.34/445 entries →
  2026.1129.0835.44/446 entries) — trivial housekeeping, folded in with this release.

**tools 1.0.3:** no tooling changes this release — version bumped to stay in step with the extension
(package-release.mjs's version-congruence check requires a matching `**tools x.y.z:**` line for every
extension version).

## 1.0.2
Compare at 1.0.1. Changed zips: extension, tools, docs.

- **Owner decision 2026-11-26: domain-reputation lists no longer drive hard blocks, only risk scores.**
  A domain-list hit names a shared platform, not something about the specific request being made — so it
  now only feeds `core/site-scorer.js`'s risk score, never an outright DNR block. Removed
  `ID.WASM_DUBIOUS_HOST` (the WebAssembly-only hard block keyed on `data/scam-host-list.js`'s domain list)
  from `core/rule-builder.js`. `WASM_DUBIOUS_TLD` (abused-TLD, not list-driven) and `WASM_OUTSIDE_SAFER`
  (safer-region check) are structural signals and unaffected. (An earlier redesign pass, carried over from
  3P Matrix, had already removed the equivalent general-traffic hard block, `ID.SUSP_HOSTING`.)
- **`data/constants.js`: `NON_STANDARD_PORT_REGEX` fixed.** Its hand-built RE2 digit-exclusion trie was
  still excluding `:80`/`:8080` as "usual" after `USUAL_PORTS` had already become `[443, 8443]` — stale
  relative to that rename. Rewritten to exclude only 443/8443; verified against all five port-length cases
  by direct regex test.
- **`data/protections.js`: `BLOCK_SUSPICIOUS_3P` and `BLOCK_WASM_DUBIOUS` labels/descriptions updated** to
  drop "DDNS hosts" / "dubious host" wording now that those hard blocks are gone (`BLOCK_WASM_DUBIOUS` now
  says "abused TLDs" instead, matching what it actually still blocks).
- **`core/policy.js`:** stale doc comment fixed — `effectiveLevel(state, host)` renamed in signature to
  `effectiveLevel(state, p)` years ago but the comment still said `host`; `p` is the `parseHttpUrl()`-shaped
  object actually passed in.
- **`store/CWS-LISTING.md`:** full description rewrite (owner-provided text) plus a new bullet describing
  skimming/tamper protection — fake tracking-pixel payment overlays and password fields rigged to submit
  elsewhere, watched closely on banking/payment pages.
- **Ported into SSS this release: 3P Matrix's three-artifact release tooling** (`tools/repo-layout.mjs`,
  `tools/package-release.mjs`) — adapted copies, not a shared codebase (SSS and 3P Matrix are separate
  repos with independent release cadences; see each file's own header for the SSS-specific differences:
  `store/` is carried into the docs zip, there's no `README.md` doc requirement, no `package-lock.json`
  requirement yet). `tools/package.json` itself was a stale, uncorrected copy of 3P Matrix's own (wrong
  name, wrong description, scripts pointing at files that don't exist in this repo) — fixed as part of
  this port, not left to drift further.

**tools 1.0.2:** `tools/repo-layout.mjs`, `tools/package-release.mjs` added (ported from 3P Matrix 5.1.10);
`tools/package.json` corrected (name, description, scripts, devDependencies — see above).

## 1.0.1
Compare at 1.0.0. Changed zips: extension, docs.

- **Dark mode fixed (owner report):** the UI assumed light mode — native form controls rendered with
  light-mode assumptions because `color-scheme` wasn't declared on themed pages. Every page now declares
  `color-scheme` explicitly per `prefers-color-scheme` branch (`ui/common.css`); every themed colour token
  re-checked against WCAG AA contrast in both branches.
- **Programming-principles audit** run against the shared 3P-Matrix-lite / uBlock-Stripped-Dynamic basis
  this extension was forked from; found issues batched into this release at the owner's request rather
  than shipped piecemeal.

## 1.0.0
First release. Forked from 3P Matrix — content firewall 5.1.9's runtime (single baseline commit:
"Baseline: 3P Matrix 5.1.9 runtime") and redesigned as a zero-configuration offshoot:

- Firewall, download protection, scam guard and tamper guard all run with no settings to get wrong; the
  only thing exposed in the options page (`ui/whitelist.*`) is a single whitelist.
- Toolbar icon alone shows status (mint = protected, orange = something found, grey = off/whitelisted) — no
  badge text, no blocked-count number (unlike 3P Matrix's own badge).
- Default safer-regions TLD whitelist derived from the browser's own `navigator.languages`, not a manual
  region picker.
- Whitelisting a domain already on the combined Kees1958/HaGeZi abused-TLD or risky-domain lists is
  session-only (purged at next browser start), never permanent — adult sites are exempt from this
  session-only restriction.
- New icon set (`icons/sss_*.png`), replacing 3P Matrix's own.

**tools 1.0.0:** `tools/build-icons.mjs` (renders the toolbar icon for every state × size).
