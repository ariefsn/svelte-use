# Contributing

Thanks for helping out! Bug fixes, docs corrections and new composables are all welcome. For a new composable or a larger change, please [open an issue](https://github.com/ariefsn/svelte-use/issues) first so we can agree on the API. Looking for something to build? See the [roadmap](ROADMAP.md).

## Setup

You need [Bun](https://bun.sh) and Node.js. Fork the repo, clone your fork, then:

```sh
bun install
bunx playwright install chromium # the composable tests run in a real browser
bun run dev                      # docs site with live demos
```

## Before you open a pull request

```sh
bun run format        # fix formatting, Markdown included
bun run lint          # Prettier, ESLint and the $effect check
bun run check         # types
bun run test:coverage # tests, with an 80% coverage minimum
```

CI runs `lint`, `check` and `test:coverage` on every pull request. For a docs-only change, `format` and `lint` are usually enough locally.

## Code conventions

- **Runes only.** No stores, and no runtime dependencies.
- **SSR-safe.** Calling a composable on the server must not throw or touch browser globals.
- **Clean up after yourself.** Remove listeners, timers and observers when the component is destroyed.
- **File names.** Files that use runes end in `.svelte.ts`, and are imported as `.svelte.js`.
- **Named exports only.**
- **Precise types.** Prefer generics over `any` and `unknown`.
- **Short comments.** Two lines at most, explaining why. The full API docs live in `src/docs/pages.ts`.
- **Careful with `$effect`.** Don't read and write the same state in an effect body (`count++`), because it triggers itself. Wrap it in `untrack` if you need to.

## Adding a composable

1. Add `useThing.svelte.ts` and `useThing.svelte.test.ts` in the matching `src/lib/` folder.
2. Export it, and its option types, from `src/lib/index.ts`.
3. If it uses browser APIs, add it to `src/lib/ssr-safety.test.ts`.
4. Document it in `src/docs/pages.ts` and list it in `src/docs/sidebar.ts`. If you are unsure about the `since` version, ask in the pull request.
5. Add a demo in `src/routes/docs/[slug]/demos/` and register it in `demoMap` in `src/routes/docs/[slug]/+page.svelte`.
6. Add a row to the matching table in `README.md`.

The tests in `src/docs/coverage.test.ts` fail if a listed composable is missing its export, docs page, demo or README row.

## Pull requests

- Keep each pull request to one topic.
- Add a test that fails without your change when you fix a bug.
- Use [Conventional Commits](https://www.conventionalcommits.org), for example `fix(useDraggable): keep touch drags alive` or `docs: fix the useInterval example`.
- Leave the version in `package.json` alone. Maintainers bump it at release time.
