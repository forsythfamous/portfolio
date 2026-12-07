---
title: 'One image, three registries: a hardened container release'
summary: 'A React and Express app rebuilt as a small distroless image and released to Docker Hub, Azure Container Registry and Amazon ECR, with the same manifest digest verified in all three.'
order: 5
role: 'Container build, hardening and release'
period: 'Oct 2026'
status: 'Public repository · Docker Hub image current; ACR and ECR torn down after verification'
source: 'https://github.com/forsythfamous/do-you-really-know-forsyth'
stack: ['Docker', 'BuildKit', 'distroless', 'esbuild', 'Node.js', 'Docker Hub', 'Azure Container Registry', 'Amazon ECR', 'Trivy', 'Entra ID']
diagram: 'registry'
core: 'Build once, remove everything the app does not need, and prove the same digest runs everywhere.'
tldr:
  problem: 'The inherited image copied the full node_modules into a root-running Node 20 container, ignored SIGTERM, and could not carry its build-time configuration.'
  decision: 'Bundle the server so the runtime needs no dependencies, build in two stages, run on a distroless non-root base, and push one immutable image to three registries.'
  result: 'The README records the image falling from 759 MB to 219 MB on disk, ECR and Trivy scans reporting 0 critical and 0 high findings on 1.1.0, a 0.2 s clean stop, and an identical digest across all three registries.'
decisions:
  - title: 'Remove node_modules instead of trimming it'
    decision: 'Vite is imported only in the development branch of the server, and the server is bundled with esbuild into one ESM file written to dist-server, outside the publicly served dist directory. The runtime stage copies only dist and that file.'
    options:
      - 'npm ci --omit=dev: barely helps, because the frontend and Firebase packages sit in dependencies.'
      - 'Bundle the server: nothing to install at runtime.'
    tradeoff: 'The bundle needs a createRequire banner for CommonJS dependencies, and Vite is kept external, so production must never load it.'
    evidence:
      - { label: 'package.json (build:server)', url: 'https://github.com/forsythfamous/do-you-really-know-forsyth/blob/main/package.json' }
      - { label: 'server.ts', url: 'https://github.com/forsythfamous/do-you-really-know-forsyth/blob/main/server.ts' }
      - { label: 'Dockerfile', url: 'https://github.com/forsythfamous/do-you-really-know-forsyth/blob/main/Dockerfile' }
  - title: 'Distroless, non-root runtime chosen from scan results'
    decision: 'The ECR scan of 1.0.0 found 7 critical and 15 high findings, all in base image OS packages the app does not use. The runtime moved to a distroless nonroot Node image, which has no shell, package manager or perl.'
    options:
      - 'Patch or upgrade the slim base: the findings come back with the next advisory.'
      - 'Remove the packages by changing the base.'
    tradeoff: 'No shell to exec into, so the healthcheck calls the Node binary directly and debugging happens outside the container.'
    evidence:
      - { label: 'README section 10', url: 'https://github.com/forsythfamous/do-you-really-know-forsyth/blob/main/README.md' }
      - { label: 'Dockerfile', url: 'https://github.com/forsythfamous/do-you-really-know-forsyth/blob/main/Dockerfile' }
      - { label: 'commit a61471a', url: 'https://github.com/forsythfamous/do-you-really-know-forsyth/commit/a61471a' }
  - title: 'Handle SIGTERM because Node is PID 1'
    decision: 'The server closes its listener on SIGTERM and SIGINT and exits 0, with a forced exit as a safety net under Docker''s 10 second limit.'
    options:
      - 'Leave the default: a signal with no handler is ignored by PID 1.'
      - 'Handle the signal and measure the result.'
    tradeoff: 'A few lines of shutdown code to own.'
    evidence:
      - { label: 'server.ts', url: 'https://github.com/forsythfamous/do-you-really-know-forsyth/blob/main/server.ts' }
      - { label: 'README section 5', url: 'https://github.com/forsythfamous/do-you-really-know-forsyth/blob/main/README.md' }
  - title: 'Tags that identify, and a tag that is never reused'
    decision: 'Images carry a SemVer tag read from package.json and a git SHA tag, with OCI version, revision and source labels. There is no latest tag. ECR was created with immutable tags and scan on push.'
    options:
      - 'Use latest: moves silently and cannot be rolled back to.'
      - 'Version and SHA tags only.'
    tradeoff: 'Consumers must name a version. Docker Hub and ACR Basic cannot enforce immutability, so there it rests on discipline.'
    evidence:
      - { label: 'README sections 6 and 9', url: 'https://github.com/forsythfamous/do-you-really-know-forsyth/blob/main/README.md' }
  - title: 'Registry credentials with the least standing power'
    decision: 'Docker Hub uses a scoped, expiring token held in the OS keyring. ACR was created with the admin user disabled and used Entra ID tokens. ECR logins pipe a 12-hour token through stdin.'
    options:
      - 'Admin user or account password: one shared static credential.'
      - 'Short-lived, identity-bound credentials.'
    tradeoff: 'More setup per registry, and the pushes were run by hand rather than from CI.'
    evidence:
      - { label: 'README sections 7 to 9 and 12', url: 'https://github.com/forsythfamous/do-you-really-know-forsyth/blob/main/README.md' }
failures:
  - { failure: 'Secrets or local files baked into a layer', detection: 'Build context measured at 625 kB', mitigation: '.dockerignore excludes .env, .git and node_modules', evidence: 'README section 2' }
  - { failure: 'Deploy kills in-flight requests', detection: 'docker stop took 10.2 s and exited 137', mitigation: 'SIGTERM handler; 0.2 s, exit 0', evidence: 'server.ts' }
  - { failure: 'Known CVEs in base image packages', detection: 'ECR scan on push, cross-checked with Trivy', mitigation: 'Distroless base; 0 critical and 0 high on 1.1.0', evidence: 'README section 10' }
  - { failure: 'A registry holds different bytes', detection: 'Compare the digest from each registry', mitigation: 'Release only when all three match', evidence: 'README section 11' }
  - { failure: 'Image pulled onto arm64', detection: 'Documented limit: amd64 only', mitigation: 'Not yet mitigated', evidence: 'README section 14' }
next:
  - 'Build for amd64 and arm64 into the same index.'
  - 'Run build and push from a GitHub Actions workflow on version tags, with OIDC federation to Azure and AWS.'
  - 'Pin the base image by digest and let Dependabot or Renovate open update pull requests.'
updated: '2026-12-07'
---

## What was built

The repository contains a quiz application (React frontend, Express server, Firebase for storage) and the work
to ship it as a container. The README is written as a runbook, with a command and a screenshot for each claim.

## Release path

1. `docker build` with version and revision read from `package.json` and git, embedded as OCI labels.
2. The same local image is tagged with the version and the commit SHA, and pushed to each registry in one loop.
3. `docker buildx imagetools inspect` prints the index digest from each registry, and the three are compared.
4. ACR and ECR were removed after verification, and the AWS bootstrap access key was deleted. Docker Hub remains the
   public pull source.

## Measured results (from the README)

| | Inherited | 1.0.0 | 1.1.0 |
|---|---|---|---|
| Disk size | 759 MB | 335 MB | 219 MB |
| Runs as | root | UID 1000 | UID 65532 |
| ECR critical / high | n/a | 7 / 15 | 0 / 0 |
| Stop time | n/a | 10.2 s, exit 137 | 0.2 s, exit 0 |

## Limits

There is no CI workflow in the repository: builds and pushes were run by hand. The image is amd64 only. The
base image is pinned by tag, not by digest.
