const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('./server');

let server;
let base;
let createdId;

before(() => new Promise(resolve => {
  server = app.listen(0, () => {
    base = `http://localhost:${server.address().port}`;
    resolve();
  });
}));

after(() => new Promise(resolve => server.close(resolve)));

// GET /books
test('GET /books returns all books', async () => {
  const res = await fetch(`${base}/books`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.ok(Array.isArray(body));
  assert.equal(body.length, 2);
});

// GET /books/:id
test('GET /books/:id returns 400 for non-numeric id', async () => {
  const res = await fetch(`${base}/books/abc`);
  assert.equal(res.status, 400);
});

test('GET /books/:id returns 404 for unknown id', async () => {
  const res = await fetch(`${base}/books/999`);
  assert.equal(res.status, 404);
});

test('GET /books/:id returns the book', async () => {
  const res = await fetch(`${base}/books/1`);
  assert.equal(res.status, 200);
  const book = await res.json();
  assert.equal(book.id, 1);
  assert.equal(book.title, 'The Pragmatic Programmer');
});

// POST /books
test('POST /books returns 400 when title or author missing', async () => {
  const res = await fetch(`${base}/books`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'No Author' }),
  });
  assert.equal(res.status, 400);
});

test('POST /books returns 400 for non-number year', async () => {
  const res = await fetch(`${base}/books`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'T', author: 'A', year: 'not-a-number' }),
  });
  assert.equal(res.status, 400);
});

test('POST /books returns 400 for non-boolean available', async () => {
  const res = await fetch(`${base}/books`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'T', author: 'A', available: 'yes' }),
  });
  assert.equal(res.status, 400);
});

test('POST /books creates a book', async () => {
  const res = await fetch(`${base}/books`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'SICP', author: 'Abelson', year: 1996, available: true }),
  });
  assert.equal(res.status, 201);
  const book = await res.json();
  assert.equal(book.title, 'SICP');
  assert.equal(book.author, 'Abelson');
  assert.equal(book.year, 1996);
  assert.equal(book.available, true);
  assert.ok(typeof book.id === 'number');
  createdId = book.id;
});

// PUT /books/:id
test('PUT /books/:id returns 400 for non-numeric id', async () => {
  const res = await fetch(`${base}/books/abc`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'X' }),
  });
  assert.equal(res.status, 400);
});

test('PUT /books/:id returns 404 for unknown id', async () => {
  const res = await fetch(`${base}/books/999`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'X' }),
  });
  assert.equal(res.status, 404);
});

test('PUT /books/:id returns 400 for invalid year type', async () => {
  const res = await fetch(`${base}/books/${createdId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ year: 'bad' }),
  });
  assert.equal(res.status, 400);
});

test('PUT /books/:id returns 400 for invalid available type', async () => {
  const res = await fetch(`${base}/books/${createdId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ available: 'nope' }),
  });
  assert.equal(res.status, 400);
});

test('PUT /books/:id ignores unknown fields', async () => {
  const res = await fetch(`${base}/books/${createdId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'SICP Updated', hack: 'ignored' }),
  });
  assert.equal(res.status, 200);
  const book = await res.json();
  assert.equal(book.title, 'SICP Updated');
  assert.equal(book.hack, undefined);
});

test('PUT /books/:id updates known fields only', async () => {
  const res = await fetch(`${base}/books/${createdId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ available: false }),
  });
  assert.equal(res.status, 200);
  const book = await res.json();
  assert.equal(book.available, false);
  assert.equal(book.title, 'SICP Updated');
});

// DELETE /books/:id
test('DELETE /books/:id returns 400 for non-numeric id', async () => {
  const res = await fetch(`${base}/books/abc`, { method: 'DELETE' });
  assert.equal(res.status, 400);
});

test('DELETE /books/:id returns 404 for unknown id', async () => {
  const res = await fetch(`${base}/books/999`, { method: 'DELETE' });
  assert.equal(res.status, 404);
});

test('DELETE /books/:id deletes the book', async () => {
  const res = await fetch(`${base}/books/${createdId}`, { method: 'DELETE' });
  assert.equal(res.status, 204);
  const check = await fetch(`${base}/books/${createdId}`);
  assert.equal(check.status, 404);
});
