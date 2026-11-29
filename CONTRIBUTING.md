# Contributing to PulseTrack

Thanks for helping. PulseTrack keeps everyone's workout history in their own browser, so the main rule is: **don't lose or corrupt stored data.**

## Setup

```bash
npm ci
npm run dev
```

Use Node 22 or 24 LTS (see `.nvmrc`) and npm.

## Before opening a pull request

```bash
npm test
npm run lint
npm run build
```

All three run in CI and must pass.

- Keep changes focused; one feature or fix per PR.
- Put calculations in `src/lib` and cover them with a test in `tests/`.
- If you change what is stored in `localStorage`, keep old data loading (add defaults, don't rename keys) and say in the PR how you checked it.
- Update `README.md` for user-visible changes.

Architecture, data model and conventions are documented in [AGENTS.md](AGENTS.md).

Report bugs and ideas through [GitHub Issues](https://github.com/hadabalazs/PulseTrack/issues).
