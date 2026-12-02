const express = require('express');
const db = require('../database');
const router = express.Router();

router.get('/', (req, res) => {
  const q = String(req.query.q || '').trim();
  const sql = q
    ? `SELECT v.*, u.display_name, u.username FROM videos v JOIN users u ON u.id=v.user_id WHERE v.title LIKE ? OR v.description LIKE ? ORDER BY v.created_at DESC`
    : `SELECT v.*, u.display_name, u.username FROM videos v JOIN users u ON u.id=v.user_id ORDER BY v.created_at DESC`;
  const params = q ? [`%${q}%`, `%${q}%`] : [];
  res.json(db.prepare(sql).all(...params));
});

router.get('/:id', (req, res) => {
  const video = db.prepare(`SELECT v.*, u.display_name, u.username FROM videos v JOIN users u ON u.id=v.user_id WHERE v.id=?`).get(req.params.id);
  if (!video) return res.status(404).json({ error: 'Video tidak ditemukan' });
  res.json(video);
});

router.post('/:id/view', (req, res) => {
  const result = db.prepare('UPDATE videos SET views = views + 1 WHERE id = ?').run(req.params.id);
  if (!result.changes) return res.status(404).json({ error: 'Video tidak ditemukan' });
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  const video = db.prepare('SELECT filename FROM videos WHERE id=?').get(req.params.id);
  if (!video) return res.status(404).json({ error: 'Video tidak ditemukan' });
  db.prepare('DELETE FROM videos WHERE id=?').run(req.params.id);
  const fs = require('fs');
  const path = require('path');
  const file = path.join(__dirname, '..', '..', 'uploads', 'videos', video.filename);
  if (fs.existsSync(file)) fs.unlinkSync(file);
  res.json({ ok: true });
});

module.exports = router;
