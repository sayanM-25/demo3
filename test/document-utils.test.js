import test from 'node:test';
import assert from 'node:assert/strict';
import { documentInput, sanitizeHtml } from '../server/document-utils.js';

test('sanitizeHtml keeps supported rich text and removes script and attributes', () => {
  const value = sanitizeHtml('<h1 onclick="bad()">Plan</h1><p>Hello <strong>team</strong></p><script>alert(1)</script>');
  assert.equal(value, '<h1>Plan</h1><p>Hello <strong>team</strong></p>alert(1)');
});

test('documentInput normalizes titles and rejects a blank title', () => {
  assert.deepEqual(documentInput({ title: '  Sprint   notes ', content: '<p>Ready</p>' }), { title: 'Sprint notes', content: '<p>Ready</p>' });
  assert.equal(documentInput({ title: '   ' }).error, 'A document title is required.');
});
