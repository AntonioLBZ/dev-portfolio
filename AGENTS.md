<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Commands

pnpm only. Pin dependencies exactly (no `^`): pnpm 11 ignores `save-exact` in `.npmrc`, so strip it after `pnpm add` or use `pnpm add -E`.

```bash
pnpm dev            # dev server on :3000
pnpm build          # production build (Turbopack, type-checks), static export into out/
pnpm start          # serves out/ with Wrangler (run pnpm build first)
pnpm lint           # ESLint (eslint-config-next + eslint-config-prettier)
pnpm lint:fix       # ESLint --fix, then prettier --write .
pnpm lint:css       # Stylelint on **/*.scss
pnpm lint:css:fix
```

- There are no tests, CI or git hooks.
- `next build` fails on type errors but does **not** lint (`next lint` was removed in Next 16). Run `pnpm lint` and `pnpm lint:css` manually.
- Type-check only: `npx next typegen && npx tsc --noEmit` (`typegen` generates route types such as `PageProps`/`LayoutProps`).

## Architecture

- `@/*` resolves to the **repo root** (no `src/`).
- Routes (`app/`, no i18n): `/` (one-page home built from `components/sections/*`), `/projects/[slug]` (static, `generateStaticParams`, `dynamicParams = false`).
- Content lives in JSON and is read **only** through `lib/content.ts` getters:
    - `content/cv.json` (typed by `types/cv.ts`) → profile, experience, education, skills… `getProfile()` only exposes city and country from `address`. The repo is public: never add private data (phone, birth date, street address). A certification may carry an optional `credentialUrl` (shown as "Ver credencial" next to `credentialId` when expanded).
    - `content/projects.json` (typed by `types/project.ts`) → projects. `placeholder: true` marks example entries; `cover` is optional (a gradient from `accent` is generated otherwise); images live in `public/projects/<slug>.webp`, 4:3 (1440×1080) like the card and anchored at the top (the detail page is 16:9 and crops the bottom).
- Static export (`output: 'export'`) served as Cloudflare Workers static assets (`wrangler.jsonc`, deploys from GitHub): no server runtime, so no route handlers, proxy, server actions or `next/image` optimization (`images.unoptimized`), and `next start` does not work.
- Server components by default; only the disc navigation, the water, the scroll wrappers, `components/ui/expandable.tsx` and `components/ui/webgl-notice.tsx` are `'use client'`.

## Design

The site is a compact disc under water: the disc is the navigation and its light is the selector. Dark blues with sky blue, one family (Encode Sans: expanded and light for headings, via the `heading` mixin). Avoid what the previous design had: italic accent words in titles, numbered or uppercase labels, mono type, marquees and fade-in reveals on every section.

- `components/layout/disc-nav.tsx`: section index on the rim. From `lg` up it is always visible: on the home it opens in full view (`--undocked`) and docks on the left as the page scrolls. Below `lg` it slides in from the menu button. `lib/nav.ts` sets the sections; keep the order of `app/page.tsx`.
- `components/layout/disc.tsx` + `lib/motion/disc-shader.ts`: the disc. The surface spins, the light doesn't: its wedge points at the active (or hovered/focused) section.
- `components/motion/water.tsx` + `lib/motion/water-shader.ts`: fixed canvas behind the page (`z-index: -1`). `body` has no background so it shows through (`html` paints it).
- `lib/motion/shader.ts`: shared WebGL2 setup. Without WebGL2 both canvases get `data-fallback` and are drawn with CSS gradients, and the hero shows `WebGLNotice` (dismissible, remembered in `localStorage`).
- `--disc`, `--disc-x`, `--disc-shift` and `--rail` (left edge of the content) in `styles/_tokens.scss` size the whole layout.

## Motion

- GSAP is only the ticker and utils (`@/lib/motion/gsap`); it also drives Lenis.
- `lib/motion/playback.ts`: play/pause state of the disc and the water, toggled from the hub of the disc.
- Never repaint rotating text: the print on the disc has its own layer (`will-change: transform`) and only its `transform` changes. Repainting it at a new angle every frame leaks a glyph cache entry each time in Chromium, and the tab freezes when it runs out of file descriptors (about two minutes at 240 Hz). To check for leaks, watch the number of `/proc/<renderer pid>/fd` in a real Wayland window: headless doesn't reproduce it.
- Shaders are capped at about 60 fps, whatever the refresh rate.
- `components/motion/smooth-scroll.tsx`: root Lenis, `anchors: true` (plain `<a href="#id">` scrolls smoothly).
- `components/motion/route-scroll.tsx`: Lenis keeps its own scroll state, which Next and the browser don't reset on navigation. It scrolls to the top on new routes and restores the saved position on back/forward. `stopInertiaOnNavigate` cuts in-flight inertia on link clicks.
- `components/ui/expandable.tsx` (`ExpandableGroup` + `ExpandableItem`): rows with details revealed on mouse hover, tap or Enter/Space, one open per group. Used in the education section; an item without `details` renders as a plain row.
- Every animation has a reduced-motion branch: still shaders, disc always docked. Animate only `transform`/`opacity`.
- Route transitions: each page is wrapped in `<ViewTransition enter="page" exit="page" default="none">` and the project cover morphs between card and detail page (`share="morph"`). The water and the navigation stay live. CSS in `styles/_base.scss`; `view-transition-name` must be set there (`data-transition`), because CSS Modules renames it.

## Accessibility (WCAG 2.2 AA)

- External links use `components/ui/external-link.tsx` (target/rel, decorative arrow, visually hidden "se abre en una pestaña nueva"), never a bare `target="_blank"`.
- `components/layout/skip-link.tsx` targets `<main id="contenido" tabIndex={-1}>`. `components/layout/anchor-focus.tsx` focuses the target of in-page `#hash` links (and `/#id` after a route change), because Lenis scrolls but leaves focus behind. Sections get `tabindex="-1"` on demand; their ring is suppressed in `anchor-focus.scss`.
- Disc navigation: arrows/Home/End move between sections and the active one has `aria-current`. While the mobile menu is open `main`, `footer` and `data-skip-link` are `inert` (add new fixed or floating UI to that list), Tab cycles inside the header and Escape closes it, returning focus to the toggle.
- Anything that moves by itself for more than 5s needs a pause control (WCAG 2.2.2): the hub of the disc. Static is the default CSS; motion is added only inside `@media (prefers-reduced-motion: no-preference)`.
- Contrast: keep text colours at 4.5:1 on `--color-bg` (3:1 for large text). The water adds light behind the text: keep it faint.
- Expandable details also dismiss with Escape (hover and keyboard); their +/× icon shows on touch devices and on `:focus-visible`.
- There are no a11y tests: audit with axe-core (WCAG 2.2 AA tags) in Chrome on the home, a project page and the open mobile menu.

## SCSS

- `styles/_tokens.scss`: all design tokens as CSS custom properties (`--color-*`, `--font-*`, `--text-*` fluid scale, `--space-*`, `--radius-*`, `--ease-*`, `--duration-*`, `--z-*`). Use tokens, never hardcode values.
- `styles/abstracts/` (breakpoints `mq('sm'|'md'|'lg'|'xl')`, `container`, `hover`, `touch`, `reduced-motion`, `visually-hidden`, `label`, `heading`) is auto-injected in every entry `.scss` via `sassOptions.additionalData` in `next.config.ts` — no `@use` needed, except in partials (`styles/_tokens.scss`, `styles/_base.scss`).
- `app/globals.scss` only `@use`s tokens, reset and base. Fonts come from `app/fonts.ts` (`next/font`).
- Shared section wrapper: `components/ui/section.module.scss` + `SectionHeader`.
- Stylelint (`.stylelintrc.mjs`) enforces:
    - BEM class names in kebab-case: `.card`, `.card__title`, `.card--active` (not `.cardHeader` or `.card_title`). Access hyphenated classes as `styles['contact-item']`.
    - Alphabetical property order; `@extend` before `@include`, both before declarations.
    - No `!important`.
    - Sass emits declarations that follow an `@include` *after* it, so `@include mq`/`reduced-motion`/`touch` cannot override a property declared in the same rule. Wrap the whole rule instead (`@include mq('lg') { .card { … } }`). Put transitions in `@media (prefers-reduced-motion: no-preference)`, and keep touch-only styles entirely inside `@include touch`.
- Run `pnpm lint:css:fix` before finishing; most of these are auto-fixable.

## Conventions

- Prettier: 4 spaces, single quotes, `printWidth` 120, `trailingComma: es5`, LF. `*.md` is in `.prettierignore`.
- Code comments: English, minimal and short. Define what something is (`// Small mono label: dates, section indices`), never narrate what the code does; skip them when the name already says it. Use `//` in SCSS (not `/* */`).
- UI text is in Spanish (`<html lang="es">`).
