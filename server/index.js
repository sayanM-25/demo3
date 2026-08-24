import express from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { nanoid } from 'nanoid';
import { documentInput, isSupportedImport, sanitizeHtml } from './document-utils.js';
import { readStore, writeStore } from './store.js';

const app = express();
const uploadDir = path.resolve('uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ dest: uploadDir, limits: { fileSize: 2 * 1024 * 1024 } });
app.use(express.json({ limit: '250kb' }));

function user(req, res) {
  const account = readStore().users.find((item) => item.id === req.header('x-user-id'));
  if (!account) { res.status(401).json({ error: 'Choose a valid demo account.' }); return null; }
  return account;
}
function accessible(doc, userId) { return doc.ownerId === userId || doc.shares.includes(userId); }
function view(doc, data) {
  const owner = data.users.find((item) => item.id === doc.ownerId);
  return { ...doc, owner, sharedWith: data.users.filter((item) => doc.shares.includes(item.id)) };
}

app.get('/api/users', (_req, res) => res.json(readStore().users));
app.get('/api/documents', (req, res) => {
  const account = user(req, res); if (!account) return;
  const data = readStore();
  res.json(data.documents.filter((doc) => accessible(doc, account.id)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map((doc) => view(doc, data)));
});
app.post('/api/documents', (req, res) => {
  const account = user(req, res); if (!account) return;
  const input = documentInput(req.body); if (input.error) return res.status(400).json(input);
  const data = readStore(); const now = new Date().toISOString();
  const doc = { id: nanoid(10), ...input, ownerId: account.id, shares: [], attachments: [], createdAt: now, updatedAt: now };
  data.documents.push(doc); writeStore(data); res.status(201).json(view(doc, data));
});
app.patch('/api/documents/:id', (req, res) => {
  const account = user(req, res); if (!account) return;
  const data = readStore(); const doc = data.documents.find((item) => item.id === req.params.id);
  if (!doc) return res.status(404).json({ error: 'Document not found.' });
  if (doc.ownerId !== account.id) return res.status(403).json({ error: 'Only the owner can edit this document.' });
  const input = documentInput({ title: req.body.title ?? doc.title, content: req.body.content ?? doc.content });
  if (input.error) return res.status(400).json(input);
  Object.assign(doc, input, { updatedAt: new Date().toISOString() }); writeStore(data); res.json(view(doc, data));
});
app.post('/api/documents/:id/share', (req, res) => {
  const account = user(req, res); if (!account) return;
  const data = readStore(); const doc = data.documents.find((item) => item.id === req.params.id);
  const recipient = data.users.find((item) => item.id === req.body.userId);
  if (!doc) return res.status(404).json({ error: 'Document not found.' });
  if (doc.ownerId !== account.id) return res.status(403).json({ error: 'Only the owner can manage access.' });
  if (!recipient || recipient.id === account.id) return res.status(400).json({ error: 'Choose another valid workspace member.' });
  if (!doc.shares.includes(recipient.id)) doc.shares.push(recipient.id);
  doc.updatedAt = new Date().toISOString(); writeStore(data); res.json(view(doc, data));
});
app.post('/api/documents/import', upload.single('file'), (req, res) => {
  const account = user(req, res); if (!account) return;
  if (!isSupportedImport(req.file)) return res.status(400).json({ error: 'Only .txt and .md files up to 2 MB can be imported.' });
  const raw = fs.readFileSync(req.file.path, 'utf8'); fs.unlinkSync(req.file.path);
  const data = readStore(); const now = new Date().toISOString();
  const title = path.basename(req.file.originalname, path.extname(req.file.originalname)).slice(0, 120) || 'Untitled import';
  const lines = raw.split(/\r?\n/).map((line) => `<p>${line.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]) || '<br>'}</p>`).join('');
  const doc = { id: nanoid(10), title, content: sanitizeHtml(lines), ownerId: account.id, shares: [], attachments: [{ name: req.file.originalname, importedAt: now }], createdAt: now, updatedAt: now };
  data.documents.push(doc); writeStore(data); res.status(201).json(view(doc, data));
});

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) return res.status(400).json({ error: 'Upload failed: files must be smaller than 2 MB.' });
  console.error(err); res.status(500).json({ error: 'Something went wrong. Please try again.' });
});
app.use(express.static(path.resolve('dist')));
app.get(/.*/, (_req, res) => res.sendFile(path.resolve('dist/index.html')));

const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`Papertrail server listening on ${port}`));
