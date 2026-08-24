import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const base = path.dirname(fileURLToPath(import.meta.url));
const dataDirectory = path.resolve(base, '../data');
const dataFile = path.join(dataDirectory, 'workspace.json');

const seed = {
  users: [
    { id: 'u-alice', name: 'Alice Morgan', email: 'alice@papertrail.local' },
    { id: 'u-bob', name: 'Bob Chen', email: 'bob@papertrail.local' },
    { id: 'u-carol', name: 'Carol Singh', email: 'carol@papertrail.local' }
  ],
  documents: [
    {
      id: 'welcome-doc', title: 'Welcome to Papertrail', ownerId: 'u-alice',
      content: '<h1>A calmer place to write</h1><p>Papertrail keeps drafts, imports, and collaborators together.</p><ul><li>Use the toolbar to format your draft</li><li>Invite Bob or Carol to share it</li><li>Import a <strong>.txt</strong> or <strong>.md</strong> file when you want a head start</li></ul>',
      shares: ['u-bob'], attachments: [], createdAt: '2026-08-20T09:00:00.000Z', updatedAt: '2026-08-20T09:00:00.000Z'
    }
  ]
};

export function readStore() {
  if (!fs.existsSync(dataFile)) {
    fs.mkdirSync(dataDirectory, { recursive: true });
    fs.writeFileSync(dataFile, JSON.stringify(seed, null, 2));
    return structuredClone(seed);
  }
  return JSON.parse(fs.readFileSync(dataFile, 'utf8'));
}

export function writeStore(data) {
  fs.mkdirSync(dataDirectory, { recursive: true });
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}
