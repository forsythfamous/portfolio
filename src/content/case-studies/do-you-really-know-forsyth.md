---
title: 'One image, three registries: a hardened container release'
summary: 'A React and Express app rebuilt as a distroless, non-root image and released as one immutable artifact to Docker Hub, Azure Container Registry and Amazon ECR, with the same manifest digest in all three.'
order: 5
role: 'Container build, hardening and multi-registry release'
period: 'Oct 2026'
status: 'Public reference implementation'
source: 'https://github.com/forsythfamous/do-you-really-know-forsyth'
stack: ['Docker', 'BuildKit', 'Distroless', 'esbuild', 'Node.js 24', 'Docker Hub', 'Azure Container Registry', 'Amazon ECR', 'Trivy']
diagram: 'registry'
core: 'Built once, scanned twice, and released as the same digest everywhere.'
tldr:
  problem: 'An inherited Dockerfile produced a 759 MB image on an end-of-life Node release, running as root with dev dependencies, and it ignored SIGTERM.'
  decision: 'Bundle the server so the runtime needs no node_modules, run it on a distroless non-root base, handle shutdown signals, and release a single build to three registries with immutable, traceable tags.'
  result: 'Release 1.1.0 is 219 MB on disk (56.2 MB compressed), stops in about 0.2 s with exit 0, and the README records 0 critical and 0 high findings in both the ECR scan and Trivy, with one digest across the three registries.'
decisions:
  - title: 'Remove node_modules from the runtime instead of pruning it'
    decision: 'Vite is imported only in the development branch of server.ts, and the server is bundled with esbuild into one ESM file written to dist-server/, outside the publicly served dist/.'
    options:
      - 'npm ci --omit=dev: barely helps, because the frontend libraries are listed under dependencies.'
      - 'Bundle the server so the runtime stage needs only two artifacts.'
    tradeoff: 'The bundle needs a createRequire banner for CommonJS dependencies, and Vite is kept external, so production must never load it.'
    evidence:
      - { label: 'package.json (build:server)', url: 'https://github.com/forsythfamous/do-you-really-know-forsyth/blob/main/package.json' }
      - { label: 'server.ts', url: 'https://github.com/forsythfamous/do-you-really-know-forsyth/blob/main/server.ts' }
  - title: 'Distroless non-root runtime, driven by scan findings'
    decision: 'The first hardened build on node:24-slim still carried perl, gnutls, util-linux and zlib findings from the base OS. The runtime moved to gcr.io/distroless/nodejs24-debian13:nonroot, which has no shell, no package manager and runs as UID 65532.'
    options:
      - 'Patch or wait for base image updates: findings return with every rebuild.'
      - 'Remove what the app does not use.'
    tradeoff: 'There is no shell to exec into, so the healthcheck calls node directly and debugging needs a separate image or ephemeral container.'
    evidence:
      - { label: 'Dockerfile', url: 'https://github.com/forsythfamous/do-you-really-know-forsyth/blob/main/Dockerfile' }
      - { label: 'README section 10', url: 'https://github.com/forsythfamous/do-you-really-know-forsyth#10-cve-scan--distroless--110' }
  - title: 'Fix signal handling after measuring it'
    decision: 'docker stop on 1.0.0 took 10.2 s and exited 137, because Node as PID 1 ignored SIGTERM. server.ts now closes the server on SIGTERM and SIGINT, with an 8 s forced exit as a safety net.'
    options:
      - 'Add an init process such as tini: another binary in the image.'
      - 'Handle the signals in the application.'
    tradeoff: 'Shutdown behaviour is now application code that must be kept correct.'
    evidence:
      - { label: 'server.ts', url: 'https://github.com/forsythfamous/do-you-really-know-forsyth/blob/main/server.ts' }
      - { label: 'README section 5', url: 'https://github.com/forsythfamous/do-you-really-know-forsyth#5-graceful-shutdown-the-pid-1-problem' }
  - title: 'Immutable, traceable tags; no latest'
    decision: 'Images carry a SemVer tag read from package.json and a git SHA tag, plus OCI version, revision and source labels. latest is not used. ECR repositories are created with IMMUTABLE tags and scan on push.'
    options:
      - 'A moving latest tag: cannot be rolled back to and means different things to different people.'
      - 'Never reuse a tag, and let the registry enforce it where it can.'
    tradeoff: 'Docker Hub and ACR Basic cannot enforce immutability, so there the rule rests on process.'
    evidence:
      - { label: 'README section 6', url: 'https://github.com/forsythfamous/do-you-really-know-forsyth#6-versioning-and-tagging' }
      - { label: 'README section 9', url: 'https://github.com/forsythfamous/do-you-really-know-forsyth#9-amazon-ecr' }
  - title: 'Registry access without shared credentials'
    decision: 'Docker Hub uses a scoped, expiring token held in the OS keyring. ACR has the admin user disabled and uses Entra ID. ECR uses short-lived IAM tokens passed over stdin.'
    options:
      - 'Registry admin accounts and passwords stored in client config.'
      - 'Per-registry short-lived or scoped identities.'
    tradeoff: 'Pushes are still run by hand from a workstation; the README lists CI with OIDC federation as the next step.'
    evidence:
      - { label: 'README sections 7 to 9 and 12', url: 'https://github.com/forsythfamous/do-you-really-know-forsyth#12-security-decisions' }
failures:
  - { failure: 'Secrets baked into an image layer', detection: 'Build context measured at 625 kB; .env* excluded', mitigation: '.dockerignore; GEMINI_API_KEY only at runtime', evidence: '.dockerignore' }
  - { failure: 'In-flight requests dropped on deploy', detection: 'docker stop measured at 10.2 s, exit 137', mitigation: 'SIGTERM and SIGINT handlers', evidence: 'server.ts' }
  - { failure: 'Vulnerable OS packages shipped', detection: 'ECR scan on push and Trivy', mitigation: 'Distroless base with no unused packages', evidence: 'README section 10' }
  - { failure: 'Same tag pointing at different content', detection: 'Digest compared across registries', mitigation: 'Immutable ECR tags; SemVer and SHA tags', evidence: 'README sections 6 and 11' }
  - { failure: 'Wrong CPU architecture', detection: 'Known limit: image is amd64 only', mitigation: 'Documented; multi-platform build planned', evidence: 'README section 14' }
next:
  - 'Build and push from GitHub Actions on version tags, with OIDC federation for Azure and AWS.'
  - 'Build for linux/amd64 and linux/arm64 into the same index.'
  - 'Pin the base image by digest and let a dependency bot open update pull requests.'
updated: '2026-11-30'
---

## Context and constraints

The repository started with a working but naive Dockerfile. I removed it on a dedicated branch and rebuilt the image
from scratch, keeping the old one as a measured baseline.

- **Measured, not assumed.** Image size, shutdown time and scan results are recorded before and after each change.
- **One build, many registries.** The same artifact has to be pullable from Docker Hub, ACR and ECR.
- **Cost-aware.** ACR and ECR were torn down after verification and the temporary AWS access key was deleted; Docker
  Hub remains the public pull source.

## Results recorded in the repository

| | Inherited | 1.0.0 | 1.1.0 |
|---|---|---|---|
| Image size on disk | 759 MB | 335 MB | 219 MB |
| Runs as | root | node (UID 1000) | nonroot (UID 65532) |
| docker stop | not measured | 10.2 s, exit 137, then 0.2 s, exit 0 | 0.2 s, exit 0 |
| ECR scan, critical / high | not scanned | 7 / 15 | 0 / 0 |

The figures come from the repository README, which links the screenshots of the commands that produced them.
