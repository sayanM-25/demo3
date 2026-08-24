# Papertrail

Papertrail is a small collaborative writing workspace. It demonstrates document creation, browser-based rich-text editing, file import, persistence, and a simple sharing model without requiring a real account system.

## Run locally

Prerequisite: Node.js 20 or later.

```bash
npm install
npm run dev
```

Open the URL Vite prints (normally `http://localhost:5173`). The API runs on port 3001. On the first request the app creates `data/workspace.json`; this is the local persistence layer. Do not delete that file if you want to retain local documents and shares.

For a production-style run:

```bash
npm run build
npm start
```

Then open `http://localhost:3001`.

## What to try

1. Switch the demo identity in the left sidebar (Alice, Bob, and Carol).
2. Create a document, format text using the toolbar, then save and refresh.
3. As Alice, open the welcome document and share it with Carol. Switch to Carol to see it under the **Shared** label. Shared documents are deliberately read-only.
4. Import a `.txt` or `.md` file (maximum 2 MB). It becomes a new editable document and retains a small import reference.

Only `.txt` and `.md` imports are supported. This is stated in the UI and enforced by the API.

## Tests

```bash
npm test
```

The included tests cover document validation and rich-text sanitization—the boundary that protects persisted editor content from unsupported markup.

## Deploy

This repository includes `render.yaml` for a Render web-service deployment. Push the project to a Git provider, create a new Render Blueprint from that repository, and deploy. Render will use `npm install && npm run build` and then `npm start`.

The built service serves both the React application and API from one Node process. For durable hosted storage, attach a persistent disk at the project root (the default JSON store is `data/workspace.json`); otherwise a platform restart may reset saved data. This configuration is deployment-ready, but publishing it requires access to the deployer's Render account.

## Architecture notes

The application favors a compact, reviewable architecture:

- **React + Vite** renders a focused writing workspace. A native `contentEditable` surface plus a concise toolbar covers the requested formatting without introducing a large editor dependency.
- **Express** owns validation, authorization decisions, imports, and document mutations. The browser never gets to decide whether someone may edit or share a document.
- **JSON file storage** keeps documents, owners, share lists, formatting HTML, and import metadata across refreshes and server restarts. It keeps the demo runnable with one command; a production version would replace `store.js` with a database repository.
- **Demo identity switching** makes the owner/shared distinction easy to verify. Owners can edit and share; recipients can reopen and read shared documents.

The API sanitizes the small rich-text allowlist before persisting it, limits import size, rejects unknown accounts, and returns clear errors for invalid titles, permissions, and files.
