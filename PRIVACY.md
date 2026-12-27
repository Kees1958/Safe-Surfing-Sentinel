# Privacy Policy — Safe Surfing Sentinel

*Plain-language policy. Last updated: 2026-12-08 (version 2.2.0).*

## The short version

Safe Surfing Sentinel (SSS) does not collect, store, or sell any of your
data. There is no company server behind this extension receiving
anything from it. Almost everything happens locally, inside your own
browser. The only things that ever leave your device are the domain
name of a site that already looks suspicious (to check it with public
security services) and, once a day, the name of your operating system
(to check whether a browser update is waiting) — see below.

## What SSS looks at, and where that information goes

To decide whether a site is safe, SSS looks at things like:

- the web address (URL/host) of the page you're on or about to visit,
- the third-party domains a page tries to load scripts or trackers from,
- signals on the page that look like tampering, scams, or phishing,
- the name, kind and address of a program, script or archive you download
  (never what is in it).

This first check happens **on your device**, against lists bundled
inside the extension itself (see `THIRD_PARTY_LICENSES.md` for where
those lists come from). Nothing from it is sent anywhere — not to us,
not for "analytics," not for anything.

## The online checks

The suspicious-site warning makes no online checks. Only when tamper
protection finds that a page sends something you typed (a password,
card number, IBAN or recovery phrase) to another site, or loads a
suspicious script from one, SSS asks public services about **that other
site's domain name** (for example `example.com`). Never the full
address, the page content, or anything you typed.

- **Domain age:** the domain name is looked up at `rdap.org`, the public
  registration directory, to see how recently it was registered.
- **Security DNS** (only when something you typed was sent there): the
  domain name is looked up at two security DNS services, Control D and
  DNS4EU, to see whether they block it.

Sites on the built-in whitelist, and the own address of a well-known
hosting platform, are never looked up.

The answers are kept in memory for a few hours, so the same domain is
not asked about again, and are gone when the browser closes.

Once a day SSS also asks Google's public Chrome version list
(`versionhistory.googleapis.com`) which Chrome version is current for
your operating system. Only the platform name (such as "win64" or
"mac") is sent, nothing about you or your browsing. This is what lets
SSS tell you when a browser security update is waiting.

These services receive your IP address, as any website you visit does.
SSS sends no cookies or sign-in data with these requests.

## What SSS stores, and where

The only thing SSS saves is your own whitelist (the sites you've chosen
to exempt) and a small amount of housekeeping state (such as "this site
was auto-elevated this session"). This is stored using Chrome's own
`storage.local`, which lives only on your device and is never
transmitted anywhere by SSS. You can see, edit, export, or delete it at
any time from the whitelist page, and removing the extension removes it.

## What SSS does **not** do

- It does not keep a history of the sites you visit. By design, nothing
  about your browsing is logged or retained beyond the current check —
  see the "no history" rule in the extension's own source comments.
- It does not use analytics, telemetry, or crash reporting. Its only
  background request is the daily browser-version check described above.
- It does not share, sell, or disclose data to anyone, because it does
  not collect any to begin with.
- It does not require you to create an account, sign in, or provide any
  personal information.

## Why SSS needs the browser permissions it asks for

See `store/CWS-PERMISSIONS.md` in this repository for a plain-language,
permission-by-permission explanation of what each one is used for and
why. None of them are used to collect or transmit personal data.

## Changes to this policy

If this policy changes, the updated version will be published at this
same location in the GitHub repository, with the date above updated.

## Contact

Questions about this policy can be raised as a GitHub issue on this
repository.
