# The First Signal — Public Preview

This repository is a public preview of **The First Signal** Web experience.

It is a clickable mockup built with **React**, **Vite**, and **TypeScript**.

## Status

Everything here is prototype material. The visuals, copy, imagery, audio, and
quest content are drafts made for interaction review, and none of it is final.
Nothing in this preview should be read as finished or released content.

## Run it locally

Requires Node.js 20 or newer.

```bash
npm ci
npm run dev
```

The development server prints a local URL to open in a browser.

Other useful commands:

```bash
npm run typecheck   # TypeScript project check
npm run build       # production build into dist/
npm run preview     # serve the production build locally
```

## Review mode

Append `?review=1` to the URL to open the review controls, which include
mockup reset, intro replay, playback speed, sound controls, and direct
screen navigation.

## Deployment

The preview is deployed to GitHub Pages:

<https://zememume.github.io/the-veil-first-signal-mockup/>

Pushing to `main` triggers the `Deploy to GitHub Pages` workflow in
`.github/workflows/deploy-pages.yml`, which installs dependencies, runs the
typecheck and production build, and publishes `dist/` through the official
GitHub Pages actions. The workflow can also be started manually from the
Actions tab.

Because the site is served from the `/the-veil-first-signal-mockup/` subpath,
the production build sets a matching Vite `base`, and runtime asset URLs are
resolved through `import.meta.env.BASE_URL`.
