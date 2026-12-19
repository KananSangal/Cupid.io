# Environments, Secrets and Deployment

Cupid is a static site. Each build targets one environment and injects only
public runtime configuration into the bundle. Secrets stay in GitHub
Environments and are used only by deployment steps.

## Environments

| Environment   | When it is built                    | Default site URL              | Debug |
| ------------- | ----------------------------------- | ----------------------------- | ----- |
| `development` | Local builds, `npm run dev`         | `http://localhost:4173`       | on    |
| `staging`     | Push to `main`, manual dispatch     | `https://staging.cupid.example` | on  |
| `production`  | Promotion of a verified staging run | `https://cupid.example`       | off   |

Defaults live in [`config/environments.json`](../config/environments.json) and
are not secret.

## Local development

```bash
cp .env.example .env.development   # optional local overrides
npm run dev                        # builds dist/ and serves http://127.0.0.1:4173
```

Build commands:

```bash
npm run build:dev
npm run build:staging
npm run build:production
npm test
npm run check:secrets
```

`scripts/build.mjs` copies the static site into `dist/`, injects a
`<script src="js/env.js">` tag into `index.html`, writes `dist/js/env.js`
with the resolved runtime config, and writes `dist/deployment.json` with
build metadata. The production build fails if URLs are not `https`, if a URL
points to localhost, or if debug is enabled.

### Public runtime variables

Only these variables affect the browser bundle. Process environment values
win over `.env` files; empty values are ignored.

| Variable              | Config key   | Notes                                      |
| --------------------- | ------------ | ------------------------------------------ |
| `APP_ENV`             | environment  | `development`, `staging` or `production` (`dev`/`prod` aliases accepted) |
| `PUBLIC_SITE_URL`     | siteUrl      | Public site origin                         |
| `PUBLIC_API_BASE_URL` | apiBaseUrl   | Public API origin                          |
| `PUBLIC_ANALYTICS_ID` | analyticsId  | Public analytics identifier (optional)     |
| `PUBLIC_DEBUG`        | debug        | Boolean; must be `false` in production     |

`js/runtime-config.js` reads `window.__CUPID_CONFIG__` and exposes
`window.Cupid.config` plus `window.Cupid.apiUrl(path)`. Non-production builds
show a small environment badge in the corner.

## Secrets management

Secrets are stored as **GitHub Environment secrets** and are never committed,
logged, or written into client files.

Set at **Settings → Environments** for both `staging` and `production`:

### Environment secrets

| Secret                  | Used by                        |
| ----------------------- | ------------------------------ |
| `CLOUDFLARE_API_TOKEN`  | Cloudflare Pages deploy step   |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare Pages deploy step   |

### Environment variables (non-secret)

| Variable                    | Environment | Purpose                              |
| --------------------------- | ----------- | ------------------------------------ |
| `STAGING_SITE_URL`          | staging     | Public staging URL (also smoke test) |
| `STAGING_API_BASE_URL`      | staging     | Staging API origin                   |
| `STAGING_ANALYTICS_ID`      | staging     | Staging analytics ID (optional)      |
| `STAGING_DEBUG`             | staging     | `true`/`false` (default `true`)      |
| `STAGING_PAGES_PROJECT`     | staging     | Cloudflare Pages project (default `cupid-staging`) |
| `PRODUCTION_SITE_URL`       | production  | Public production URL (also smoke test) |
| `PRODUCTION_API_BASE_URL`   | production  | Production API origin                |
| `PRODUCTION_ANALYTICS_ID`   | production  | Production analytics ID (optional)   |
| `PRODUCTION_PAGES_PROJECT`  | production  | Cloudflare Pages project (default `cupid-production`) |

Protection rules to enable in repository settings:

- `production`: required reviewers (at least one), deployment branches limited
  to `main`.
- `staging`: deployment branches limited to `main`.

The build script reads an allowlist of `PUBLIC_*` variables only. Any other
variable (for example a deploy token) is ignored, so a secret cannot leak into
`dist/`. `scripts/check-secrets.mjs` scans the repository in CI and fails on
committed `.env` files or common credential patterns.

If you use HashiCorp Vault instead of GitHub Environment secrets, load values
into the deploy step with an OIDC-authenticated action and keep the same
variable names; no application change is needed.

## Deployment and promotion flow

```
PR ──► CI (scan + tests + build all envs)
 │
 ▼ merge to main
Deploy Staging
  build staging bundle (staging environment vars) ──► artifact cupid-staging-<sha>
  deploy to Cloudflare Pages (staging)             ──► smoke check
 │
 ▼ manual: Promote to Production
Verify
  pick latest successful Deploy Staging run on main (or staging_run_id input)
  check conclusion = success, workflow = Deploy Staging
  check commit is on main, staging artifact exists
Build production
  build the same commit with production environment vars ──► artifact cupid-production-<sha>
Deploy production
  wait for production environment approval
  deploy to Cloudflare Pages (production) ──► smoke check
```

Promote the latest staging build:

```bash
gh workflow run promote-production.yml
```

Promote a specific staging run:

```bash
gh workflow run promote-production.yml -f staging_run_id=<run-id>
```

The same commit that passed staging is rebuilt with production configuration;
code is never promoted from an unverified branch. Production jobs wait for the
`production` environment approval before building and deploying.

### Rollback

Re-run **Promote to Production** with the `staging_run_id` of the last known
good staging run. Cloudflare Pages also keeps previous deployments that can be
promoted from its dashboard. See the rollback runbook for the full procedure.

## Workflow files

| File                                      | Purpose                                       |
| ----------------------------------------- | --------------------------------------------- |
| `.github/workflows/ci.yml`                | Secret scan, syntax check, tests, all-env builds on PRs and `main` |
| `.github/workflows/deploy-staging.yml`    | Build and deploy to staging on push to `main`; uploads versioned artifact |
| `.github/workflows/promote-production.yml`| Verify staging run, build production, deploy after approval |

## Repository files

| Path                         | Purpose                                   |
| ---------------------------- | ----------------------------------------- |
| `config/environments.json`   | Non-secret defaults per environment       |
| `scripts/build.mjs`          | Static build with env injection           |
| `scripts/lib/config.mjs`     | Env resolution, dotenv parsing, validation |
| `scripts/check-secrets.mjs`  | Secret and `.env` file scanner            |
| `scripts/serve.mjs`          | Local static server for `dist/`           |
| `js/runtime-config.js`       | Browser config reader and `apiUrl` helper |
| `.env.example`               | Template for local env files              |
