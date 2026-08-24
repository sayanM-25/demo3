import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const api = async (path, options = {}, userId) => {
  const response = await fetch(path, { ...options, headers: { 'x-user-id': userId, ...(options.headers || {}) } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || 'Request failed.');
  return body;
};

function App() {
  const [users, setUsers] = useState([]);
  const [userId, setUserId] = useState(localStorage.getItem('papertrail-user') || 'u-alice');
  const [documents, setDocuments] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('');
  const [sharing, setSharing] = useState(false);
  const [loading, setLoading] = useState(true);
  const editor = useRef(null);
  const active = documents.find((doc) => doc.id === activeId);
  const isOwner = active?.ownerId === userId;

  useEffect(() => { localStorage.setItem('papertrail-user', userId); }, [userId]);
  useEffect(() => { (async () => {
    try {
      const [people, docs] = await Promise.all([fetch('/api/users').then((r) => r.json()), api('/api/documents', {}, userId)]);
      setUsers(people); setDocuments(docs); selectDocument(docs[0]);
    } catch (error) { setStatus(error.message); }
    finally { setLoading(false); }
  })(); }, [userId]);

  function selectDocument(doc) {
    setActiveId(doc?.id || null); setTitle(doc?.title || '');
    if (editor.current) editor.current.innerHTML = doc?.content || '';
    setStatus(''); setSharing(false);
  }
  function updateDoc(doc) {
    setDocuments((items) => [doc, ...items.filter((item) => item.id !== doc.id)]);
    selectDocument(doc);
  }
  async function createDocument() {
    try { updateDoc(await api('/api/documents', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: 'Untitled document', content: '<p>Start writing here…</p>' }) }, userId)); }
    catch (error) { setStatus(error.message); }
  }
  async function save() {
    if (!active || !isOwner) return;
    try {
      setStatus('Saving…');
      const doc = await api(`/api/documents/${active.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title, content: editor.current?.innerHTML || '' }) }, userId);
      updateDoc(doc); setStatus('Saved just now');
    } catch (error) { setStatus(error.message); }
  }
  function command(name, value) { editor.current?.focus(); document.execCommand(name, false, value); }
  async function importFile(event) {
    const file = event.target.files?.[0]; if (!file) return;
    const data = new FormData(); data.append('file', file);
    try { updateDoc(await api('/api/documents/import', { method: 'POST', body: data }, userId)); setStatus(`Imported ${file.name}`); }
    catch (error) { setStatus(error.message); }
    event.target.value = '';
  }
  async function share(recipientId) {
    if (!recipientId || !active) return;
    try { const doc = await api(`/api/documents/${active.id}/share`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: recipientId }) }, userId); updateDoc(doc); setStatus('Access granted'); }
    catch (error) { setStatus(error.message); }
  }

  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">P</span><span>Papertrail</span></div>
      <label className="account-label">Viewing workspace as
        <select value={userId} onChange={(e) => setUserId(e.target.value)}>{users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}</select>
      </label>
      <button className="primary new-button" onClick={createDocument}>＋ New document</button>
      <label className="import-button">⇧ Import text or Markdown<input type="file" accept=".txt,.md,text/plain,text/markdown" onChange={importFile} /></label>
      <p className="hint">Imports support .txt and .md files up to 2 MB.</p>
      <div className="library-title"><span>Your library</span><span>{documents.length}</span></div>
      <nav>{loading ? <p className="loading">Loading documents…</p> : documents.map((doc) => <button className={`doc-row ${doc.id === activeId ? 'selected' : ''}`} key={doc.id} onClick={() => selectDocument(doc)}>
        <span className="doc-icon">▤</span><span className="doc-info"><strong>{doc.title}</strong><small>{doc.ownerId === userId ? 'Owned by you' : `Shared by ${doc.owner?.name?.split(' ')[0] || 'a teammate'}`}</small></span>
      </button>)}</nav>
      <div className="sidebar-foot">Local demo workspace<br />Your documents persist in <code>data/workspace.json</code>.</div>
    </aside>
    <section className="workspace">
      {active ? <>
        <header className="topbar">
          <div className="crumb"><span className={isOwner ? 'owned-pill' : 'shared-pill'}>{isOwner ? 'Owner' : 'Shared'}</span>{!isOwner && <span>Read-only</span>}</div>
          <div className="actions"><span className={`save-status ${status.includes('wrong') || status.includes('required') ? 'error' : ''}`}>{status}</span>{isOwner && <button className="secondary" onClick={() => setSharing(!sharing)}>Share</button>}<button className="primary" disabled={!isOwner} onClick={save}>Save</button></div>
        </header>
        {sharing && <section className="share-panel"><div><strong>Share “{active.title}”</strong><p>Give another demo user access to view this document.</p></div><select defaultValue="" onChange={(e) => share(e.target.value)}><option value="" disabled>Choose a teammate…</option>{users.filter((person) => person.id !== userId && !active.shares.includes(person.id)).map((person) => <option key={person.id} value={person.id}>{person.name} · {person.email}</option>)}</select><div className="avatars">{active.sharedWith.length ? active.sharedWith.map((person) => <span title={person.name} key={person.id}>{person.name[0]}</span>) : <em>Only you have access</em>}</div></section>}
        <div className="document-wrap"><article className="document-card">
          <input className="title-input" value={title} onChange={(e) => setTitle(e.target.value)} disabled={!isOwner} aria-label="Document title" />
          <div className="owner-line">{isOwner ? 'You own this document' : `Owned by ${active.owner?.name}`} · Last updated {new Date(active.updatedAt).toLocaleString()}</div>
          {isOwner && <div className="toolbar" aria-label="Formatting tools"><button onClick={() => command('bold')}><b>B</b></button><button onClick={() => command('italic')}><i>I</i></button><button onClick={() => command('underline')}><u>U</u></button><i className="tool-divider" /><button onClick={() => command('formatBlock', 'h1')}>H1</button><button onClick={() => command('formatBlock', 'h2')}>H2</button><i className="tool-divider" /><button onClick={() => command('insertUnorderedList')}>• List</button><button onClick={() => command('insertOrderedList')}>1. List</button></div>}
          <div ref={editor} className={`editor ${!isOwner ? 'readonly' : ''}`} contentEditable={isOwner} suppressContentEditableWarning dangerouslySetInnerHTML={{ __html: active.content }} />
          {active.attachments?.length > 0 && <div className="attachments"><strong>Imported from</strong>{active.attachments.map((file, index) => <span key={index}>↥ {file.name}</span>)}</div>}
        </article></div>
      </> : <div className="empty"><div>▤</div><h1>Nothing open yet</h1><p>Create a document or import a text file to begin.</p><button className="primary" onClick={createDocument}>Create document</button></div>}
    </section>
  </main>;
}

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
