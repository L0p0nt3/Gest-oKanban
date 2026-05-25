const express = require('express');
const router  = express.Router();
const { boards, columns, tasks } = require('../database');

// GET /api/boards
router.get('/', async (req, res) => {
  try {
    const all = await boards.find({}).sort({ createdAt: 1 });
    res.json(all);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/boards
router.post('/', async (req, res) => {
  try {
    const { name, icon, color } = req.body;
    if (!name) return res.status(400).json({ error: 'Nome é obrigatório' });
    const board = await boards.insert({ name, icon: icon || '📋', color: color || '#6366f1', createdAt: new Date() });
    res.status(201).json(board);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/boards/:id
router.put('/:id', async (req, res) => {
  try {
    const { name, icon, color } = req.body;
    await boards.update({ _id: req.params.id }, { $set: { name, icon, color } });
    const board = await boards.findOne({ _id: req.params.id });
    res.json(board);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/boards/:id  (cascades via routes)
router.delete('/:id', async (req, res) => {
  try {
    // Cascade delete columns and tasks
    const cols = await columns.find({ board_id: req.params.id });
    for (const col of cols) {
      await tasks.remove({ column_id: col._id }, { multi: true });
    }
    await columns.remove({ board_id: req.params.id }, { multi: true });
    await boards.remove({ _id: req.params.id }, {});
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/boards/:id/columns
router.get('/:id/columns', async (req, res) => {
  try {
    const cols = await columns.find({ board_id: req.params.id }).sort({ position: 1 });
    res.json(cols);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/boards/:id/tasks
router.get('/:id/tasks', async (req, res) => {
  try {
    const all = await tasks.find({ board_id: req.params.id }).sort({ position: 1 });
    res.json(all);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
