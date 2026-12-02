const express = require('express');
const db = require('../database');
const router = express.Router();

router.get('/', (req, res) => {
  const q = String(req.query.q || '').trim();
  const sql = q
    ? `SELECT p.*, u.display_name, u.username FROM photos p JOIN users u ON u.id=p.user_id WHERE p.title LIKE ? OR p.description LIKE ? ORDER BY p.created_at DESC`
    : `SELECT p.*, u.display_name, u.username FROM photos p JOIN users u ON u.id=p.user_id ORDER BY p.created_at DESC`;
  const params = q ? [`%${q}%`, `%${q}%`] : [];
  res.json(db.prepare(sql).all(...params));
});

router.get('/:id', (req, res) => {
  const photo = db.prepare(`SELECT p.*, u.display_name, u.username FROM photos p JOIN users u ON u.id=p.user_id WHERE p.id=?`).get(req.params.id);
  if (!photo) return res.status(404).json({ error: 'Foto tidak ditemukan' });
  res.json(photo);
});

router.delete('/:id', (req, res) => {
  const photo = db.prepare('SELECT filename FROM photos WHERE id=?').get(req.params.id);
  if (!photo) return res.status(404).json({ error: 'Foto tidak ditemukan' });
  db.prepare('DELETE FROM photos WHERE id=?').run(req.params.id);
  const fs = require('fs');
  const path = require('path');
  const file = path.join(__dirname, '..', '..', 'uploads', 'photos', photo.filename);
  if (fs.existsSync(file)) fs.unlinkSync(file);
  res.json({ ok: true });
});

module.exports = router;
