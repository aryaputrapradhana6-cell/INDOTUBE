const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;
const root = path.join(__dirname, '..');

for (const dir of [path.join(root, 'uploads', 'videos'), path.join(root, 'uploads', 'photos')]) fs.mkdirSync(dir, { recursive: true });

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(root, 'uploads')));
app.use(express.static(path.join(root, 'public')));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(root, 'uploads', req.body.type === 'photo' ? 'photos' : 'videos')),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const base = path.basename(file.originalname, ext).replace(/[^a-z0-9-_]/gi, '-').slice(0, 50);
    cb(null, `${Date.now()}-${base || 'file'}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 1024 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const isVideo = /^video\//.test(file.mimetype);
    const isImage = /^image\//.test(file.mimetype);
    const type = req.body.type;
    if ((type === 'video' && isVideo) || (type === 'photo' && isImage)) return cb(null, true);
    cb(new Error('Tipe file tidak sesuai'));
  }
});

app.use('/api/videos', require('./routes/videos'));
app.use('/api/photos', require('./routes/photos'));
app.use('/api/users', require('./routes/users'));

app.post('/api/upload', upload.single('media'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'File belum dipilih' });
  const type = req.body.type;
  const title = String(req.body.title || '').trim();
  const description = String(req.body.description || '').trim();
  const userId = Number(req.body.user_id || 1);
  if (!title) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: 'Judul wajib diisi' });
  }
  if (type === 'video') {
    const info = db.prepare('INSERT INTO videos (title, description, filename, user_id) VALUES (?, ?, ?, ?)').run(title, description, req.file.filename, userId);
    return res.status(201).json({ id: info.lastInsertRowid, type, title, filename: req.file.filename });
  }
  if (type === 'photo') {
    const info = db.prepare('INSERT INTO photos (title, description, filename, user_id) VALUES (?, ?, ?, ?)').run(title, description, req.file.filename, userId);
    return res.status(201).json({ id: info.lastInsertRowid, type, title, filename: req.file.filename });
  }
  fs.unlinkSync(req.file.path);
  res.status(400).json({ error: 'Type harus video atau photo' });
});

app.get('/api/stats', (req, res) => {
  res.json({ videos: db.prepare('SELECT COUNT(*) count FROM videos').get().count, photos: db.prepare('SELECT COUNT(*) count FROM photos').get().count, users: db.prepare('SELECT COUNT(*) count FROM users').get().count });
});

app.get('/watch/:id', (req, res) => res.sendFile(path.join(root, 'public', 'watch.html')));
app.get('/profile/:id', (req, res) => res.sendFile(path.join(root, 'public', 'profile.html')));
app.get('*splat', (req, res) => res.sendFile(path.join(root, 'public', 'index.html')));

app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(400).json({ error: err.message || 'Terjadi kesalahan server' });
});

app.listen(PORT, () => console.log(`MiniTube berjalan di http://localhost:${PORT}`));
