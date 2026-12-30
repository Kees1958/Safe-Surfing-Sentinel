# Safe Surfing Sentinel — changelog

(Started with 1.0.0. SSS is a zero-configuration offshoot of 3P Matrix — content firewall; shared
protection logic carries its own history in that project's own CHANGELOG.md / CHANGELOG_HISTORY.md.)

## 2.4.1

**Your own computer**: on sites where access to Bluetooth, USB and similar devices is blocked, contact with a program on your own computer was still refused without asking. Now Chrome asks you there too. Your router, printer and other devices at home stay protected.

## 2.4.0

**New: a warning when a download does not add up** — a file that hides what it is ("invoice.pdf.exe"), or several odd things together. It only warns: the download is not stopped, and nothing is sent anywhere.

**Fewer false alarms from the site check**: the pages websites use to check that you are human, and links inside the same website or from a known sign-in or payment service, no longer count as signs of a hacked site.

**Hidden code**: the block no longer changes how websites run their own code, so fewer sites break. Pages with "login" or ".aspx" in the address are left alone.

**Your own computer**: contact with a program on your own computer (company sign-in, signature apps) is left to Chrome, which asks you. Your router, printer and other devices at home stay protected.

**Lists**: .me counts as a common ending, .info no longer; two Microsoft addresses for OneDrive and SharePoint added.

## 2.3.0

**The suspicious-site warning is simpler and more accurate.** It judges the web page only (files are not its job), and it shows the reasons, not a score.

**New warning reasons**: a brand name on a much-abused domain ending (rabobank-veilig.click), a page opened from a Joomla, Drupal or Magento system folder, and a link you opened from a chat or webmail page.

**Fewer false alarms**: your own NAS or router address (synology.me and similar) and its usual ports no longer count against a site. The much-abused domain endings now come from one list (HaGeZi, with its exceptions); on its own such an ending only counts at the stricter levels.

**No more online checks for the site warning**: domain age and the DNS filter only ran after the warning was already decided. Tamper protection still uses them, as before. Without a warning, the toolbar icon stays plain.

**Lists release 2026.12.09.**

**Smaller and leaner**: SSS now uses Chrome's own public suffix list (new permission "publicSuffix", no install warning) instead of shipping a copy.

## 2.2.2

**Fake password fields: a text field made to look like a password field now counts as one.**

**Warns when you enter a wallet recovery phrase on a website.**

**Lists release 2026.12.08-5**: the recovery-phrase word list.

**Scam protection has three switches**: "Enable scam protection", "Warn before you share sensitive information" and "Warn about suspicious sites and links". Each covers the protections listed under it, blocks before warnings. If scam protection was off, all three stay off.

**Blocks the double-click trick**: a click on a page that just came to the front, while the mouse never moved, is ignored with a short notice.

**A card number pasted into a message box is no longer mistaken for a backup code.**

## 2.2.1

**ClickFix protection blocks more commands.** More command shapes only malware uses are now blocked when a page tries to put them on your clipboard: a downloader started through the Program Compatibility Assistant (pcalua), a saved password plus a scheduled task in one line, cmd started quietly, cmd /c downloading a program with curl or running a batch file from %TEMP%, base64 handed to cmd or run with Invoke-Command, a download run by the Windows Script Host, a PowerShell or shell comment posing as a "verification" step, a whole HTML page with its own clipboard script, base64 decoded inside $(echo …) or by openssl straight into a shell or AppleScript, netcat reverse shells and Python one-liners that download. PowerShell with its script policy switched off, irm … | iex, and a download to /tmp followed by another command are blocked only when the page also shows ClickFix instructions (real install guides use them too).

## 2.2.0

**Tamper protection notes when another site's script reads your password, card number or IBAN.**

**Suspicious pages are checked once for the traces of known attacks.**

**Both new checks skip sites on the built-in whitelist.**

**Form data sent to a site your DNS check blocks** (owner 2026-12-07, design doc claude/3p-matrix-design-form-data-dns-check.md): when Tamper protection sees a typed password, card number, IBAN or recovery phrase sent to another site, that site is checked once against the security DNS service you chose in Options. If the service blocks it, the warning gets a new sign, "Receiver blocked by DNS check" (High on its own, Critical together with the sent data). The first warning never waits for the answer; "clean" or "no answer" adds nothing. Only the site's name goes to your chosen DNS service, nothing is stored.

**Lists release 2026.12.08-4**: new list of known-attack signs; fresh upstream lists (HaGeZi, Public Suffix List, popular sites); the built-in whitelist only got new comments.

**Lists release 2026.12.04-4** (Shared_Extension_Utilities, owner-approved review for 3P Matrix 6.0.0): abused-TLD scores 27 → 38 and risky platforms 48 → 50 — these only feed the site rating; nothing more is blocked.

**ClickFix protection closes three copy routes** (owner 2026-12-07, as 3P Matrix, found by testing in Chrome 158). A command was still copied when the page's own copy listener filled the clipboard, when a hidden text field was selected and copied, or when the copy ran inside a small blank frame the page made. All three are blocked now (the clipboard keeps what it had) and open the red warning. The text is also normalised before it is checked, so escape characters (p^o^w^e^r^s^h^e^l^l), invisible characters and look-alike letters no longer hide a command. New command patterns: cmd started through %COMSPEC% or running another command's output (for /f), programs fetched from WebDAV or raw-IP network paths, reverse shells (/dev/tcp), PowerShell built from character codes or reordered pieces, hiding the console window, switching off Defender scanning, decoded base64 run at once, and a command followed by a "verify you are human" comment. Scam protection now also runs in blank same-site frames.

**Three new signs for "Warn when opening a site that looks suspicious"** (owner 2026-12-07):
- A page opened from the system folders of a WordPress site (/wp-includes/, /wp-content/…, .html pages in /wp-admin/, /.well-known/) — where phishing kits on hacked sites live. Strong: warns on its own at every level. Pictures and files there are not pages and do not count; Chrome's "change password" address is exempt.
- An odd domain name: very long, five or more hyphens, "--" outside punycode, or an underscore. A small sign: it only adds up with others.
- Reached through redirects across four or more different sites (server redirects and script redirects). A small sign, same rule. Sign-in and payment providers on the built-in whitelist are not counted, and nothing is stored: the chain lives in memory for the open tab only.

**Changes shared with 3P Matrix** (owner 2026-12-07):
- **Plain-HTTP block narrowed to scripts and frames**: the row is now "Block 3P scripts and frames sent over plain, unencrypted HTTP". Chrome does the rest itself: on an HTTPS page it blocks or upgrades plain-HTTP requests, and from Chrome 154 it asks before opening a public site without HTTPS. Code and frames from other sites over plain HTTP are still blocked, also on a plain-HTTP page you chose to open. Safe Surfing Sentinel now needs Chrome 154 or newer (was 120).
- **"Block sites from registering a fake payment handler" removed**: Chrome no longer lets a page do this. In Chrome 158 a page's payment manager offers only a hint text and a delegation setting; a payment handler is installed only inside Chrome's own payment window, which this protection never touched. Known payment providers' own pages stay exempt from Scam protection, as before.
- **"Go back" on the browser-locker warning goes back**: it walks back past the scam site to the page you came from, as the other red warnings do, instead of opening a new tab. Chrome's back button skips history entries a page added without a click, and so does this walk (tested in Chrome 158). A new tab opens only when the tab has no earlier website. While "Go back" walks past a site, the page-scam and data-sending warnings no longer reopen on a page passed on the way (the blocks themselves stay).

**Safer regions follow your country, not your continent** (owner 2026-12-04). The automatic country codes are now: your country (the one in your browser language, e.g. English (Ireland) → .ie); its neighbouring countries that speak your language or one its speakers read (Germany → Austria, Switzerland, Belgium, Luxembourg; Czechia → Slovakia); the mother country for a few languages (Brazil → Portugal, Ireland → UK); and .eu only when your country is in the EU. A browser language without a country (plain "Portuguese", "Spanish (Latin America)") uses the country of your computer's time zone when that country speaks it, otherwise a fixed list. Before, every country on your continent that spoke your language was added, and every EU language added .eu. New list `data/country-geo.js` (borders from GeoNames, CC BY 4.0; time zones from the IANA tz database) — lists release 2026.12.04-3. Your own added and removed TLDs are kept.

**Suspicious-domains list now blocks every listed host** (lists release 2026.12.04-2, Shared_Extension_Utilities 6e9fe4a). The list was made from the rating table, which leaves out hosts that are already rated elsewhere — so 22 hosts were rated but never blocked: the 15 free dynamic-DNS services (duckdns.org, ddns.net, hopto.org, zapto.org, …), file-sharing hosts (transfer.sh, sendspace.com, bayfiles.com, paste.ee, glitch.me) and two test hosts. They are blocked now (3P scripts, frames, WebSocket/WebTransport, data sent). Owner decision: 9 big website hosts that many normal sites use (github.io, raw.githubusercontent.com, pages.dev, vercel.app, netlify.app, web.app, onrender.com, surge.sh, sourceforge.net) stay rated only, never blocked. 3341 → 3363 domains. The site check scores exactly as before: a host the risky-platforms or risky-hosting table already rates is scored by that table only (core/site-scorer.js — the same no-double-counting rule as the rating table; checked on all 6734 hosts and subdomains).

## 2.1.0

**Never runs with an old service worker** (owner 2026-12-04): the popup compares the manifest version on disk with the version the service worker started with, and reloads the extension when they differ (`ui/stale-worker.js`). That happens when an unpacked folder is overwritten with a new version without pressing reload on chrome://extensions.

**Same protections, same names and same order as 3P Matrix and 3D Matrix** (owner 2026-12-04). On every site, first what a page loads, then the data it sends out:
- Block pages from reaching your local network
- Block Web Bundles (bundled resources that hide code) — on every site, also the site's own Web Bundles
- Block 3P requests sent over plain, unencrypted HTTP
- Block 3P requests to raw IPs or odd ports
- Block 3P scripts and frames from abused TLDs
- Block 3P WebSocket and WebTransport from abused TLDs
- **New:** Block 3P scripts and frames from suspicious domains
- **New:** Block 3P WebSocket and WebTransport from suspicious domains
- **New:** Block exfiltrating (phishing) data to abused TLDs
- **New:** Block exfiltrating (phishing) data to suspicious domains
- Block exfiltrating (phishing) data to messaging bots

"Suspicious domains" is the list Safe Surfing Sentinel already used for its risk score: free hosting and dynamic-DNS services abused for phishing (HaGeZi DynDNS and Badware Hoster) and known suspicious sites (Kees1958). "Exfiltrating" means a page *sending* data there (a form in a frame, an upload, a beacon); reading from those sites is not blocked. When data is stopped, the red site warning explains it — the same as for messaging bots. Not covered: a form the page itself submits to another site (to Chrome that is a page visit).

**The built-in whitelist is applied to prevent website breakage at levels 2 and 3** — to all of the protections above, and never at levels 4 and 5.

**WebAssembly is no longer blocked.** Chrome only recognises a WebAssembly file by its name (.wasm), so a renamed file got through anyway, and WebAssembly is always loaded by a script — which the script blocks above already stop. "Block 3P scripts, WebAssembly and frames from abused TLDs" is now "Block 3P scripts and frames from abused TLDs".

**Data lists now come from Shared_Extension_Utilities** (owner 2026-12-04), the one place where the lists of Safe Surfing Sentinel, 3P Matrix, DownloadSentinel and 3D Matrix are made. They are the same lists 3P Matrix uses, so a few are newer than in 2.0.0: the high-risk site list (25 sites), the top-sites list, the Public Suffix List and the risky-platforms scores. The download-check code that Safe Surfing Sentinel never used was removed (13 files), and with it the full host-risk table: the suspicious-domains list it needs is still there.

## 2.0.0
A major user-interface overhaul (owner 2026-12-03), plus the tamper-protection work ported from 3P Matrix 5.2.1.

**New look, same family as Download Sentinel**
- **The popup now looks like Download Sentinel's:** a banner with the logo and name — mint when the site is protected, orange when something was found, grey when off — a switch row and a full-width WHITELIST button.
- **The switch works the same way as in Download Sentinel:** on = protected (knob on the right, green), off = this site is on your whitelist (knob on the left, grey). It used to be the other way round.
- **The popup now just says "Protection enabled" or "Protection disabled".** The technical line under it ("Standard protection", "Extra strict: …") is gone.
- **New: "Click to show what protections are active"** opens a panel with tabs like 3P Matrix's Protections page: Firewall, Scam and Tamper — the protections by the same short names as 3P Matrix (hover over one for what it does), grouped by where they apply: on every site, on domains on the much abused TLD list, and on the most visited adult websites — and Whitelist, the sites you switched off, with a link to edit them. On the Tamper tab, "Enable tamper detection" is replaced by "Tamper detection heuristics look at" and the full list of signs it looks for (29), most serious first; hover over one for what it means and how many points it counts. A long list scrolls inside the panel. The Firewall tab says plainly what applies where: on every site, on domains on the much abused TLD list (every site plus extra protections), and on the adult websites ("All protections above").
- **Warnings now sit on a dark grey background**, the same in light and dark theme and the same as Download Sentinel's.
- **Choose light or dark:** new "Appearance" on the Whitelist page — Follow browser (the default), Light or Dark. Every Safe Surfing Sentinel window follows it at once.

**Adult site list updated:** the live-cam sites Stripchat and Chaturbate were added and xgroovy.tv (a second domain of xgroovy.com, which stays) was removed — the top 25 most visited adult websites now.

**Fixed: a site's own "Are you sure?" was answered Cancel without being shown** (reported on 3P Matrix: logging out of a pharmacy site did nothing)
- "Block browser-locker scams" silenced every alert, confirm and prompt, so a logout, delete or "discard changes?" confirmation was cancelled silently. Now a popup you ask for with a click or key press is shown — up to two per press, with no time limit (a site that asks after a slow reply still gets its popup). Popups nobody asked for (on page load, from a timer on an untouched page) stay blocked, and a scam loop started by one click gets at most two popups before the red warning page. New safety net: when a popup is blocked, a short notice at the top of the page says so ("Popup blocked — click the button again if you expected one"); it never shows the page's own popup text.

**Fixed: online checks could wait without a time limit.** The domain-age check and the DNS checks stopped their time limit as soon as a server started answering. A server that then stalled kept the check waiting. The time limit now runs until the whole answer has arrived (same scoring as before).

**More payment providers recognised** (user report: a pharmacy paying through LCL's Sherlock's)
- 70 payment services were added to the built-in list of trusted payment providers. Their payment pages, card fields and pay-later checkouts now load at every level where the built-in list applies, and the protections that skip known payment providers also skip them now. They cover France (Sherlock's, Mercanet, Axepta, Sogenactif, Monetico, Systempay, PayZen, Scellius, Up2pay, Payline, Alma), Switzerland (Datatrans, Saferpay), the Nordics (Nexi Checkout, Paytrail, Svea, Qliro), the rest of the EU (Viva Wallet, Barion, SimplePay, Paysera, Montonio, Autopay, PAYCOMET, Addon Payments, ifthenpay, easypay), the UK (Clearpay, ePDQ, Paysafe, SumUp), the US (Afterpay, Sezzle, Zip, Venmo, NMI, USAePay, Spreedly, VGS), Australia and New Zealand (Eway, SecurePay, PayWay, Pin Payments, Windcave, POLi) and South America (Mercado Pago in more countries, dLocal, EBANX, PayU Latam, Kushki, Culqi, Niubiz, Izipay, Wompi, ePayco, Pagar.me, iugu, Rede, Flow, Khipu, Payway/Decidir).

**Simpler protection on adult websites and abused-TLD domains** (owner decision)
- SSS now blocks exactly what the popup's Firewall tab lists. Adult websites get the protections of every site plus those of domains on the much abused TLD list — nothing more. The extra blocks they had (all 3P scripts and frames except "cdn" hosts, 3P WebSocket, WebTransport and WebAssembly from any site, and extra page headers) are gone, and abused-TLD domains no longer block every 3P script and frame. 3P scripts, frames, WebAssembly, WebSocket and WebTransport from abused TLDs stay blocked on every site (WebAssembly from abused TLDs is new on every site).

**Changed: "Block redirects and dialogs from frames" now only on the top 25 most visited adult websites** (was also on domains on the much abused TLD list)
- It locked every embedded frame, which could break a bank's 3-D Secure check or a payment provider's frame that has to send you back to the shop. Chrome itself already stops a frame from another site sending the page elsewhere without your click, and unwanted popups from frames are handled by "Block browser-locker scams" everywhere.

**Tamper protection sees more ways your data can be sent out** (on closely watched pages, as before — it warns, it never blocks)
- **Data sent as binary or as a file** (not as text) is now recognised: a password, card number, IBAN or recovery phrase in it still gives "… copied to another site".
- **Direct browser-to-browser connections (WebRTC)** — a way card skimmers have hidden what they send — are now watched like other connections. The warning names the other side's address, or says "direct connection (WebRTC)".
- **New blank frames and windows** a page opens itself no longer give it untouched, unwatched ways to send data: tamper protection now also runs inside them.
- **New sign: "Data handed to background code" (40 points)** — a password, card number, IBAN or recovery phrase you typed passed to code running in the background (a worker), where it could be sent on unseen.
- **Disguised copies** are recognised: written backwards or in hex, and a card number encoded in base64.
- **Sending by opening a window, changing the page address, or submitting a form by script** is now checked too. Your own clicks on links and buttons are judged by the existing password-form and form-changed checks, as before.
- Still not recognisable (stated plainly): data split into pieces or encrypted, and data passed to a frame of another site.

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
