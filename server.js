const express = require('express');
const path = require('path');
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory store — data resets on restart; not safe for concurrent writes in production
let books = [
  { id: 1, title: 'The Pragmatic Programmer', author: 'Hunt & Thomas', year: 1999, available: true },
  { id: 2, title: 'Clean Code', author: 'Robert C. Martin', year: 2008, available: true },
  { id: 3, title: 'Design Patterns', author: 'Gang of Four', year: 1994, available: true },
];
let nextId = 4;

function parseId(param) {
  const id = parseInt(param, 10);
  return Number.isNaN(id) ? null : id;
}

app.get('/books', (req, res) => {
  res.json(books);
});

app.get('/books/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) return res.status(400).json({ error: 'id must be a number' });
  const book = books.find(b => b.id === id);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.json(book);
});

app.post('/books', (req, res) => {
  const { title, author, year, available = true } = req.body;
  if (!title || !author) {
    return res.status(400).json({ error: 'title and author are required' });
  }
  if (year !== undefined && typeof year !== 'number') {
    return res.status(400).json({ error: 'year must be a number' });
  }
  if (typeof available !== 'boolean') {
    return res.status(400).json({ error: 'available must be a boolean' });
  }
  const book = { id: nextId++, title, author, year, available };
  books.push(book);
  res.status(201).json(book);
});

app.put('/books/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) return res.status(400).json({ error: 'id must be a number' });
  const index = books.findIndex(b => b.id === id);
  if (index === -1) return res.status(404).json({ error: 'Book not found' });
  const { title, author, year, available } = req.body;
  if (year !== undefined && typeof year !== 'number') {
    return res.status(400).json({ error: 'year must be a number' });
  }
  if (available !== undefined && typeof available !== 'boolean') {
    return res.status(400).json({ error: 'available must be a boolean' });
  }
  const updates = {};
  if (title !== undefined) updates.title = title;
  if (author !== undefined) updates.author = author;
  if (year !== undefined) updates.year = year;
  if (available !== undefined) updates.available = available;
  books[index] = { ...books[index], ...updates };
  res.json(books[index]);
});

app.delete('/books/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) return res.status(400).json({ error: 'id must be a number' });
  const index = books.findIndex(b => b.id === id);
  if (index === -1) return res.status(404).json({ error: 'Book not found' });
  books.splice(index, 1);
  res.status(204).send();
});

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  const server = app.listen(PORT, () => console.log(`Library API running on port ${PORT}`));
  process.on('SIGTERM', () => server.close(() => process.exit(0)));
}

module.exports = app;
