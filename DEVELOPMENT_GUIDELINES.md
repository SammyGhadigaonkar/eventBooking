# Development Guidelines

## Code Style & Conventions
- Use modern **ES Modules** (`import`/`export`, `"type": "module"`).
- Prefer small, readable, single-responsibility modules and functions.
- Backend routes follow `route → validate → auth/rbac → controller → service/model`.
- Never swallow errors silently; throw `ApiError(statusCode, code, message, details)` and let the central `errorHandler` format responses consistently.
- Frontend apps must always show explicit **loading**, **empty**, and **error** states.
- Use Tailwind CSS utility classes and centralized theme tokens rather than ad-hoc inline styles.

## API Response Contract
- Success: `{ success: true, data, meta? }`
- Error: `{ success: false, error: { code, message, details? }, requestId }`
- List endpoints accept: `page`, `limit` (max 100), `search`, `sortBy`, `sortOrder`, plus allowlisted resource filters.

## Branching & Commit Style
- Branch from `main` for features/fixes (`feat/...`, `fix/...`, `docs/...`).
- Use Conventional Commits (`feat(api): add atomic ticket hold`, `fix(website): handle expired hold timer`).
- Update `CHANGELOG.md` and `PROJECT_CONTEXT.md` on meaningful milestones.

## Running Checks Before Pushing
```bash
npm run test:all
npm run build
```
