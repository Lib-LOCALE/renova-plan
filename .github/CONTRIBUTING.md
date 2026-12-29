# Contributing to RenovaPlan

Thanks for your interest in RenovaPlan. Issues and pull requests are welcome in English or French.

## Prerequisites

- Node.js 22+
- Rust 1.97+ (only required for the desktop Tauri shell)
- [Tauri 2 prerequisites](https://v2.tauri.app/start/prerequisites/) for your OS

## Local setup

```bash
npm ci
npm run dev       # interface only in the browser
npx tauri dev     # full desktop app with hot reload
```

## Checks before opening a pull request

```bash
npm run check     # svelte-check type checking
npm test          # Vitest unit tests
npm run build     # production frontend bundle
npm run test:e2e  # Playwright end-to-end tests
```

If you changed anything under `src-tauri/`:

```bash
cd src-tauri
cargo fmt --check
cargo clippy --locked -- -D warnings
```

## Conventions

- Keep pull requests focused on a single topic.
- Update `src/lib/state/news.ts` when a change affects users directly.
- Never commit personal project files (`.renova`), keys or secrets.
- Product scope and visual guidelines (in French): [PRODUCT.md](../PRODUCT.md) and [DESIGN.md](../DESIGN.md).
