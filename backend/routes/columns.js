const express = require('express');
const router  = express.Router();
const { columns, tasks } = require('../database');

// POST /api/columns
router.post('/', async (req, res) => {
  try {
    const { board_id, name, color } = req.body;
    if (!board_id || !name) return res.status(400).json({ error: 'board_id e name são obrigatórios' });
    const existing = await columns.find({ board_id });
    const position = existing.length;
    const col = await columns.insert({ board_id, name, color: color || '#6366f1', position, createdAt: new Date() });
    res.status(201).json(col);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/columns/:id
router.put('/:id', async (req, res) => {
  try {
    const { name, color } = req.body;
    await columns.update({ _id: req.params.id }, { $set: { name, color } });
    const col = await columns.findOne({ _id: req.params.id });
    res.json(col);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/columns/:id
router.delete('/:id', async (req, res) => {
  try {
    await tasks.remove({ column_id: req.params.id }, { multi: true });
    await columns.remove({ _id: req.params.id }, {});
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
