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

## Deploying to GitHub Pages

The public site is `https://harshmalhotra221.github.io/ghar-saathi/`. The Pages workflow builds with the repository subpath and deploys after changes reach `main`.

Before the first deployment, open **Settings → Pages → Build and deployment** and choose **GitHub Actions**. Merge the reviewed milestone pull request into `main`; the deployment workflow then builds and publishes `dist`.

To reproduce the Pages-path build and offline check locally in PowerShell:

```powershell
$env:GH_PAGES = 'true'
npm.cmd run build
npm.cmd run test:offline-browser
Remove-Item Env:GH_PAGES
```

The app and service worker use `/ghar-saathi/` as their base and scope when `GH_PAGES` is set.

The app is static and requires no deployment secrets. Household records stay in each browser's IndexedDB; do not add Supabase or hosting credentials to the repository.
