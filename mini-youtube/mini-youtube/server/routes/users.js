const express = require('express');
const db = require('../database');
const router = express.Router();

router.get('/', (req, res) => {
  res.json(db.prepare('SELECT id, username, display_name, bio, created_at FROM users ORDER BY id DESC').all());
});

router.get('/:id', (req, res) => {
  const user = db.prepare('SELECT id, username, display_name, bio, created_at FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User tidak ditemukan' });
  res.json(user);
});

module.exports = router;
