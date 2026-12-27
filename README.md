# Ghar Saathi

A phone-first, offline-first helper ledger for an Indian home. The current branch starts the Vite shell for Milestone 1; billing and helper records are not implemented yet.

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

## Deploying the skeleton to Vercel

Import `harshmalhotra221/ghar-saathi` in Vercel and select the `milestone-1-skeleton-offline-billing` branch. Use the Vite preset, `npm run build` as the build command, and `dist` as the output directory. No environment variables are needed for this static shell. Do not add Supabase or Vercel secrets to the repository.
