# SR Learning Hub — Development Adaptation

<sub>Part of the SR CyberLabs software portfolio</sub>

SR Learning Hub is an education-platform project being explored and adapted from an existing EduStar codebase. The goal is to develop it into an online learning platform for registered students, with a clear separation between student-facing learning features and administrative management.

> **Source and license notice:** This repository was copied from an existing project. The original upstream repository URL, original author attribution, and applicable license terms have not yet been verified in this repository. This work is therefore presented as an adaptation—not as wholly original code. Confirm the source owner's permission and add the correct attribution and license before redistributing or deploying it.

## Current repository snapshot

The checked-in package manifest identifies this stack:

- Node.js
- Express 5
- EJS and EJS-Mate
- MongoDB with Mongoose
- Express sessions

The current manifest does not define a working start or test script. The repository also contains a `node_modules` directory; dependencies should normally be installed from the lockfile rather than committed as vendor files.

## Planned direction

The intended SR Learning Hub roadmap is:

1. Registered-student access and authentication.
2. Admin-managed student accounts and learning content.
3. Course and lesson organization.
4. Student progress and learning history.
5. Responsive student and admin interfaces.
6. Server-side authorization and secure session handling.

These are roadmap items, not claims that the features are already implemented.

## Development principles

- Preserve upstream attribution and license obligations.
- Do not commit credentials, session secrets, database URLs, or environment files.
- Enforce authorization on the server, not only in the user interface.
- Keep student records private and restrict access to each user's permitted data.
- Add tests and CI checks as the application is brought under active development.

## Project links

- GitHub: https://github.com/ranjannsudhanshu/edu_star
- Portfolio identity: SR CyberLabs

---

*Maintained as a learning and adaptation project. Implementation status should be verified against the current source before use.*
