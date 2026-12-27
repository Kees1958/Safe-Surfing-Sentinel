// ── core/download-check.js ────────────────────────────────────────────────────
// Next version (owner 2026-12-24) — "Warn when a download does not add up": a file that disguises itself, a kind of
// file that differs from what the website says or that changes on the way, a link that jumps through several sites, a
// source on the suspicious lists. Warns only: nothing is paused, stopped or deleted. No scores shown, no online check.
//
// Without the "downloads" permission: the website's ANSWER is judged (webRequest.onHeadersReceived) — its redirects,
// the kind of file it names and the file name. Known limits: a file the page makes itself (blob:, data:) has no answer
// to judge; a name given only by the page's own "download" attribute is not seen; what is inside the file is not known.
//
// Public interface:
//   onAnswer(details, loadState) — webRequest.onHeadersReceived body (types DOWNLOAD_CHECK.REQUEST_TYPES)
//   downloadOf(details)          — pure: { url, filename, mime, size, classified } when this answer is a risky kind of
//                                  file that the browser will save, else null
//   judge(download, context)     — pure: { warn, hardFact, signs: [source] }; context = { hops, initiator, os }
//   filenameFromHeader(value)    — pure: the name in a Content-Disposition header, or ""
//
// Decision: the shared points rule (lib WarnPolicy): one hard fact, or 2 points. The kind of file alone never warns.
// State owned: _hops, requestId → addresses the request was redirected from; in memory only. An entry goes when the
// final answer comes; guards: HOPS_MAX per request, REQUESTS_MAX requests (oldest out: one that never got an answer).
// ─────────────────────────────────────────────────────────────────────────────

import { LOG_PREFIX } from "../data/constants.js";
import { DOWNLOAD_CHECK, DOWNLOAD_SIGN_TEXT } from "../data/download-signs.js";
import { PROTECTION_KEY } from "../data/protections.js";
import { ALLOW_CATEGORY } from "../data/allow-categories.js";
import { BUILTIN_ALL } from "../data/builtin-domains.js";
import { effectiveLevel, isProtectionActive, isAllowedFor } from "./policy.js";
import { distinctSites } from "./redirect-chain.js";
import { userOs } from "./user-os.js";
import { showDownloadWarning } from "./download-warnings.js";
import { parseHttpUrl, registeredDomain, isInDomainList } from "../util/domain.js";
import { UrlUtils } from "../lib/downloadsentinel/util/UrlUtils.js";
import { AbusedTlds } from "../lib/downloadsentinel/util/AbusedTlds.js";
import { DangerousMimes } from "../lib/downloadsentinel/util/DangerousMimes.js";
import { DeviceVendorHosts } from "../lib/downloadsentinel/util/DeviceVendorHosts.js";
import { FilenameAnalysis } from "../lib/downloadsentinel/util/FilenameAnalysis.js";
import { HostList } from "../lib/downloadsentinel/util/HostList.js";
import { RiskyHostingSites } from "../lib/downloadsentinel/util/RiskyHostingSites.js";
import { SuspiciousDomains } from "../lib/downloadsentinel/util/SuspiciousDomains.js";
import { MimeCheck } from "../lib/downloadsentinel/protection/MimeCheck.js";
import { ScoringEngineV2 } from "../lib/downloadsentinel/protection/ScoringEngineV2.js";
import { SketchyUrlCheck } from "../lib/downloadsentinel/protection/SketchyUrlCheck.js";
import { StagingCheck } from "../lib/downloadsentinel/protection/StagingCheck.js";
import { WarnPolicy } from "../lib/downloadsentinel/protection/WarnPolicy.js";

const HTTP_OK = 200, HTTP_REDIRECT_FROM = 300, HTTP_REDIRECT_TO = 399;
const ATTACHMENT_RE = /^\s*attachment\b/i;
const NAME_EXTENDED_RE = /;\s*filename\*\s*=\s*"?[\w!#$&+^`{}~.-]*'[^']*'([^;"\s]+)/i;   // filename*=UTF-8''name.pdf
const NAME_QUOTED_RE = /;\s*filename\s*=\s*"((?:\\.|[^"\\])*)"/i;                            // filename="name.pdf"
const NAME_BARE_RE = /;\s*filename\s*=\s*([^;"]+)/i;                                         // filename=name.pdf
const ESCAPED_CHAR_RE = /\\(.)/g;
const FOLDER_RE = /^.*[\\/]/;                                                                // a name never has a folder

const _hops = new Map();

// ── What the website answered ────────────────────────────────────────────────
function headerOf(details, name) {
  const h = (details.responseHeaders || []).find((x) => x.name.toLowerCase() === name);
  return h && typeof h.value === "string" ? h.value : "";
}

function decoded(text) { try { return decodeURIComponent(text); } catch { return text; } }

export function filenameFromHeader(value) {
  const text = String(value || "");
  const [, extended = ""] = NAME_EXTENDED_RE.exec(text) || [];  // wins over the plain one, as in Chrome
  const [, plain = ""] = NAME_QUOTED_RE.exec(text) || NAME_BARE_RE.exec(text) || [];
  const name = decoded(extended || plain.replace(ESCAPED_CHAR_RE, "$1"));
  return name.trim().replace(FOLDER_RE, "").slice(-DOWNLOAD_CHECK.NAME_CHARS_MAX);   // the end tells the kind of file
}

// Will the browser save this answer, or show / use it?
function isSaved(type, mime, attachment, classified) {
  if (attachment) return true;
  if (mime === DOWNLOAD_CHECK.UNSURE_TYPE) return classified.isDangerous && !classified.isScript;   // "text" that is a program
  if (mime === "") return type !== DOWNLOAD_CHECK.LINK_TYPE || classified.isDangerous;
  return !DOWNLOAD_CHECK.SHOWN_TYPES_RE.test(mime);
}

export function downloadOf(details) {
  if (details.statusCode !== HTTP_OK || details.url.length > DOWNLOAD_CHECK.ADDRESS_CHARS_MAX) return null;
  const mime = DangerousMimes.normalize(headerOf(details, "content-type"));
  const disposition = headerOf(details, "content-disposition");
  const attachment = ATTACHMENT_RE.test(disposition);
  if (!attachment && mime !== DOWNLOAD_CHECK.UNSURE_TYPE && DOWNLOAD_CHECK.SHOWN_TYPES_RE.test(mime)) return null;   // the usual page: done
  const filename = filenameFromHeader(disposition) || FilenameAnalysis.extractFilenameFromUrl(details.url) || "";
  const classified = FilenameAnalysis.classifyDownload(details.url, "", filename, mime);
  if (!classified || !isSaved(details.type, mime, attachment, classified)) return null;
  return { url: details.url, filename, mime, size: Number(headerOf(details, "content-length")) || 0, classified };
}

// ── Does it add up? ──────────────────────────────────────────────────────────
// The worse (higher) of the first and the last address of the link, per list.
function worst(addresses, lookup) {
  return addresses.map(lookup).filter(Boolean).sort((a, b) => (b.score || 0) - (a.score || 0))[0] || null;
}

// Only a kind that CHANGED (.zip in the link, .exe in the answer). A server page (download.php?id=5) or a link without a
// kind is how many makers deliver, and the website names the file openly in its answer: no sign here.
function changedKind(firstExt, ext) {
  const signal = FilenameAnalysis.getObfuscationSignal(firstExt, ext);
  return signal && signal.fromCategory !== "none" ? signal : null;
}

// A device maker's own address (a NAS at home) is on no list for this check.
function onList(list, hosts) {
  return worst(hosts, (h) => (DeviceVendorHosts.isVendorHost(h) ? null : list.lookup(h)));
}

export function judge(download, { hops = [], initiator = null, os = null } = {}) {
  const { url, filename, mime, size, classified } = download;
  const first = hops[0] || url;
  const addresses = first === url ? [url] : [url, first];
  const host = UrlUtils.getHostname(url);
  const ext = classified.ext || classified.visibleExt || "";
  const hosts = addresses.map((a) => UrlUtils.getHostname(a));
  const firstExt = FilenameAnalysis.getRawExt(FilenameAnalysis.extractFilenameFromUrl(first));
  const lureKind = classified.isScript ? "script" : classified.isUnknownBinary ? FilenameAnalysis.FILE_TYPE.EXECUTABLE : classified.fileType;
  const result = ScoringEngineV2.evaluateHostReputation({
    rdap: null,                                                // no online checks
    domainHit: onList(SuspiciousDomains, hosts),
    hostListHit: onList(HostList, hosts),
    tldHit: worst(hosts, (h) => AbusedTlds.lookup(h, UrlUtils.getRegisteredDomain(h))),
    sketchyUrl: worst(addresses, (a) => SketchyUrlCheck.check(a)),
    stagingKeywords: StagingCheck.checkKeywords({ finalUrl: url, originalUrl: first, filename,
                                                  registeredDomain: UrlUtils.getRegisteredDomain(host), fileCategory: lureKind }),
    mimeResult: MimeCheck.checkMime(ext, mime),
    sizeResult: MimeCheck.checkSize(size),
    riskyHosting: RiskyHostingSites.lookup(host),
    obfuscation: changedKind(firstExt, classified.ext),
    doubleExt: FilenameAnalysis.getDoubleExtension(filename),
    url, originalUrl: first, fileType: classified.fileType, isUnknownBinary: classified.isUnknownBinary,
    filename, referrer: initiator, totalBytes: size, ext, os, mime,
    redirectSites: distinctSites([...hops, url])
  });
  const entries = ScoringEngineV2.hostVerdict(result, true)?.breakdown || [];
  const decision = WarnPolicy.downloadDecision({ entries, notRunnableNotice: false });
  const signs = entries.filter((e) => (e.score ?? 0) < 0 && !e.explained && DOWNLOAD_SIGN_TEXT[e.source]).map((e) => e.source);
  return { warn: decision.warn, hardFact: decision.hardFact, signs: [...new Set(signs)] };
}

// ── The listener ─────────────────────────────────────────────────────────────
function rememberHop(details) {
  const hops = _hops.get(details.requestId) || [];
  if (hops.length < DOWNLOAD_CHECK.HOPS_MAX) hops.push(details.url);
  _hops.set(details.requestId, hops);
  while (_hops.size > DOWNLOAD_CHECK.REQUESTS_MAX) _hops.delete(_hops.keys().next().value);   // guard: oldest out
}

function takeHops(requestId) {
  const hops = _hops.get(requestId) || [];
  _hops.delete(requestId);                                     // released with the final answer
  return hops;
}

// Not for a site you allowed or that is on the built-in list — the file's own site or the page it was started from.
function isTrusted(state, address) {
  const p = parseHttpUrl(String(address || ""));
  if (!p) return false;
  return isInDomainList(p.host, BUILTIN_ALL) || isAllowedFor(state, ALLOW_CATEGORY.SCAM, p.host)
    || !isProtectionActive(state, PROTECTION_KEY.WARN_ODD_DOWNLOADS, effectiveLevel(state, p));
}

export async function onAnswer(details, loadState) {
  if (details.statusCode >= HTTP_REDIRECT_FROM && details.statusCode <= HTTP_REDIRECT_TO) { rememberHop(details); return; }
  const hops = takeHops(details.requestId);
  const download = downloadOf(details);                        // cheap: most answers are pages and stop here
  if (!download) return;
  try {
    const [state, os] = await Promise.all([loadState(), userOs()]);
    if (isTrusted(state, download.url) || isTrusted(state, details.initiator)) return;
    const verdict = judge(download, { hops, initiator: details.initiator || null, os });
    if (!verdict.warn) return;
    const p = parseHttpUrl(download.url);
    await showDownloadWarning({ site: registeredDomain(p.host), host: p.host, filename: download.filename,
                                hardFact: verdict.hardFact, signs: verdict.signs });
  } catch (e) {
    console.error(LOG_PREFIX, "download check:", e);
  }
}
