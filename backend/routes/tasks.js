const express = require('express');
const router  = express.Router();
const { tasks } = require('../database');

// POST /api/tasks
router.post('/', async (req, res) => {
  try {
    const { column_id, board_id, title, description, priority, due_date, assignee, tags, images, checklist } = req.body;
    if (!column_id || !board_id || !title)
      return res.status(400).json({ error: 'column_id, board_id e title são obrigatórios' });

    const existing = await tasks.find({ column_id });
    const task = await tasks.insert({
      column_id, board_id, title,
      description: description || '',
      priority:    priority    || 'Média',
      due_date:    due_date    || null,
      assignee:    assignee    || '',
      tags:        Array.isArray(tags)       ? tags       : [],
      images:      Array.isArray(images)     ? images     : [],
      checklist:   Array.isArray(checklist)  ? checklist  : [],
      position:    existing.length,
      createdAt: new Date()
    });
    res.status(201).json(task);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/tasks/:id
router.put('/:id', async (req, res) => {
  try {
    const { title, description, priority, due_date, assignee, tags, images, checklist, column_id } = req.body;
    const update = {
      title,
      description: description || '',
      priority:    priority    || 'Média',
      due_date:    due_date    || null,
      assignee:    assignee    || '',
      tags:        Array.isArray(tags)       ? tags       : [],
      images:      Array.isArray(images)     ? images     : [],
      checklist:   Array.isArray(checklist)  ? checklist  : []
    };
    if (column_id) update.column_id = column_id;
    await tasks.update({ _id: req.params.id }, { $set: update });
    const task = await tasks.findOne({ _id: req.params.id });
    res.json(task);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/tasks/:id/move
router.put('/:id/move', async (req, res) => {
  try {
    const { column_id, position } = req.body;
    await tasks.update({ _id: req.params.id }, { $set: { column_id, position: position ?? 0 } });
    const task = await tasks.findOne({ _id: req.params.id });
    res.json(task);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/tasks/:id
router.delete('/:id', async (req, res) => {
  try {
    await tasks.remove({ _id: req.params.id }, {});
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
