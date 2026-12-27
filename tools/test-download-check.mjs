#!/usr/bin/env node
// ── tools/test-download-check.mjs ─────────────────────────────────────────────
// The download check (core/download-check.js), on its pure parts: which answers count as a download, the file name in
// the header, and when it warns. No browser, no network.
// Usage:  node --import tools/psl-node.mjs tools/test-download-check.mjs --extension .
// Exit:   0 = pass · 1 = failed · 2 = did not run
// ─────────────────────────────────────────────────────────────────────────────
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";

const EXIT = Object.freeze({ OK: 0, FAILED: 1, DID_NOT_RUN: 2 });
const arg = process.argv.indexOf("--extension");
if (arg === -1) { console.error("test-download-check: DID NOT RUN — --extension <folder>"); process.exit(EXIT.DID_NOT_RUN); }
const ROOT = resolve(process.argv[arg + 1]);
const D = await import(pathToFileURL(join(ROOT, "core/download-check.js")).href);

let failures = 0;
const check = (name, ok, got = "") => { if (!ok) { failures++; console.log("  FAIL", name, got); } };
const BIN = "application/octet-stream";
const answer = (url, type, name = null, request = "main_frame", statusCode = 200) => ({ url, type: request, statusCode,
  responseHeaders: [{ name: "Content-Type", value: type }, ...(name ? [{ name: "Content-Disposition", value: `attachment; filename="${name}"` }] : [])] });

// 1. the name in the header
for (const [value, want] of [
  ['attachment; filename="a b.pdf"', "a b.pdf"], ["attachment; filename=a.exe", "a.exe"], ["attachment", ""],
  ["attachment; filename=\"x.exe\"; filename*=UTF-8''na%C3%AFve.zip", "naïve.zip"], ['attachment; filename="..\\\\..\\\\x.exe"', "x.exe"],
  ['attachment; filename="q\\"uote.exe"', 'q"uote.exe'], ["attachment; filename*=UTF-8''bad%ZZ.exe", "bad%ZZ.exe"], [null, ""]
]) check(`name of ${value}`, D.filenameFromHeader(value) === want, D.filenameFromHeader(value));

// 2. what counts as a download of a risky kind
for (const [name, details, want] of [
  ["a page", answer("https://a.com/", "text/html; charset=utf-8"), false],
  ["a page whose address ends in .exe", answer("https://a.com/setup.exe", "text/html"), false],
  ["a script shown as text", answer("https://a.com/x.js", "text/javascript"), false],
  ["a shell script shown as text", answer("https://a.com/x.sh", "text/plain"), false],
  ["a PDF", answer("https://a.com/x.pdf", "application/pdf"), false],
  ["a saved PDF", answer("https://a.com/x", "application/pdf", "x.pdf"), false],
  ["a prefetched script", answer("https://a.com/x.js", "application/javascript", null, "other"), false],
  ["a feed", answer("https://a.com/feed", "application/atom+xml"), false],
  ["a program", answer("https://a.com/x.exe", BIN), true],
  ["a program called text", answer("https://a.com/x.exe", "text/plain"), true],
  ["a saved program", answer("https://a.com/get?id=1", BIN, "x.exe"), true],
  ["a redirect", answer("https://a.com/x.exe", BIN, null, "main_frame", 302), false]
]) check(`download: ${name}`, !!D.downloadOf(details) === want);

// 3. when it warns (Windows unless said otherwise)
const verdict = (details, context = {}) => D.judge(D.downloadOf(details), { os: "win", initiator: "https://www.nu.nl", ...context });
for (const [name, details, context, want] of [
  ["a normal program", answer("https://www.7-zip.org/a/7z2408-x64.exe", BIN), {}, false],
  ["a program from GitHub", answer("https://release-assets.githubusercontent.com/x/1", BIN, "tool.exe"), { hops: ["https://github.com/a/b/releases/download/v1/tool.exe"] }, false],
  ["a normal archive", answer("https://www.example.nl/photos.zip", "application/zip"), {}, false],
  ["a mail program's own update", answer("https://download.mozilla.org/x.msi", "application/x-msi"), {}, false],
  ["a maker's download page (no name in the link)", answer("https://www.example.nl/download.php?id=5", BIN, "setup.exe"), {}, false],
  ["the same through two sites", answer("https://cdn.example.com/get?f=9", BIN, "setup.exe"), { hops: ["https://www.example.nl/download"] }, false],
  ["invoice.pdf.exe", answer("https://www.example.nl/get", BIN, "invoice.pdf.exe"), {}, true],
  ["a zip that calls itself a PDF", answer("https://www.example.nl/get", "application/zip", "invoice.pdf"), {}, true],
  ["a program called an image", answer("https://www.example.nl/x.exe", "image/png", "x.exe"), {}, true],
  ["an archive that became a program", answer("https://www.example.nl/x.exe", BIN), { hops: ["https://www.example.nl/x.zip"] }, true],
  ["free address", answer("https://my-files.duckdns.org/x.exe", BIN), {}, true],
  ["number address and odd port", answer("http://203.0.113.9:8081/x.exe", BIN), {}, true],
  ["one small sign only (HTTP)", answer("http://www.example.nl/x.exe", BIN), {}, false],
  ["a Windows program on a Mac", answer("http://203.0.113.9:8081/x.exe", BIN), { os: "mac" }, false]
]) { const v = verdict(details, context); check(`warn: ${name}`, v.warn === want, JSON.stringify(v)); if (v.warn) check(`signs named: ${name}`, v.signs.length > 0); }

if (failures) { console.log(`test-download-check: ${failures} FAILED`); process.exit(EXIT.FAILED); }
console.log("test-download-check: ALL PASS");
