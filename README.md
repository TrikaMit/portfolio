# trikadance.com

Personal portfolio and resume of Trika Dance, served at [trikadance.com](https://trikadance.com).

Built with React, TypeScript, Vite, Tailwind CSS and React Router. Deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.

## Develop

```sh
npm install
npm run dev      # local dev server
npm run lint     # oxlint
npm run build    # type-check and build to dist/
```

## Content

- Resume: `src/data/resume.ts`
- Workout app case study: `src/data/workout.ts`
- Page titles, descriptions and link previews: `src/data/meta.json`
- Workout demo data and screenshots: `docs/demo-data.md`

## Licence

The code is MIT licensed (see `LICENSE`).

## Routes on GitHub Pages

GitHub Pages has no SPA fallback. `npm run build` runs `scripts/write-pages.mjs`, which writes `dist/index.html` and `dist/projects.html` from `src/data/meta.json`, each with its own title, description, canonical URL and preview tags, so `/projects` is served with a 200. Add an entry there for each new top-level route, and don't give a folder in `public/` the same name as a route.

Any other path gets `public/404.html`, which loads the app. The app sends `/resume` to the home page and sends every unknown path there too.

Scrolling across routes is handled in one place, `src/components/ScrollManager.tsx`: a new page opens at the top or at its `#hash`, and back/forward restore where each page was left.
