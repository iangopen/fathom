# Security

Fathom is a static quiz app on GitHub Pages: no server, no accounts, and
nothing a player enters leaves their browser (progress is kept in
localStorage on their own device).

## Reporting a problem

Please report security problems **privately** through GitHub:
**Security → Report a vulnerability** on
[iangopen/fathom](https://github.com/iangopen/fathom/security/advisories/new).
Please don't open a public issue for a security problem. If that button is
not there, open an issue titled "Security contact request" with no details,
and the maintainer will reply with a private way to send them.

Useful things to include: what you found, the steps to reproduce it, and the
page or file involved. You should get a reply within a week.

## Scope

In scope: the site at https://iangopen.github.io/fathom/, this repository,
its CI/deploy workflow and its dependencies. Out of scope: GitHub Pages
itself, and the Google Fonts and Wikimedia Commons sites the app links to.

The last security review is in [docs/security-2026-12.md](docs/security-2026-12.md).
