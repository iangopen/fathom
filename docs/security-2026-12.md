# Security review — December 2026

Date: 2026-12-19. Scope: dependency supply chain, CI/deploy pipeline, repo and
full git history, client code that reads stored data and external links,
in-page hosting headers, service worker and manifest, GitHub repository
settings. App behaviour, styling and data unchanged except where a fix needed it.

Baseline (before any change): Node v25.8.2 on macOS, `npm test` 18 files /
1171 tests passing, `npm run build` clean.
After: 19 files / 1184 tests passing (13 new in `storageHostile.test.tsx`),
build and `tsc --noEmit` clean.

"Who acts" is **repo** (fixed or fixable in this repository) or **owner**
(a GitHub setting for the repository owner).

## Summary

| ID | Severity | Area | Finding | Status | Who acts |
|----|----------|------|---------|--------|----------|
| S-01 | high (dev-only) | Dependencies | 9 dev-toolchain advisories, incl. vite ≤6.4.5 (critical), undici, browserslist (high) | fixed | repo |
| S-02 | info | Dependencies | Majors behind (vite 8, TS 7, Tailwind 4, plugin-react 6, lucide 1.x) | open, by design (F-13) | repo, later sessions |
| S-03 | info | Supply chain | Install scripts: esbuild, fsevents only; every lockfile entry from registry.npmjs.org with integrity | ok | — |
| S-04 | info | Secrets | gitleaks: no secrets in tree or full history | ok | — |
| S-05 | medium | CI | Workflow-wide `contents: write`; actions pinned by tag | fixed | repo |
| S-06 | low | CI | CI on Node 22 (F-14) | fixed (Node 24) | repo |
| S-07 | low | Client | Stored ledger with a `__proto__` key replaced the ledger object's prototype; impossible counts accepted | fixed | repo |
| S-08 | info | Client | No `dangerouslySetInnerHTML`/`innerHTML`/`eval`/`new Function`/`document.write`/`javascript:`; all 6 `_blank` links carry `rel="noopener noreferrer"` | ok | — |
| S-09 | medium | Hosting | No CSP or referrer policy | fixed (meta tags) | repo |
| S-10 | low | Hosting | CSP keeps `style-src 'unsafe-inline'`; `frame-ancestors` can't be set by a meta tag (no clickjacking protection possible on Pages) | open, accepted | — |
| S-11 | info | Service worker | Scoped to /fathom/, caches nothing, skipWaiting + clients.claim | ok (offline rewrite is F-02) | — |
| S-12 | low | Repo | Local origin pointed at the old account (F-20) | fixed | repo |
| S-13 | low | Repo | No Dependabot version updates, no SECURITY.md | fixed | repo |
| S-14 | medium | Settings | No branch protection or ruleset on main | open | owner |
| S-15 | low | Settings | Dependabot security updates off; CodeQL not configured; private vulnerability reporting off; "require SHA pinning" off | open | owner |

## Details

### S-01 · Dependencies — npm audit
Before: `npm audit` reported 9 vulnerabilities (1 low, 5 moderate, 2 high, 1 critical):

| Package | Severity | Direct? | Ships to browsers? | Fix |
|---|---|---|---|---|
| vite ≤6.4.5 | critical | direct (dev) | no: dev server / build only | 6.4.6, in range |
| undici | high | transitive (jsdom) | no: tests | in range |
| browserslist | high | transitive (build) | no | in range |
| vitest, @vitest/mocker | moderate | direct/transitive (dev) | no | 4.1.12, in range |
| baseline-browser-mapping, postcss-selector-parser, semver | moderate | transitive (build) | no | in range |
| @babel/core | low | transitive (plugin-react) | no | in range |

`npm audit --omit=dev` was 0 before and after; the browser bundle only holds
react, react-dom and lucide-react. `npm audit fix` (no `--force`) changed only
package-lock.json. After: `found 0 vulnerabilities`, both full and
`--omit=dev`. OSV batch query (api.osv.dev) of all 284 lockfile packages after
the fix: 0 with known vulnerabilities. Commit 3f26e0e.

### S-02 · Majors behind
`npm outdated`: @vitejs/plugin-react 5.2→6, typescript 5.8→7, tailwindcss
3.4.17→4 (pinned on purpose), vite 6.4→8, lucide-react 0.554→1.x. React 19.2.6→19.3.1
is in range but was not bumped (no advisory; it would change shipped code).
Left for dedicated sessions, and Dependabot ignores these majors.

### S-03 · Supply chain
- `hasInstallScript`: esbuild@0.25.12 (downloads its platform binary from npm) and
  fsevents@2.3.3 (macOS optional). Both expected.
- All 284 entries resolve to `https://registry.npmjs.org/` and carry an `integrity` hash.
- Direct dependencies are the well-known packages (react, react-dom, lucide-react,
  vite, vitest, jsdom, Testing Library, axe-core, gh-pages, postcss, tailwindcss,
  typescript, plugin-react). No typosquat-like names. gh-pages is the least
  active of them but still maintained (6.3.x).

### S-04 · Secrets
gitleaks 8.28.0 (release binary), redacted mode:
- `gitleaks git . --log-opts="--all"`: 151 commits scanned, ~10.2 MB, **no leaks found**.
- `gitleaks dir .`: ~1.5 MB, **no leaks found**.
- The 7 historical versions of `.claude/settings.local.json` (f2bd48a … c588140)
  had 0 lines matching token/key/secret/password/ghp_/sk- (only an npm/npx
  permission allowlist, as CLAUDE.md said).

### S-05 · CI permissions and pinning (fixed, 523a29c)
Before: one job with workflow-wide `permissions: contents: write`, actions on
tags `@v7`, npm cache restored in the same job that pushed to gh-pages.
After:
- Top level `permissions: contents: read`. A separate `deploy` job (`needs: build`,
  main only) alone gets `contents: write`, under the `pages` concurrency group.
- `actions/checkout@3d3c42e… # v7.0.1`, `actions/setup-node@8fccf15… # v7.2.0`,
  both `persist-credentials: false`.
- The deploy job uses no npm cache: it installs fresh from the lockfile, so a
  poisoned cache entry can't reach the job that holds the write token.
- No `pull_request_target`, no `${{ github.event.* }}` in run steps. The only
  expressions in `run:` come through `env:` (`GITHUB_TOKEN`).

### S-06 · Node 24
CI `node-version: 24`, `.nvmrc` 24, `engines` still `>=22`.

### S-07 · Stored-data hardening (fixed)
Every `JSON.parse` of localStorage goes through `readJSON` in `src/lib/storage.ts`,
which is wrapped in try/catch and falls back. Prefs read only named keys and are
safe. `coerce()` in progress.ts copied every key of `items`/`cats`. JSON.parse
makes `__proto__` an own key, and assigning it onto `{}` replaced that object's
prototype (local, not global, pollution). Negative or correct>answered counts
were accepted too. Now unsafe keys (`__proto__`, `constructor`, `prototype`) are
skipped and only tallies `recordAnswer` could have written are kept (safe
integers, 0 ≤ correct ≤ answered, finite `last`).
`storageHostile.test.tsx` renders the app in jsdom under 10 hostile values (broken
JSON, wrong types, prototype keys, huge or negative numbers) and pins the
ledger and prefs behaviour. Two of its tests failed before the fix.

### S-09 · Content-Security-Policy (fixed)
Added to index.html (the one authorized change) as meta tags:

```
default-src 'self'; script-src 'self' 'sha256-PCqH5948CIm+4OK7LrwUyjz39pYk9VhEjMaJ3mMyfOA=';
style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com;
img-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; media-src 'none';
object-src 'none'; frame-src 'none'; base-uri 'self'; form-action 'none'
```
plus `<meta name="referrer" content="no-referrer">`.
- The sha256 is the `@vitejs/plugin-react` dev refresh preamble; without it
  `npm run dev` breaks. It allows only that exact script, and the production
  build has no inline script. A plugin-react upgrade may change the preamble,
  and then dev needs the new hash (prod is unaffected).
- Photos are bundled files (no `data:`), sounds are synthesised with WebAudio,
  and the app makes no fetches, so img/connect/media need nothing more.
- Verified on `npm run preview` in Chrome with a `securitypolicyviolation`
  listener: 0 violations across the hub (all 4 webfonts loaded, SW controlling),
  a photo question (anchor photo loaded), a lights question with Describe open,
  a compass practice answer, Settings and About. Deliberate tests: an injected
  inline `<script>` did not run (`script-src-elem inline`), `eval` threw
  EvalError (`script-src eval`), a cross-origin image was refused (`img-src`).
  The dev server also loads under the CSP (refresh preamble ran).

### S-10 · Accepted CSP limits
`style-src 'unsafe-inline'` stays because ChartFrame renders its stylesheet as
an inline `<style>`. A hash would break on every CSS edit, and style injection
can't run script. `frame-ancestors`, HSTS and other response headers can't be
set by meta, and GitHub Pages can't send custom headers.

### S-11 · Service worker and manifest (report only)
`sw.js` is registered with `scope: './'` resolved against the document base,
so its scope is `/fathom/`. It has a pass-through `fetch` handler and no Cache
API use, so nothing (sensitive or otherwise) is cached and it can't serve stale
code. `skipWaiting` + `clients.claim` take over at once. Registration is
production-only. The manifest uses relative `start_url`/`scope` (`.`). The
offline rewrite (F-02) will need a versioned cache and an update path.

### S-12, S-13 · Repo hygiene
`origin` is now `https://github.com/iangopen/fathom.git`. Added
`.github/dependabot.yml` (npm + github-actions, weekly, minor/patch grouped;
majors ignored for vite, typescript, @vitejs/plugin-react; tailwindcss ignored
entirely because it is pinned on purpose) and `SECURITY.md`.

### S-14, S-15 · GitHub settings (owner)
Checked with `gh api` on 2026-12-19. See the list at the end of the session summary
and below.

| Setting | Current | Recommendation |
|---|---|---|
| Dependabot alerts | on | keep |
| Dependabot security updates | off | turn on |
| Secret scanning | on | keep |
| Push protection | on | keep |
| Secret scanning non-provider patterns / validity checks | off | optional, turn on |
| Code scanning (CodeQL default setup) | not configured | turn on default setup (JS/TS + actions) |
| Private vulnerability reporting | off | turn on (SECURITY.md points at it) |
| Branch protection / rulesets on main | none | add a ruleset: block force pushes and deletion, require the CI `build` check |
| Actions: allowed actions | all | "GitHub-owned and verified" (only actions/* are used) |
| Actions: require SHA pinning | off | turn on (workflow already complies) |
| Default workflow token permissions | read | keep |
| Pages source | gh-pages branch, legacy build | keep |
| Pages enforce HTTPS | on | keep |
