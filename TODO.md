# Deployment: Vercel via GitHub Actions

The project deploys to **Vercel** automatically via `.github/workflows/main.yml` on push to `main`.

- Frontend: Vercel (via `amondnet/vercel-action`)
- Backend: Railway (via `bervProject/railway-deploy`)

No manual `gh-pages` or Netlify deploy is needed — push to `main` triggers CI/CD.
