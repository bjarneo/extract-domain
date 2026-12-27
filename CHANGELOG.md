# Changelog

All notable changes to this project will be documented in this file.

## [5.1.0] - 2026-12-27

### Security

- Fix URL host-spoofing / userinfo-with-colon bypass where crafted URLs such as `http://example.com:80@evil.com/`, `https://example.com:pass@evil.com/`, backslash-delimited hosts (`https://evil.com\@example.com/`), or dotless hosts (`http://2130706433/www.example.com/`) returned a domain from the userinfo or path instead of the real host that browsers, `fetch`, and `new URL()` connect to.
  - Credit: Muhammad Suharto (owleaf), GitHub [@Konzin](https://github.com/Konzin) for reporting the userinfo-with-colon bypass.

### Changed

- Rewrote host extraction as a single-pass parser matching `new URL()` host resolution (~3x faster).
- Bundled the Public Suffix List directly into the package (`public-suffix-list.js`, loaded on first use), removing the `psl` peer dependency. Added `npm run update-psl` to refresh the list.
- Always return a `Promise` when `{ tld: true }` is passed.

### Fixed

- Support domains with a path and no scheme, e.g. `mother.com/q/s` (#32).
- Return the host rather than the full URL when the host contains no dot (e.g. `http://localhost:8080/www.example.com` returns `localhost`).
- Write the build output to the file referenced by `package.json`.

## [5.0.2] - 2024-04-09

### Fixed

- Fix package `exports` map in `package.json`.

## [5.0.1] - 2024-04-09

### Fixed

- Set default `main` export in `package.json`.

## [5.0.0] - 2024-04-09

### Changed

- **Breaking:** Bundle and publish as ESM only (#33).
