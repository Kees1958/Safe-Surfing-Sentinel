# Safe Surfing Sentinel — technical history

The detailed record: what changed, **why** it was done that way, how, known limitations, the source
version worked from, and which of the three zips changed. Written for big changes only (a new feature, a
bug-class fix, a refactor, a batch of principle fixes); every tools version gets at least a
`**tools x.y.z:**` line. The short user-facing summary is `CHANGELOG.md`. Both files live in the docs zip
only — never in the extension zip. Same two-tier convention as 3P Matrix — content firewall's own
CHANGELOG_HISTORY.md, since SSS was forked from that project's runtime.

---

## 2.4.1 (test version 2026-12-29, not published)

**Own computer**: PP_VALUE.SECURITY named `local-network-access`, which Chrome keeps as an alias for `local-network` AND `loopback-network`
(split in Chrome 145). So blockScpSecurity refused 127.0.0.1 / localhost without a question, against the decision of 2026-12-25 to leave it
to Chrome; 2.4.0 repaired only the network rules. Now `local-network=()`. Seen in Chromium on a listed high-risk site: permission state of
`loopback-network` denied -> prompt, `local-network` still denied. Not tested: a real company sign-in. Guard: test-every-site-rules.

**tools 2.4.1:** that guard.

## 2.4.0 (test version 2026-12-27, not published)

**Download check** (owner 2026-12-24, reverses 1.0.0): core/download-check.js judges the website's answer (webRequest.onHeadersReceived; main_frame, sub_frame, other), core/download-warnings.js + ui/download-warning.* show it, data/download-signs.js holds texts and settings. Decision = lib WarnPolicy points rule. No "downloads" permission, no pausing, no online check. FilenameAnalysis, ScriptExts, MimeCheck, StagingCheck and user-os.js copied unchanged from 3P Matrix. A server page or a link without a file type (download.php?id=5) is no sign here. Limits: files a page makes itself (blob:), a name given only by the "download" attribute. A file that cannot run on this computer stays quiet unless it is a hard fact.

**Site check**: exact /.well-known/ names and SiteGround's captcha are exempt (lib SketchyUrlCheck WELL_KNOWN_EXEMPT_RE). A system folder scores 0 from a built-in sign-in / payment host and SCORE.SYSTEM_FOLDER_OWN_LINK from the same website, only next to another sign (core/site-scorer.js systemFolderScore); core/redirect-chain.js keeps the initiator.

**Hidden code**: eval / Function / timers are no longer replaced. A report-only header (ID.HDR_ASK_BEFORE_CODE) makes Chrome ask a Trusted Types default policy (security/sec-no-obfuscated-code.js). Why: replacing eval breaks code that uses local variables. Limits: code unpacked before Chrome asks; workers; pages answered by a site's own service worker have no header.

**Dialog blocking** (scam-guard-page.js makeDialogProxy) written new; the uBlock Origin Lite credit is gone with it.

**Own computer**: OWN_COMPUTER_HOSTS (localhost, 127.0.0.1, [::1]) excluded from BLOCK_SUSPICIOUS_3P and BLOCK_3P_HTTP; 127.0.0.2 and 0.0.0.0 stay blocked on purpose. rule-matcher strips the brackets of IPv6 hosts. Not possible: exempting pages on a private address (Chrome's rules take no address ranges for the page).

**Lists** (own copy 2026.12.27, not on GitHub yet): .me in, .info out; sfx.ms; svc.ms as the new type "code-only" (not in BUILTIN_ALL).

**tools 2.4.0:** test-download-check is new and part of `npm run check`.

## 2.3.0 (2026-12-09)

**Site check = 3P Matrix 6.2.0** (owner 2026-12-09, project doc claude/warning-redesign-2026-12-09.md). core/site-scorer.js is 3PM's: pages only (the file-link part is gone, also in SSS); HaGeZi TLD with exceptions (lib AbusedTlds: −30, −20 when it is the only sign) replaces SuspiciousTlds + spam-tlds scoring; brand + abused TLD is a hard fact (BrandOnAbusedTld); CMS system folders (Joomla/Drupal/Magento) as WordPress; chat/webmail origin (−16); device-vendor DDNS (lib DeviceVendorHosts) gives no sign and its ports are usual; Combined hosts through lib HostList (data/scam-host-list.js stays for the DNR rules). navigation-guard passes the level and initiator, keeps the warning context per tab (released with the tab), and sets no badge without a warning. data/active-threat-hosts.js deleted.

**No DNS / domain age in the site warning** (owner: decision B — they only ran after the warning was decided). evaluateSite and its score cache deleted; MSG_EVALUATE_SITE returns warningView(local); the warning page hides the score and drops the "Checking…" line. Tamper Guard keeps checkRdap/checkDns (owner: "keep it the same as 3PM"), now with 3PM's shared 6 h lookup memory, the whitelist/platform skip rules and capped body reads (lib ReadCapped). SCORE: the RDAP/DNS/active-threat/TLD-scaling entries removed; ABUSED_TLD, ABUSED_TLD_ALONE, MESSAGE_ORIGIN, WWW_DOMAIN added; REDIRECT_CHAIN weight and MIN_SITES from the lib.

**Shared library** copied from 3P Matrix 6.2.0, pruned to the modules SSS reaches (no download modules). PublicSuffixList uses chrome.publicSuffix (permission "publicSuffix"); the 192 KB list is gone from the extension (tools/test-data + tools/psl-node.mjs for the Node tests). Lists synced to Shared_Extension_Utilities e503483 (2026.12.09), mapping as 3P Matrix.

**Permissions**: + publicSuffix; the others are in use (activeTab: the popup's getMatchedRules count). store/CWS-PERMISSIONS.md: alarms and activeTab texts corrected, publicSuffix added.

Zips changed: extension, docs, tools.

**tools 2.3.0:** package-release --stage (terser comment stripping of security/*.js, syntax-checked, as 3P Matrix M1-A); package-lock.json required; check-no-eval, check-mv3, check-magic-numbers (from 3P Matrix); test-site-scorer (from 3P Matrix, no domain age); psl-node; `npm run check` = lint + checks + quick tests + release guard.

## 2.2.2 (2026-12-08)

**Fake password field** (owner 2026-12-08). A text field whose typing CSS shows as dots (`-webkit-text-security`)
counts as a password field: `security/password-form-guard.js` and `security/sec-form-submit-hook.js` (at submit, ≤ 20
fields), `security/fake-window-guard.js` (on focus), Tamper (bridge: focus → the hidden-field trigger and `formSeen`;
page half: `onFieldFocus` notes it, `passwordValues` / `isPasswordField` count it). One style read per focus or submit —
no page scan. Tests: e2e-page-protections (form held, also via form.submit()).

**Wallet recovery phrase entered on a website** (owner 2026-12-08). blockSharedCodes extended — label "Block giving
away codes and recovery phrases". Page (`security/scam-guard-bridge.js`, part "recovery phrase"): on paste or a field
change only, a shape test (12/15/18/21/24 words of 3–8 lower-case letters, in one field or a run of one-word boxes);
the service worker (`core/recovery-phrase.js`) checks every word against the BIP-39 list (`data/wallet-words.js`, lists
2026.12.08-5, never loaded into pages) and opens the red warning `recoveryPhrase`. Not on built-in-whitelist sites.
Tests: test-recovery-phrase (new), e2e-page-protections (pasted, 12 boxes, an ordinary sentence → no warning).

**Scam tab: three switches** (owner 2026-12-08). `enableScamProtection` (blocks, `security/scam-guard-page.js` +
`security/scam-guard-bridge.js`), new `warnSensitiveSharing` (ISOLATED bundle `security/share-guard.js`: ConsentFix,
never-share codes, recovery phrase) and new `warnSuspiciousLinks` (navigation: XSS links, device-code pages,
suspicious sites). `SCAM_GROUPS` + `SCAM_LIST_ORDER` (blocks before warnings) in `data/protections.js`; the policy counts
only rows whose master is on. State migration v6: scam protection off → both new switches off. The recovery-phrase part
moved from scam-guard-bridge.js to share-guard.js (so group 2 works with group 1 off).

**DoubleClickjacking guard** (owner 2026-12-08, `blockDoubleClickjacking`, group 1). Part "double-click guard" in
`security/scam-guard-bridge.js`, top frame only, mouse only: a press is stopped (pointerdown … click, window capture at
document_start) when the page never saw a real mouse move (movementX/Y) and the window got focus or the tab became
visible less than `APPEAR_GUARD_MS` (500) ago. A page load is not a sign (clicking "Next" page after page keeps working).
The first real move removes every listener. Notice "Click ignored" (the dialog-notice part now has two kinds).
Tests: shared code with 3P Matrix (its e2e-page-protections); checked here with a real-Chrome probe.
Known limit: touch and pen are not guarded.

**Backup code vs card number**: the never-share codes part skips a 13–19 digit number that passes Luhn.

**tools 2.2.2:** version only (the new protections are tested by 3P Matrix's suite and a real-Chrome probe).

## 2.2.1 (2026-12-08)

**ClickFix: more command patterns** (owner 2026-12-08, as 3P Matrix 6.1.1). `security/scam-guard-page.js` CHEAP_MARKERS,
STRONG_PATTERNS and WEAK_PATTERNS are the same block as 3P Matrix 6.1.1 (identical before the change, identical after).
STRONG gains pcalua -a, cmdkey + schtasks, cmd /v:on|/d /q /c, %CMDCMDLINE%, cmd /c curl … .exe, cmd /c %TEMP% … .bat,
[Convert]:: + $env:ComSpec, Invoke-Command … base64string, Invoke-WebRequest … wscript, a `<#` verification comment, a
shell command with a captcha/verification comment, a whole `<html>` document with navigator.clipboard,
$(echo … | base64 -d), openssl base64 -d | sh/osascript, base64 -d | osascript, nc -e /bin/sh, python -c with
subprocess/os.system + a download. WEAK (with INSTRUCTION_PHRASES only): -ep/-executionpolicy bypass|unrestricted,
irm/iwr … | iex, curl/wget -o /tmp/… && …. Not taken over: 3P Matrix's lure-page warning (owner: SSS stays silent,
zero config — the clipboard block is enough). Checked against sample payloads and benign commands; tools unchanged.

## 2.2.0 (2026-12-07)

**Field readers — deep check item 2** (owner 2026-12-08, as 3P Matrix "Next version"; design doc
claude/3p-matrix-design-deep-check-on-suspicion.md). Same page-script watch (`watchFieldReaders`, started from
`startOutgoing`), rule `tgFieldReader` (15 points, DYNAMIC, page rule — bridge PAGE_RULES copy updated) and service-worker
filter (`lateScriptFinding`, RDAP candidate) as 3P Matrix. SSS's page script had no stack attribution: `stackOrigin` /
`callerOrigin` and their constants (ORIGIN_EXTENSION, STACK_*) were taken over from 3P Matrix 5.2.0 FP1 for this sign
only (no hook traps added). Verified in real Chromium: another site's script reads a typed card number and sends it —
the warning lists both "Card number copied to another site" and "Other site's script reads your input"; the page still
gets its value.

**Known-attack signs — deep check item 1** (owner 2026-12-08, as 3P Matrix "Next version", where the technical
record is). Same table (`data/known-attack-signs.js`, lists 2026.12.08-4, Shared_Extension_Utilities aab6dc5), service
worker (`core/known-attacks.js`, identical to 3P Matrix's; `core/tamper-guard.js deepCheck` from `evaluate` and
`onHello`, `setSiteRiskSource(Badge.getRisk)`, `ARMED_BY.DEEP_CHECK`), bridge (`deepSearch`) and MAIN-world globals
answer. Rule `tgKnownAttack`, 60 points. Verified in real Chromium: a checkout page that turns Suspicious and carries
two window globals get "Signs of a known attack — OPTIMJACK"; the same page without them does not.

**Form-data DNS check (owner 2026-12-07, design doc claude/3p-matrix-design-form-data-dns-check.md, built with its
proposed defaults).** New derived tamper rule `tgDnsBlockedDest` (DYNAMIC, 60 points, label "Receiver blocked by DNS
check" — TAMPER_LABEL_MAX_CHARS). core/tamper-guard.js `maybeCheckDnsBlock`, called from `decide()` for
PASSWORD/CARD/IBAN/SEED_SENT only: the same shape as the domain-age check (T3) — once per host per page
(rec.dnsChecked, TAMPER_DNS_LOOKUPS_MAX_PER_PAGE), once per session and DNS choice (_dnsVerdicts, TAMPER_DNS_CACHE_CAP),
result applied as a later finding, dropped when the page changed. `checkDns()` exported from core/online-checks.js and
reused as-is with state.dns (first, second); BLOCKED from either provider counts, ALLOWED/UNAVAILABLE add nothing.
The password-form warning page (warnPasswordForms) is not changed (open question 2 of the design).
Lists 2026.12.08 (comment-only release of data/builtin-domains.js).

Same changes as 3P Matrix 6.1.0 (see that project's CHANGELOG_HISTORY.md for the full reasoning and the Chrome 158
tests): fake-payment-handler block removed; plain-HTTP block narrowed to 3P scripts and frames
(`minimum_chrome_version` 120 → 154 — Chrome 154 asks before public HTTP sites); browser-locker "Go back" walks back
(LEAVE.SITE) and page-scam/exfil warnings wait while it walks; ClickFix: setData/add wrappers, selection on copy/cut,
blank frames (inheritedFrames on enableScamProtection + first-access hooks), normalisation, new patterns; site check:
hacked-WordPress page (−45), domain shape (SketchyUrlCheck item 8, small) and redirect chain (core/redirect-chain.js,
−16). Shared library files SketchyUrlCheck.js and CombinationScoring.js are byte-identical to 3P Matrix 6.1.0's.
SSS has no download check, so SketchyUrlCheck item 9 (file from a WordPress folder) never runs here.
Lists 2026.12.04-4 synced (was -3). Checked in Chrome 158 by the shared ClickFix harness (writeText, setData,
selected textarea, blank frame: clipboard left as it was; 11 new pattern cases blocked, 3 documentation commands not).

**tools 2.2.0:** shared-lists.json → lists 2026.12.04-4.

## 2.1.0 (2026-12-04)

**tools 2.1.0:** `sync-shared-lists.mjs` + `shared-lists.json` (lists from Shared_Extension_Utilities; `npm run check:lists`); `test-every-site-rules.mjs`, `e2e-every-site-exfil.mjs` added. Release: ONE zip, `safe-surfing-sentinel-2.1.0-extension.zip` (folder `Safe-Surfing-Sentinel/`), docs and tools on GitHub only (FAMILY_RULES).

- **Data lists from Shared_Extension_Utilities (owner 2026-12-04):** tools/sync-shared-lists.mjs (the shared master copy) +
  tools/shared-lists.json — 18 files, lists 2026.12.04 (commit 442f879); `npm run check:lists` (hash per file, every copy
  used, owner review per major). Not copied any more: lib/downloadsentinel/util/HostList.default.js (decision 3 — SSS uses only
  its names, data/scam-host-list.js). Removed with it, unreachable from every entry point (import graph from background.js,
  the ui pages and the manifest): protection/BrowserProtection, DnsThreatProtection, MimeCheck, ProtectionResult, RdapProtection,
  StagingCheck; util/DangerousMimes, DnsPermissions, DownloadShape, DownloadTrust, FilenameAnalysis, HostList, ScriptExts.
  data/exfil-channels.js takes the three messaging-bot channels from the shared data/messaging-bot-channels.js and adds its rule
  ids (BOT_RULE_LOCAL_ID; a shared channel without one throws at load). Checks: test-every-site-rules, package-release,
  e2e-every-site-exfil, e2e-exfil-channels — all pass.
- **Every-site rows aligned with 3P Matrix and 3D Matrix (owner 2026-12-04):** one shared text table (labels, descriptions,
  order: local network · Web Bundles · plain HTTP · raw IPs/odd ports · abused TLDs code · live · suspicious domains code
  · live · exfiltration to abused TLDs · to suspicious domains · to messaging bots). data/protections.js: new keys
  blockAbusedTldsLive, blockSuspiciousDomains, blockSuspiciousDomainsLive, blockExfilAbusedTlds,
  blockExfilSuspiciousDomains; `whitelist` per row (WHITELIST_EXEMPT REQUEST / PAGE / NONE); rows numbered 1–11, the
  rest 12–17. ACTIVE_LIST_LEVEL_RULES: the WebSocket/WebTransport line is a row of its own now.
- **Built-in whitelist at levels 2 and 3 (owner 2026-12-04):** BUILTIN_EXEMPT_LEVELS [3, 4] → [2, 3]; core/rule-builder.js
  whitelistPart() applies it to every every-site row (requests to a whitelisted host; for messaging bots a whitelisted
  site's own pages; never for the local network). Level 4/5 never get it.
- **Abused TLDs / suspicious domains (data/scam-host-list.js):** scripts and frames (SPAM_TLD_BLOCK 40, SUSP_DOMAIN_CODE
  42) · WebSocket and WebTransport (SPAM_TLD_LIVE 41, SUSP_DOMAIN_LIVE 43) at every level from 2 (the old level split —
  live connections at 2–3 only — and the "not at level 5" exception are gone). Data sent (EXFIL_METHODS post/put/patch,
  every sub-resource type): EXFIL_ABUSED_TLD 143, EXFIL_SUSP_DOMAIN 144, priority SECURITY_BLOCK.
- **Site warning for the new exfiltration blocks:** data/exfil-channels.js channels abusedTld and suspiciousDomain (groups
  ABUSED_TLDS / SUSPICIOUS_DOMAINS; rules built by rule-builder itself, not exfilRules()); their full lists feed
  EXFIL_URL_PATTERNS (3226 patterns, whole-TLD patterns included — accepted by Chrome, e2e). core/rule-matcher.js replays
  requestMethods (lower case; a request without a method never matches them), so a GET blocked elsewhere is never
  taken for an exfiltration.
- **WebAssembly removed (owner 2026-12-04):** keys blockWebAssembly and blockWasmDubious, security/sec-no-wasm.js, the
  .wasm rules (NET_WASM, NET_HIGH_RISK_WASM, WASM_DUBIOUS_TLD, WASM_OUTSIDE_SAFER, CDN_WASM_ALLOW — ids kept unused),
  WASM_URL_REGEX, RT.WASM_FETCH, CDN_WASM_*, SSS_EXTRA_BLOCKS.WASM_OUTSIDE_SAFER; tamper rule wrappedBy entry for the XHR
  `response` getter (no protection wraps it any more).
- **Tests:** tools/test-every-site-rules.mjs (unit: every row in the level-2 and level-3 groups, whitelist, Web Bundles on
  every site, no WebAssembly rule, method-aware replay, warning channel; fault-verified: fails without the method check
  and with the old whitelist levels) · tools/e2e-every-site-exfil.mjs (real Chromium: POST/beacon blocked with the right
  site warning, GET not blocked, suspicious-domain script blocked, no service-worker error). tools/e2e-exfil-channels.mjs
  still passes. Lint: only the four errors already in 2.0.0.
- Consumer inventory: rule builder (DNR), rule-matcher (attribution), exfil-guard (warning by rule id), warning page
  (label), background.js listener (URL patterns), popup active list (labels, order, ACTIVE_LIST_*), tamper rules
  (wrappedBy), licences (THIRD_PARTY_LICENSES.md).

## 2.0.0
Major version (owner 2026-12-03): the user-interface overhaul below — popup in Download Sentinel's family look, the
active-protections panel, light/dark choice — together with the 3P Matrix 5.2.1 tamper port. Built up as "1.0.5" (never
zipped) and renamed to 2.0.0 before the first zip.
Compare at 1.0.4. Changed zips: extension, tools, docs. Ported from 3P Matrix 5.2.1 — design: project doc
"3P Matrix / Safe Surfing Sentinel — design: exfiltration channels (E1–E6)" (2026-12-03); the full technical record
(E1–E6, what was verified in Chrome, known limits) is that project's CHANGELOG_HISTORY.md 5.2.1 entry, applied here
unchanged in behaviour.

- Files: `security/tamper-guard-page.js` (E1–E6, host-window handshake for blank frames; `reExec` captured here
  because SSS has no FP1 block, where 3P Matrix captures it), `security/tamper-guard-bridge.js` (PAGE_RULES),
  `data/tamper-rules.js` (`tgSecretToWorker`, `RTCDataChannel.prototype.send` target), `data/constants.js`
  (`TAMPER_PEER_DEST_TOKEN`), `core/tamper-guard.js` (peer destination, RDAP skip for the token and IP addresses),
  `data/protections.js` (`inheritedFrames` on `watchTamperSensitive`), `core/script-builder.js` (matchOriginAsFallback,
  merge key), `core/apply-manager.js` (registration comparison).
- SSS differences kept: no FP1 origin tracking (unchanged decision 2026-11-29); the new code does not depend on it.
- Consumers checked: as in 3P Matrix 5.2.1; SSS's popup/badge show the rating only (unchanged); the Whitelist page is
  unaffected (no new allow category).
- Found while porting, not changed (pre-existing in 1.0.4): ESLint reports four unused imports — `PROTECTION_BY_KEY`,
  `isWhitelisted` (background.js), `LEVEL_MIN` (core/policy.js), `LEVEL` (core/tamper-guard.js).

- **UI (owner request 2026-12-03, after the port above):** popup rebuilt in Download Sentinel 3.6.2's layout
  (`ui/popup.html/.css/.js`): banner by icon state (`BANNER_CLASS`; tokens `--banner-on/-found/-off` in
  `ui/common.css`, mint instead of DS's amber), logo at `ICON_POPUP_LOGO_SIZE` (new constant; `ICON_UI_SIZE` now
  only the warning dialog's), DS-style switch (42×22, knob travel derived from the sizes), full-width WHITELIST
  button, "Tamper details" as a link above it. The switch is now `protectToggle`, checked = protected (was
  `whitelistToggle`, checked = whitelisted); it still sends `MSG_TOGGLE_WHITELIST` (a toggle, so no service-worker
  change). "Off on this site" is shown in the inactive red as DS's "disabled" labels. Empty detail / firewall lines
  take no space (`:empty`).
- **Contrast check (owner 2026-12-03):** switch colours computed against WCAG for UI components in both themes — on
  #059669 dark / #047857 light, off #808080 dark / #6B7280 light (each track ≥ 3:1 against the page, the white knob
  ≥ 3:1 against the track); the banners' white bold title passes the large-text 3:1 bar (mint 3.77, grey 4.83,
  orange 5.18:1). Shared with Download Sentinel 3.6.2.
- **Warning pages (owner 2026-12-03):** `--page-bg` #6B7280 in both themes (was near-black / light grey) and
  `--backdrop-bg` transparent — ui/warning.html and ui/tamper-warning.html (they share warning.css); the dialog card
  keeps the theme's colours. Same grey as Download Sentinel 3.6.2's warning default.
- **Theme:** `ui/theme.js` (new, classic, in every page's `<head>`; the same file as DS's `pages/common/theme.js`,
  key `sss-theme`) sets `<html data-theme>`; `ui/common.css`'s light set moved from a `prefers-color-scheme` media
  query to `:root[data-theme="light"]` (Follow browser still resolves that query, now with a choice); Whitelist page
  "Appearance" (`wireTheme()` in `ui/whitelist.js`). Verified in Chrome 158 for both extensions: Follow browser
  follows a live scheme change, Light/Dark override it, a choice reaches open and new windows. README and
  store/CWS-LISTING.md: the "entire configuration surface" sentence names the look choice.
- Consumers checked: popup, whitelist, warning and tamper-warning pages (each loads theme.js before common.css);
  `ICON_UI_SIZE` (warning dialog only now); README and store listing (above).
- **Status and the active-protections list (owner 2026-12-03, "for users not interested in tech details"):**
  `SITE_STATUS_TEXT` is one string per status ("Protection enabled" / "Protection disabled" / "Nothing to protect
  here"); the detail line and `SITE_STATUS_OFF_SESSION_DETAIL` are gone (the Whitelist page still tags session-only
  entries). In its place an information line ("Click to show what protections are active") opens `#activePanel`,
  which replaces the popup content while open (banner stays; × or Esc closes): one tab per group of
  `ACTIVE_LIST_GROUPS` (data/protections.js: Firewall, Scam, Tamper — `tabLabel` on the tab with the count, `title`
  on hover; tab bar styled as 3P Matrix's Protections page; arrow keys switch tabs) plus a Whitelist tab
  (`WHITELIST_TAB`: the sites from MSG_GET_WHITELIST, asked when the panel opens, at most `maxShown`, and "Edit the
  whitelist…"). A protection tab lists ALL its protections, grouped by start level (`ACTIVE_LIST_LEVELS`, owner
  2026-12-03: "On every site", level 3 "Domains on the much abused TLD list", level 4 "Top {count} most visited
  adult websites" — count = the adult list's size, filled in by the view model). Information only (owner
  2026-12-03): everything is shown alike, nothing dimmed per site; the tab shows its number of protections. Every protection is ONE line (owner):
  while the panel is open the popup is `--panel-w` (470 px) wide, so 3P Matrix's longest name (67 characters) fits —
  measured in Chrome with Inter, Segoe UI, Arial and DejaVu Sans: none of the 30 lines cut; an ellipsis is the guard. Protections by their `label` — the same short names as 3P
  Matrix (checked: SSS's labels and descriptions equal 3PM's) — with the `description` as hover text; settings that
  are no protection of their own (`ACTIVE_LIST_SKIP`: the scam master switch, the three tamper trigger ticks) are
  left out. `core/script-builder.js exemptOn()` (new): the exemption rule of the content-script registrations
  (safer regions, built-in exemptions) in one function, used by `runsOnLock`.

- **Browser-locker dialogs (3P Matrix 5.2.1 fix, same files):** `security/scam-guard-page.js` alert, confirm and
  prompt now share one closure and one press budget: up to `DIALOGS_PER_PRESS` (2) native dialogs per trusted
  pointerdown/keydown, no activation time limit; unasked dialogs stay blocked and loops still raise the sign. A blocked
  dialog shows a fixed "Popup blocked" notice in the top page (`security/scam-guard-bridge.js` dialog-notice part;
  frames relay via the service worker, `MSG_DIALOG_BLOCKED` → `MSG_SHOW_DIALOG_NOTICE`). The dialog part is
  3P Matrix's, byte-identical. Protection description updated.
- **Tamper tab lists every sign (owner 2026-12-03):** core/view-models.js adds a section after the tamper protections: all
  TAMPER_RULES rows from core/tamper-guard.js tamperView(), titled "Tamper detection heuristics look at", in place of
  the "Enable tamper detection" row (WATCH_TAMPER_SENSITIVE added to ACTIVE_LIST_SKIP) (most points first; now also `context`, as in 3P Matrix), the
  label (+ " — warns at once" for own-warning signs) with description + points (+ the context note) on hover; texts in
  data/protections.js ACTIVE_LIST_TAMPER_SIGNS. Tab count = all rows (3 protections + 29 signs). ui/popup.css: a tab's
  list scrolls past --panel-list-max (Chrome caps a popup at 600 px).
- **Firewall tab names the level blocks (owner 2026-12-03):** data/protections.js ACTIVE_LIST_LEVEL_RULES (level 3 and
  level 4 rows, label + hover text, kept in step with core/rule-builder.js levelRules) listed first under their level
  heading (core/view-models.js); tab count 14 → 16. Owner, same day: the adult level shows "All protections above,
  plus:" and one block row that also names blockWebAssembly (its own row hidden via ACTIVE_LIST_SKIP; the "cdn" allow
  now also covers WebAssembly: BEHAVIOUR — new DNR allow CDN_WASM_ALLOW (id 62, priority 1001 above the WebAssembly
  blocks, HTTPS + "cdn" host + .wasm path via CDN_WASM_REGEX, abused TLDs excluded) in the level-4 rules, and
  security/sec-no-wasm.js accepts a cross-origin module from a "cdn" host (allowedSource)). blockWasmDubious label →
  "Block 3P WebAssembly". BEHAVIOUR: blockWebsockets and blockWebtransport fromLevel HIGH → SMART (on abused-TLD
  domains too; still on adult sites). ACTIVE_LIST_ORDER_FIRST puts WebAssembly, WebSocket, WebTransport first in a
  level. 3P Matrix unchanged.
- **Adult list (3P Matrix 5.2.1, same file):** + stripchat.com, chaturbate.com, − xgroovy.tv (24 → 25); the level-4
  live video and chat may not work there (third-party hosts without "cdn" are blocked, and the WebSocket block lets a
  page open live connections only to its own address); the hover text explains CDN instead (owner).
- **Blocking = the panel (owner 2026-12-03, final):** data/constants.js SSS_EXTRA_BLOCKS { LEVEL_CODE_BLOCKS,
  WASM_OUTSIDE_SAFER, STATIC_HIGH_RISK } all false — core/rule-builder.js levelRules returns no level-3/4 code block,
  blockWasmDubious keeps only its abused-TLD rule, staticHighRiskHosts() and script-builder highRiskRegistrationsFor()
  return nothing. Adult level: AUTO_LEVEL_RULES ADULT → LEVEL.SMART (core/auto-levels.js ADULT_LEVEL, used by
  core/policy.js ruleGroups and core/script-builder.js), so adult sites = abused-TLD domains. WASM_DUBIOUS_TLD now also
  with blockAbusedTlds (every site). Panel: every site "Block 3P scripts, WebAssembly and frames from abused TLDs" +
  "Block 3P WebSocket and WebTransport from abused TLDs" (level row after BLOCK_ABUSED_TLDS); abused-TLD level lists
  only its extra protections; adult level one row "All protections above". Earlier same-day steps (WebSocket/WebTransport
  at level 3, the "cdn" WebAssembly allow CDN_WASM_ALLOW, the level-4 rows) are superseded: the cdn allow code stays
  but is unreachable (no level-4 group). Checked in Node: adult group rules = abused-TLD group rules, no duplicate ids.
  Then (owner): the adult sites keep their scam protection blockRedirectsDialogs — SSS_EXTRA_BLOCKS.STATIC_HIGH_RISK_KEEP
  ["blockRedirectsDialogs"]; core/rule-builder.js staticHalf(key) gates every static high-risk rule, so only
  HDR_HIGH_RISK_CSP_SANDBOX remains, in the adult group (checked in Node). Scam tab lists it under the adult heading.
- **Online-check timeout covers the body (owner review 2026-12-03):** core/online-checks.js fetchWithTimeout() cleared
  its timer when the headers arrived; res.json() (RDAP) and res.arrayBuffer() (DNS) then ran without a limit. It now
  takes a body reader (BODY_READER.JSON / .BINARY), reads a 2xx body inside the timer window and returns
  { ok, status, body }; the timer is cleared after the body. Scoring unchanged. Node test with a fake server that
  stalls after the headers: old code never settles, new code returns "unavailable / timeout" after RDAP_TIMEOUT_MS.
- **Session ids restored strictly (owner review 2026-12-03, defensive):** core/session-map.js restored tab/download ids
  with Number.parseInt, which reads "123abc" as 123 and "1.5" as 1. New parseSessionId(): only a whole non-negative
  decimal integer (data/constants.js SESSION_ID_PATTERN) that is a safe integer; anything else is skipped. The unused
  DECIMAL_RADIX import is gone from this module (other modules still use it). tools/test-session-map.mjs (3P Matrix
  complete-check; also run against Safe Surfing Sentinel, same file): passes; the old code restored "123abc" → 123.
- **Payment sweep (3P Matrix 5.2.1):** `data/builtin-domains.js` is 3P Matrix's file, byte-identical (PAYMENT 177 → 247).
- **blockRedirectsDialogs (3P Matrix 5.2.1, owner decision):** fromLevel SMART → HIGH — the frame sandbox now runs
  only in the adult-site group (LEVEL.HIGH), no longer on abused-TLD domains (LEVEL.SMART); the popup panel lists it
  under "Top {count} most visited adult websites" automatically (view-models groups by fromLevel). Group title in
  PROTECTION_GROUPS updated as in 3P Matrix.

**tools 2.0.0:** new `e2e-exfil-channels.mjs` (SSS copy of 3P Matrix's 5.2.1 browser test: 22 cases, run at SSS's
fixed level, control page `ui/popup.html`); `playwright` 1.47.2 added as a dev dependency, `npm run e2e:exfil`.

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
