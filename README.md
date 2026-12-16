# DeadKit — Design Engineer exercise

DeadKit is a (fictional) realtime voice platform for talking to the departed. We're
launching **Séance 1.0**, and the brand team needs a launch page — and the components
behind it — that feel unmistakably DeadKit.

This repo is an early-stage Next.js + Tailwind project with a small token set and one
logo. Everything else is up to you.

## Getting started

```bash
pnpm install
pnpm dev
```

- `/` — the starting point. Replace it.
- `/tokens` — reference for the colors, type, and logo you have to work with.

## The brief

Plan for about **45 minutes**. We'd rather see a few things done with real care than
everything done quickly — it's fine to leave parts unfinished, just tell us what you'd
do next.

### 1. Logo

Build a reusable `Logo` component from `public/brand/pumpkin.svg`.

- Should work as a mark alone and as a lockup with the "DeadKit" name.
- Should be usable at very different sizes (a 16px nav icon and a 240px hero moment).
- Give it some life: an entrance, an idle state, or a response to interaction. The
  mark is built from simple pixel blocks — use that.

### 2. Button

Build a `Button` that becomes the default call-to-action across the site.

- At least a primary (brand) and a secondary treatment.
- Considered hover, press, focus, and disabled states.
- Works as a link as well as a `<button>`.

### 3. Launch page

Use your components to build the Séance launch page at `/`. Copy is in
`src/content/launch.ts` — use as much or as little as you like.

Include at least one **brand moment**: an animation or interaction that you think makes
this page memorable. It's your call what that is.

### What we're looking for

- Components that another engineer could pick up and reuse without reading their source.
- Brand colors and assets used with intent.
- Motion and interaction that feel purposeful.
- Something that looks good. Works in light and dark, on mobile and desktop.
- Respect for accessibility, including `prefers-reduced-motion`.

## What's in the box

| Path                    | What it is                                                    |
| ----------------------- | ------------------------------------------------------------- |
| `src/styles/tokens.css` | Raw palette + semantic light/dark tokens (`--dk-color-*`)     |
| `src/app/globals.css`   | Tailwind theme wired to the tokens (type scale, radii, fonts) |
| `public/brand/`         | Brand assets                                                  |
| `src/content/launch.ts` | Launch page copy                                              |
| `src/lib/cn.ts`         | `cn()` class-merging helper                                   |
| `src/components/`       | Components by atomic layer, documented in Storybook           |

**Tokens.** DeadKit color tokens have been added to the Tailwind config.
Prefer the semantic utilities (`text-fg1`, `bg-bg2`, `border-separator1`,
`text-fgAccent1`) so things work in both themes; reach for the raw scale
(`bg-pumpkin-500`) when the brand color itself is the point. `pumpkin-500` (#F97A1F)
is DeadKit Orange.

**Theme.** Set with `data-dk-theme="dark" | "light"` on any element. Tailwind's
`dark:` and `light:` variants follow it.

**Fonts.** `font-display` (Space Grotesk), `font-sans` (Public Sans), `font-mono`
(JetBrains Mono).

**Dependencies.** [`motion`](https://motion.dev) is installed if you want it. CSS-only is
just as welcome, and you can add any other library you'd reach for — tell us why.

## Working on the components

| Command                   | What it does                                                 |
| ------------------------- | ------------------------------------------------------------ |
| `pnpm dev`                | Runs the site at `localhost:3000`                            |
| `pnpm storybook`          | Opens every component, its props and its docs at port `6006` |
| `pnpm test`               | Runs each story as a browser test, with accessibility checks |
| `pnpm typecheck` / `lint` | Checks types and code style                                  |

The tests need a browser the first time: `pnpm exec playwright install chromium`.

**Where things go**

- `src/components/atoms` — single-purpose pieces, such as `Button` and `Field`.
- `src/components/molecules` — small groups of atoms, such as `ContactForm`.
- `src/components/organisms` — page sections, such as `Hero` and `SmokeStage`.
- `src/components/<layer>/stories` — one story file per component.
- `src/lib` — behaviour hooks (`useSmoke`, `useTheme`, `useUtm`) and the WebGL smoke.
- `src/content` — copy. Pages pass it in, so components never hard-code it.

To add a component, check Storybook for one to reuse first. Then put it in the lowest layer
that fits, describe it with a JSDoc comment, and give it a story. Pages only arrange
organisms.

The contact form posts to `src/app/api/contact/route.ts`, which only logs what it
receives. Connect a real inbox or CRM there before launch.

## When you're done

Send us a link to your repo (or a zip, without `node_modules`) and a few sentences on:

- the decisions you're happiest with,
- what you'd do with another day,
- anything you'd push back on in the brief.
