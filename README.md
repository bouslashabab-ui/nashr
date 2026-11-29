# Nashr — منصة استضافة مواقع

Nashr is a small, working website-hosting platform: upload a site (ZIP, folder, or files), review what the platform detected, press **Deploy**, and get a live URL.

## What actually works

- Landing page, dark/light theme, RTL Arabic UI, responsive layout.
- Accounts: signup, login, logout, password reset, email-verification step, profile edit, password change, account deletion. Passwords are hashed with PBKDF2-SHA256 (120k iterations) and stored locally.
- Dashboard: overview stats, projects, deployments, domains, analytics, storage, billing, settings, support.
- Upload: drag & drop ZIP, folder picker, or multi-file. Real unzip in the browser (JSZip), junk filtering, blocked extensions, 25 MB / 1200 file limits, single-root-folder stripping.
- Project detection: static HTML, prebuilt dist/build, Vite, React (CRA), Next.js, Astro, Vue, Svelte, Angular, Gatsby.
- Deploy pipeline with real states: Queued → Uploading → Building → Deploying → Success/Failed, timed logs, duration, size, commit SHA.
- Publishing: real commits to a GitHub repository through the Git Data API, served by GitHub Pages at https://<owner>.github.io/<repo>/s/<slug>/. Projects that need a build are pushed to src/<slug>/ and built by the GitHub Actions workflow here, which publishes s/<slug>/.
- Local preview server: a service worker serves uploaded files from IndexedDB at pv/<projectId>/.
- Domains: add a domain, see DNS records, verify with a real DNS-over-HTTPS lookup.
- Rollback data: every deployment keeps its commit, logs, size and duration; redeploy from the dashboard.

## What needs a backend (not in this build)

- Isolated build sandboxes on the platform itself (builds run on GitHub Actions instead).
- Wildcard subdomains (project.platform.com): free static hosts do not offer wildcard DNS.
- Real visitor analytics, email delivery for verification/reset, and team roles.

## Local use

    python3 -m http.server 8080

Then open http://localhost:8080/

## Connecting publishing

Settings → GitHub: owner, repository, branch and a fine-grained personal access token with Contents: read & write on that repository. The token stays in the browser and is only sent to api.github.com.
