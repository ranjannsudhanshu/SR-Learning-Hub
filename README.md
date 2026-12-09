# edu_star — SR Learning Hub Adaptation Workspace

This repository contains an existing education-platform codebase copied as a starting point and is being studied and adapted toward **SR Learning Hub**.

> **Source and license notice:** This is not being presented as an entirely original codebase. The original creator/source URL and applicable license terms still need to be confirmed and documented before redistribution or broader publication. The package metadata declares ISC, but a root LICENSE file was not present in the repository listing inspected for this update. Do not assume package metadata alone establishes the rights for every copied file.

## Current technical indicators

Based on the repository's current package metadata and top-level files:

- Node.js
- Express
- EJS and EJS-Mate templates
- MongoDB with Mongoose
- Express sessions
- Views and model directories

The current repository also contains a tracked node_modules directory. It has deliberately not been removed in this documentation update. Once the project is backed up and dependencies are verified, remove generated dependency files from version control and rely on package-lock.json plus npm ci.

## Local setup

1. Install a supported Node.js LTS release.
2. Clone this repository and open its folder.
3. Install dependencies:

   ```bash
   npm ci
   ```

4. Review the source configuration and required environment variables before running the application. Do not commit real credentials or session secrets.
5. Inspect package.json for the actual application start command. A start script is not currently defined in the package metadata.

## Adaptation goals

- Replace the starter identity with SR Learning Hub branding only as the implementation is completed.
- Review each existing page, route, model, and dependency before changing behavior.
- Add student registration and authenticated student access only after authorization rules are tested.
- Keep source attribution and license obligations visible.
- Add automated tests and deployment documentation as the project matures.

## Quality and security

- GitHub Actions checks JavaScript syntax on pushes and pull requests.
- Dependabot is configured to check npm dependencies weekly.
- Never commit database credentials, session secrets, private student data, or uploaded user records.
- This codebase is under adaptation; do not treat it as a finished or production-ready learning platform.

## Project ownership and attribution

Repository maintained under the ranjannsudhanshu GitHub account. The underlying starter code was copied from another project; original author attribution and license verification remain outstanding.

---
**Planned destination:** SR Learning Hub · **Project workspace:** edu_star
