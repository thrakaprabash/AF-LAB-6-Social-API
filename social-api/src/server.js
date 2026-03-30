const path = require('path');
const express = require('express');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const { engine } = require('express-handlebars');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'SV9hobBeHGagmQknT5egE1pYNchoPfA0V2oirHsKibI=';

// In-memory stores for lab/demo purposes only.
const users = [];
const posts = [];
let nextUserId = 1;
let nextPostId = 1;

// Handlebars view engine setup.
app.engine('handlebars', engine());
app.set('view engine', 'handlebars');
app.set('views', path.join(__dirname, 'views'));

// Body parsing and static files.
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
app.use(express.static(path.join(__dirname, 'public')));

// Configure multer for image uploads.
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename: (_req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});
const upload = multer({ storage });

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ message: 'Authorization header missing' });
  }

  const [, token] = authHeader.split(' ');
  if (!token) {
    return res.status(401).json({ message: 'Bearer token missing' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

// ---- Auth endpoints ----
app.post('/api/auth/register', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }

  const existing = users.find((u) => u.username === username);
  if (existing) {
    return res.status(409).json({ message: 'Username already taken' });
  }

  const user = { id: nextUserId++, username, password };
  users.push(user);

  return res.status(201).json({ id: user.id, username: user.username });
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }

  const user = users.find((u) => u.username === username && u.password === password);
  if (!user) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '2h' });
  return res.json({ token });
});

// ---- Post endpoints ----
app.get('/api/posts', (req, res) => {
  const page = Math.max(parseInt(req.query.page || '1', 10), 1);
  const limit = Math.max(parseInt(req.query.limit || '5', 10), 1);
  const start = (page - 1) * limit;
  const end = start + limit;

  const sliced = posts.slice(start, end);
  const totalPages = Math.max(1, Math.ceil(posts.length / limit));

  return res.json({
    page,
    limit,
    total: posts.length,
    totalPages,
    data: sliced
  });
});

app.get('/api/posts/:id', (req, res) => {
  const postId = Number(req.params.id);
  const post = posts.find((p) => p.id === postId);
  if (!post) {
    return res.status(404).json({ message: 'Post not found' });
  }
  return res.json(post);
});

app.post('/api/posts', authenticate, upload.single('image'), (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) {
    return res.status(400).json({ message: 'Title and content are required' });
  }

  const post = {
    id: nextPostId++,
    title,
    content,
    authorId: req.user.id,
    author: req.user.username,
    imageUrl: req.file ? `/uploads/${req.file.filename}` : null,
    createdAt: new Date().toISOString()
  };

  posts.unshift(post); // newest first
  return res.status(201).json(post);
});

app.put('/api/posts/:id', authenticate, upload.single('image'), (req, res) => {
  const postId = Number(req.params.id);
  const post = posts.find((p) => p.id === postId);
  if (!post) {
    return res.status(404).json({ message: 'Post not found' });
  }
  if (post.authorId !== req.user.id) {
    return res.status(403).json({ message: 'You can only edit your own posts' });
  }

  const { title, content } = req.body;
  if (title) post.title = title;
  if (content) post.content = content;
  if (req.file) {
    post.imageUrl = `/uploads/${req.file.filename}`;
  }

  return res.json(post);
});

app.delete('/api/posts/:id', authenticate, (req, res) => {
  const postId = Number(req.params.id);
  const idx = posts.findIndex((p) => p.id === postId);
  if (idx === -1) {
    return res.status(404).json({ message: 'Post not found' });
  }
  if (posts[idx].authorId !== req.user.id) {
    return res.status(403).json({ message: 'You can only delete your own posts' });
  }

  posts.splice(idx, 1);
  return res.status(204).send();
});

// ---- HTML pages ----
app.get('/', (req, res) => {
  const page = Math.max(parseInt(req.query.page || '1', 10), 1);
  const limit = 5;
  const start = (page - 1) * limit;
  const pagedPosts = posts.slice(start, start + limit);
  const totalPages = Math.max(1, Math.ceil(posts.length / limit));

  res.render('home', {
    posts: pagedPosts,
    page,
    hasPrev: page > 1,
    hasNext: page < totalPages,
    prevPage: page - 1,
    nextPage: page + 1,
    totalPages
  });
});

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Social API listening on http://localhost:${PORT}`);
});
