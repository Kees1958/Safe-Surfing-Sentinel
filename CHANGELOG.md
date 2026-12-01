# Safe Surfing Sentinel — changelog

(Started with 1.0.0. SSS is a zero-configuration offshoot of 3P Matrix — content firewall; shared
protection logic carries its own history in that project's own CHANGELOG.md / CHANGELOG_HISTORY.md.)

## 1.0.4
- **Fixed: "Always ignore on this site" (Tamper warning) and "Always ignore"/"Always allow" (Scam/Firewall
  warnings) had no visible effect** — the site was in fact silenced for that one kind of warning, but there
  was nowhere to see it, since the Whitelist page only ever showed the separate, all-protections-off
  whitelist. The warning pages' own text also wrongly pointed at a "Protections page, Allow list tab" that
  SSS has never had.
- **The Whitelist page now shows these sites too**, tagged "From a warning" — hover the tag for what it
  means: only that one warning is silenced there, every other protection still runs on that site. Removing
  the row removes it completely, the same as any other entry.
- Updated the Tamper and Scam/Firewall warning pages' own explanatory text to match.

## 1.0.3
- **New protection: "Block invisible sign-in forms from triggering your password manager"** (Scam protection
  tab) — ported from 3P Matrix 5.2.0. A page can no longer make a hidden password or card field grab focus
  to open your password manager's fill menu and wait for one click. The block is silent: the page isn't
  interrupted.
- **"Block ClickFix-style clipboard hijacking scams" now also stops a crypto wallet-address swap** — a page
  can no longer silently replace a wallet address you copied with a different one of the same kind before it
  reaches the clipboard. Your own copy is kept, and a warning page explains what happened.
- **New tamper signs** (Tamper protection tab, on closely watched pages):
  - Script added after a payment or sign-in form (20 points): a script from an unrelated site added only
    after a password or card field is already on the page.
  - Script or destination with a newly registered domain (40 points if very young, 20 if recent): looked up
    only once something else was already found on that page, so a clean page never pays for the lookup.
- **Existing tamper signs now catch more:**
  - Script from a suspicious domain now also covers hosts whose name is made only of generic "helper" words
    (cdn, cookie, stats, gtm and the like — e.g. `cdn-cookie.com`), unless they're on the built-in or
    popular-sites list.
  - Hidden password or card field now also catches forms made almost invisible (opacity 0.001), not just
    fully transparent ones; a field that is merely not shown at all (the hidden fields sign-in pages keep for
    password managers) only starts the closer watching and is no longer a finding by itself.
- **Fixed: a known sign-in service's own helper scripts (Google/Microsoft/Apple/Yahoo and their registered
  domains, including Microsoft-login-routed company services) no longer trip the "suspicious script" or
  "late script" signs** — they now count as the page's own site, the same way the page's own domain always
  did.
- **Fixed: a page where every tamper finding only says "something changed," with no destination or evidence
  of its own, can no longer reach the Suspicious threshold by itself** — context alone is no longer enough to
  warn; something concrete has to back it up.
- Refreshed the generated abused-TLD reference list (HaGeZi).

## 1.0.2
- **Two domain-list hard blocks are now risk-score signals only, not outright blocks** — same redesign as
  3P Matrix 5.1.10: a domain being on a reputation list says something about a shared platform, not about
  this specific request, so it no longer blocks outright; it still feeds the site-visit risk score.
- **Fixed: an unusual-port block also caught :80 and :8080**, which are common and no longer meant to be
  flagged (:443 and :8443 are the two "usual" explicit ports).
- **Protection wording updated to match** the above.
- **Store listing updated** with a dedicated skimming/tamper-protection description (fake payment overlays
  and hijacked password fields on banking and payment pages).

## 1.0.1
- **Dark mode fixed:** the UI now follows the browser/OS colour scheme (`prefers-color-scheme`) instead of
  assuming light mode; native form controls were rendering with light-mode assumptions because
  `color-scheme` wasn't declared. Every themed colour token re-checked against WCAG AA contrast.
- **Programming-principles audit** run against the shared 3P-Matrix-lite / uBlock-Stripped-Dynamic basis;
  issues found were batched into this release rather than shipped piecemeal.

## 1.0.0
- **First release.** A zero-configuration offshoot of 3P Matrix — content firewall: firewall, download
  protection, scam guard and tamper guard all run with no settings to get wrong; the only thing exposed in
  the options page is a single whitelist.
- Toolbar icon alone shows status (mint = protected, orange = something found, grey = off/whitelisted) — no
  badge text or blocked-count number.
- Default safer-regions TLD whitelist derived from the browser's own languages.
