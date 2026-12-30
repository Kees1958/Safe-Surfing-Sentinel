#!/usr/bin/env node
// ── test-every-site-rules.mjs ─────────────────────────────────────────────────
// Unit test (owner 2026-12-04) for the "on every site" protections, against the real core/rule-builder.js and
// core/rule-matcher.js: every row's DNR rule in the level-2 and level-3 groups; the built-in whitelist applied at
// levels 2 and 3 (BUILTIN_EXEMPT_LEVELS); Web Bundles on every site; no WebAssembly rule; the exfiltration blocks to
// abused TLDs / suspicious domains match only requests that SEND data (method) and open the right site warning.
// Fault-verified: fails with the request-method check removed (3) and with the old whitelist levels 3–4 (10).
//
// Usage:  node test-every-site-rules.mjs [--extension <folder>]
// Exit:   0 = all pass · 1 = a case failed · 2 = did not run
// ─────────────────────────────────────────────────────────────────────────────
import { existsSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { defaultRoots } from "./repo-layout.mjs";
const EXIT = Object.freeze({ OK: 0, FAILED: 1, DID_NOT_RUN: 2 });
function argOf(name) { const i = process.argv.indexOf(`--${name}`); return i === -1 ? null : process.argv[i + 1]; }
const ROOT = resolve(argOf("extension") || defaultRoots(dirname(fileURLToPath(import.meta.url))).extension);
if (!existsSync(join(ROOT, "manifest.json"))) { console.error(`test-every-site-rules: DID NOT RUN — not an extension folder: ${ROOT}`); process.exit(EXIT.DID_NOT_RUN); }
function imp(p) { return import(pathToFileURL(`${ROOT}/${p}`).href); }
globalThis.chrome = { storage: { onChanged: { addListener() {} }, local: {}, session: {} }, runtime: { getURL: (p) => p } };
const C = await imp("data/constants.js");
const { normalizeState } = await imp("data/state-storage.js");
const { buildDynamicRules } = await imp("core/rule-builder.js");
const { compileRules, matchOutcome } = await imp("core/rule-matcher.js");
const { exfilChannelForRule } = await imp("data/exfil-channels.js");
const { BUILTIN_ALL } = await imp("data/builtin-domains.js");
const { SPAM_TLDS, SPAM_TLD_EXCEPTIONS } = await imp("data/spam-tlds.js");
const { SCAM_HOST_DOMAINS } = await imp("data/scam-host-list.js");
let failed = 0;
function eq(n, a, b) { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"} ${n}${ok ? "" : ` got ${JSON.stringify(a)} want ${JSON.stringify(b)}`}`); }
const tld = SPAM_TLDS.find((t) => !t.includes(".") && !SPAM_TLD_EXCEPTIONS.some((e) => e.endsWith(t)));
const ABUSED = `x.bad.${tld}`, SUSP = `login.${SCAM_HOST_DOMAINS[0]}`, PAGE = "https://www.news.example/";
const WL = BUILTIN_ALL[0];
const { ruleGroups } = await imp("core/policy.js");
const state = normalizeState({});
eq("whitelist levels are 2 and 3", C.BUILTIN_EXEMPT_LEVELS, [C.LEVEL.MILD, C.LEVEL.SMART]);
const rules = buildDynamicRules(state, { cdnRegexSupported: true });
const groups = ruleGroups(state).filter((g) => g.level >= C.LEVEL.MILD);
eq("SSS runs a level-2 group and a level-3 group", [...new Set(groups.map((g) => g.level))].sort(), [C.LEVEL.MILD, C.LEVEL.SMART]);
const id = C.RULE_LOCAL_ID;
for (const g of groups) {
  const own = rules.filter((r) => Math.floor(r.id / C.GROUP_ID_STRIDE) === g.index);
  function one(local) { return own.find((r) => r.id % C.GROUP_ID_STRIDE === local); }
  for (const [name, local] of [["abused code", id.SPAM_TLD_BLOCK], ["abused live", id.SPAM_TLD_LIVE], ["susp code", id.SUSP_DOMAIN_CODE],
                               ["susp live", id.SUSP_DOMAIN_LIVE], ["exfil tld", id.EXFIL_ABUSED_TLD], ["exfil susp", id.EXFIL_SUSP_DOMAIN], ["web bundles", id.WEBBUNDLE], ["http", id.HTTP_3P]]) {
    const r = one(local);
    eq(`group ${g.index} (L${g.level}) ${name}: present`, !!r, true);
    if (r) eq(`group ${g.index} (L${g.level}) ${name}: whitelist applied`, (r.condition.excludedRequestDomains || []).includes(WL), true);
  }
  const bot = one(id.EXFIL_TELEGRAM_BOT);
  eq(`group ${g.index} bots: whitelisted pages exempt`, (bot.condition.excludedInitiatorDomains || []).includes(WL), true);
  const wb = one(id.WEBBUNDLE);
  eq(`group ${g.index} web bundles: every site (no third-party condition)`, wb && wb.condition.domainType, undefined);
}
eq("no WebAssembly rule", rules.some((r) => JSON.stringify(r.condition).includes("wasm")), false);
const compiled = compileRules(rules);
function req(url, type, method, page = PAGE) { return matchOutcome(compiled, { url, type, initiator: page, method, tabId: 1 }, new URL(page).hostname); }
const post = req(`https://${ABUSED}/c`, "xmlhttprequest", "POST");
eq("POST to an abused TLD → its exfil rule", post.ruleId % C.GROUP_ID_STRIDE, id.EXFIL_ABUSED_TLD);
eq("…opens the abused-TLD warning", exfilChannelForRule(post.ruleId, C.GROUP_ID_STRIDE)?.id, "abusedTld");
eq("GET from an abused TLD not blocked", req(`https://${ABUSED}/c`, "xmlhttprequest", "GET").action, null);
eq("request without a method is never an exfil match", req(`https://${ABUSED}/c`, "xmlhttprequest", undefined).action, null);
eq("beacon to a suspicious domain → its warning", exfilChannelForRule(req(`https://${SUSP}/p.php`, "ping", "POST").ruleId, C.GROUP_ID_STRIDE)?.id, "suspiciousDomain");
const sc = req(`https://${SUSP}/kit.js`, "script", "GET");
eq("script from a suspicious domain blocked, no warning", [sc.action, exfilChannelForRule(sc.ruleId, C.GROUP_ID_STRIDE)], ["block", null]);
eq("WebSocket to a suspicious domain blocked", req(`wss://${SUSP}/ws`, "websocket", "GET").action, "block");
eq("WebSocket to an abused TLD blocked", req(`wss://${ABUSED}/ws`, "websocket", "GET").action, "block");
eq("a page posting to its own site is not blocked", req(`https://${SUSP}/p.php`, "xmlhttprequest", "POST", `https://${SUSP}/`).action, null);
eq("a whitelisted host is not blocked by the exfil rule", req(`https://${WL}/c`, "xmlhttprequest", "POST").action, null);
// (2.4.1) The device header must never name the user's own computer: that is left to Chrome's question (owner 2026-12-25).
// "local-network-access" is the older alias for both, so it is not allowed either.
const ppFeatures = Object.values(C.PP_VALUE).join(", ").split(",").map((f) => f.trim().split("=")[0]);
eq("Permissions-Policy: own computer left to Chrome", ppFeatures.filter((f) => ["loopback-network", "local-network-access"].includes(f)), []);
eq("Permissions-Policy: router, printer, NAS refused", ppFeatures.includes("local-network"), true);
console.log(failed ? `test-every-site-rules: ${failed} FAILED` : "test-every-site-rules: ALL PASS");
process.exit(failed ? EXIT.FAILED : EXIT.OK);
