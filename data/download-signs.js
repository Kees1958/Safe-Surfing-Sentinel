// ── data/download-signs.js ────────────────────────────────────────────────────
// Next version (owner 2026-12-24) — the texts and settings of the download check (core/download-check.js) and its
// warning window (core/download-warnings.js, ui/download-warning.*). One place for every word and number of it.
//
// DOWNLOAD_SIGN_TEXT: one short, plain line per sign of the shared engine (ScoringEngineV2 breakdown `source`). A sign
// without a line here is not shown (the base value "FileType" and the explanation-only signs).
// ─────────────────────────────────────────────────────────────────────────────

export const DOWNLOAD_SIGN_TEXT = Object.freeze({
  // the file hides what it is
  DoubleExtension:       "The name pretends to be a document or picture, but it is a program.",
  PaddedDoubleExtension: "The name has many spaces, so that you do not see that it is a program.",
  RloObfuscation:        "The name uses a hidden character that turns part of it around.",
  MimeCheck:             "The name says one kind of file, the website says another.",
  Obfuscation:           "The kind of file changed on the way.",
  ExtensionlessBinary:   "A large file without a file type, from a site where anyone can put files.",
  // the source imitates another one
  LookalikeDomain:       "The address looks like that of a well-known site, but is another one.",
  PlatformBrand:         "A brand name on a site where anyone can make a page.",
  WwwDomain:             "The address only pretends to start with “www.”.",
  UrlCredentials:        "The link hides its real address behind a name before an @ sign.",
  // the source
  DomainList:            "The file comes from a free address that scammers often use.",
  HostList:              "The file comes from an address that scammers often use.",
  TldList:               "The address has an ending that is often abused.",
  RiskyHosting:          "The file comes from a site where anyone can put files.",
  IpAddressCheck:        "The file comes from a bare number address, without a name.",
  NonStandardPort:       "The file comes from an unusual port.",
  // the way it came
  MessageOrigin:         "The link was opened from a chat or webmail page.",
  RedirectChain:         "The link jumped through several sites.",
  ProtocolCheck:         "The file comes over a connection that is not secure (HTTP).",
  ProtocolDowngrade:     "The link went from a secure to an insecure connection.",
  UrlShortener:          "The link was a short link that hides where it goes.",
  SketchyUrl:            "The address looks odd for a download.",
  StagingKeywords:       "The name or address has words that scammers often use.",
});

export const DOWNLOAD_CHECK = Object.freeze({
  // The requests a download can come from: a link (main_frame), a frame, and a link with the "download" attribute (other).
  // Proved in Chromium 159 (2026-12-27): all of these are seen; a file the page makes itself (blob:) is not.
  REQUEST_TYPES: Object.freeze(["main_frame", "sub_frame", "other"]),
  LINK_TYPE: "other",
  // What the browser shows or uses itself instead of saving it — no download, unless the server says "attachment".
  SHOWN_TYPES_RE: /^(?:text\/|image\/|audio\/|video\/|font\/|multipart\/|application\/(?:pdf|json|javascript|ecmascript|xml|wasm|signed-exchange|[\w.-]+\+(?:xml|json))$)/,
  UNSURE_TYPE: "text/plain",                        // some servers say this for any file: a program name then decides
  NAME_CHARS_MAX: 255,                              // guard: longest file name kept
  ADDRESS_CHARS_MAX: 4096,                          // guard: longest address checked
  HOPS_MAX: 20,                                     // guard: redirect hops kept per request
  REQUESTS_MAX: 100                                 // guard: redirected requests followed at the same time
});

export const DOWNLOAD_WARNING = Object.freeze({
  PAGE: "ui/download-warning.html",
  ID_PARAM: "w",                                    // its query parameter: the warning id (read from the sender's URL)
  WINDOW: Object.freeze({ width: 680, height: 640 }),
  OPEN_MAX: 3                                       // guard: a page cannot flood the screen with warnings
});
