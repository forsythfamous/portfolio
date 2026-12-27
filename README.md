# forsythfamous.pages.dev

Personal site of Forsyth Famous, Cloud Infrastructure & DevOps Engineer.
It is a static [Astro](https://astro.build) site on Cloudflare Pages that keeps itself current:

- **Build-time data**: `scripts/fetch-data.mjs` pulls public repositories, the contribution calendar,
  upstream pull requests and dev.to articles. Each source is optional; a failure is recorded, never hidden.
- **Control plane**: the home page panel reports the site's own pipeline. `/status.json` is written on every
  build and checked live from the visitor's browser.
- **Nightly deploys**: `.github/workflows/deploy.yml` builds and deploys on push to `main` and every night.
- **Case-study agent**: `.github/workflows/case-study-agent.yml` runs an AI agent weekly and opens a
  `case-study-draft` pull request when a repository deserves a write-up. Merging it is a manual decision.

## Local development

```bash
npm install
GITHUB_TOKEN=$(gh auth token) npm run fetch-data   # optional token enables the contribution calendar
npm run dev
npm run build    # fetch data, type-check, build to dist/
npm test         # browser checks against dist/ (run after a build)
npm run og       # redraw the share images in public/og/
```

## Content

| What | Where |
|---|---|
| Profile, stats, certifications | `src/data/profile.ts` |
| Case studies | `src/content/case-studies/*.md` |
| Share images | `public/og/*.png`, drawn by `scripts/og.mjs` from the case-study titles |
| Headshot | `src/assets/headshot.jpg` |
| Security headers (CSP, HSTS) | `public/_headers` |

## Repository secrets

| Secret | Used by | Notes |
|---|---|---|
| `CLOUDFLARE_API_TOKEN` | Deploy | Token with *Cloudflare Pages: Edit* only |
| `CLOUDFLARE_ACCOUNT_ID` | Deploy | |
| `CLAUDE_CODE_OAUTH_TOKEN` | Case-study agent | From `claude setup-token` (Claude subscription, no API billing). Also set the repository variable `CASE_STUDY_AGENT_ENABLED` to `true` |
| `GH_READ_TOKEN` | Deploy (optional) | Fine-grained, public repositories, read-only |
