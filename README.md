# Ghar Saathi

A phone-first, offline-first helper ledger for an Indian home. Milestone 1 includes maid profiles, attendance, advances, and monthly bill breakdowns stored in the browser's IndexedDB.

## Local development

Requires Node.js 22.12 or newer.

```powershell
npm.cmd install
npm.cmd run dev
```

## Checks

```powershell
npm.cmd test
npm.cmd run lint
npm.cmd run build
```

## Deploying to Vercel

Import `harshmalhotra221/ghar-saathi` in Vercel and connect the GitHub repository. Select `milestone-1-skeleton-offline-billing` for a Preview deployment; after the reviewed PR merges, `main` can be the Production branch.

Use the Vite framework preset, `npm run build` as the build command, and `dist` as the output directory. No environment variables are required.

The Vercel deployment uses the root path, so the service worker controls `/`. The offline browser test can be run locally with:

```powershell
npm.cmd run build
npm.cmd run test:offline-browser
```

The app is static and requires no deployment secrets. Household records stay in each browser's IndexedDB; do not add Supabase or Vercel credentials to the repository.
