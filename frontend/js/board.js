/* board.js — Kanban Board Rendering & Drag-and-Drop */

const Board = (() => {
  let _currentBoard = null;
  let _columns      = [];
  let _tasks        = [];
  let _draggedTask  = null;
  let _searchQuery    = '';
  let _priorityFilter = '';
  let _columnFilter   = '';

  /* ============================================================
     PUBLIC: Load a board
     ============================================================ */
  async function loadBoard(board) {
    _currentBoard = board;
    document.getElementById('emptyState').style.display   = 'none';
    document.getElementById('kanbanBoard').style.display  = 'flex';
    document.getElementById('boardTitle').textContent      = board.name;
    document.getElementById('boardIconDisplay').textContent = board.icon;
    document.getElementById('btnAddTask').disabled         = false;

    // Show loading state
    document.getElementById('columnsContainer').innerHTML =
      '<div class="loading-spinner"><div class="spinner"></div> Carregando...</div>';

    const [cols, tasks] = await Promise.all([
      api.getBoardColumns(board._id),
      api.getBoardTasks(board._id)
    ]);

    _columns = cols;
    _tasks   = tasks;
    _columnFilter = '';
    _refreshColumnFilter();
    _renderBoard();
  }

  /* ============================================================
     PRIVATE: Render the full board
     ============================================================ */
  function _renderBoard() {
    const container = document.getElementById('columnsContainer');
    container.innerHTML = '';

    const filtered = _getFilteredTasks();
    const visibleCols = _columnFilter
      ? _columns.filter(c => c._id === _columnFilter)
      : _columns;

    visibleCols.forEach(col => {
      const colTasks = filtered.filter(t => t.column_id === col._id);
      container.appendChild(_renderColumn(col, colTasks));
    });
  }

  function _refreshColumnFilter() {
    const sel = document.getElementById('columnFilter');
    if (!sel) return;
    sel.innerHTML = '<option value="">Todas colunas</option>';
    _columns.forEach(col => {
      const opt = document.createElement('option');
      opt.value = col._id;
      opt.textContent = col.name;
      sel.appendChild(opt);
    });
    sel.value = _columnFilter;
  }

  /* ============================================================
     PRIVATE: Render one column
     ============================================================ */
  function _renderColumn(col, colTasks) {
    const el = document.createElement('div');
    el.className = 'kanban-column';
    el.dataset.columnId = col._id;

    el.innerHTML = `
      <div class="column-header">
        <span class="column-color-dot" style="background:${col.color}; color:${col.color}"></span>
        <span class="column-name" title="${_esc(col.name)}">${_esc(col.name)}</span>
        <span class="column-count">${colTasks.length}</span>
        <div class="column-actions">
          <button class="column-action-btn" id="col-edit-${col._id}" title="Editar coluna" aria-label="Editar coluna">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button class="column-action-btn danger" id="col-del-${col._id}" title="Excluir coluna" aria-label="Excluir coluna">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6l-1 14H6L5 6m3 0V4h8v2"/>
            </svg>
          </button>
        </div>
      </div>
      <div class="cards-list" data-column-id="${col._id}"></div>
      <button class="btn-add-task-col" id="col-add-${col._id}" aria-label="Adicionar tarefa na coluna ${_esc(col.name)}">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Adicionar tarefa
      </button>
    `;

    // Bind column buttons
    el.querySelector(`#col-edit-${col._id}`).addEventListener('click', () => Modal.openColumnModal(col));
    el.querySelector(`#col-del-${col._id}`).addEventListener('click', () => deleteColumn(col._id));
    el.querySelector(`#col-add-${col._id}`).addEventListener('click', () => Modal.openTaskModal(null, col._id));

    // Drag events on the cards list
    const cardsList = el.querySelector('.cards-list');
    _setupDropZone(cardsList, col._id);

    // Render cards
    colTasks.forEach(task => cardsList.appendChild(_renderCard(task)));

    return el;
  }

  /* ============================================================
     PRIVATE: Render one task card
     ============================================================ */
  function _renderCard(task) {
    const el = document.createElement('div');
    el.className = 'task-card';
    el.draggable = true;
    el.dataset.taskId = task._id;

    // Priority colour for left border
    const priorityColors = { Alta: '#f43f5e', Média: '#f59e0b', Baixa: '#10b981' };
    el.style.setProperty('--priority-color', priorityColors[task.priority] || '#6366f1');

    // Parse tags (NeDB stores arrays natively; JSON string fallback for safety)
    let tags = [];
    try {
      tags = Array.isArray(task.tags) ? task.tags : JSON.parse(task.tags || '[]');
    } catch (e) { tags = []; }

    const tagsHtml = tags.length
      ? `<div class="task-card-tags">${tags.slice(0, 3).map(t => `<span class="task-tag">${_esc(t.trim())}</span>`).join('')}</div>`
      : '';

    const descHtml = task.description
      ? `<p class="task-card-desc">${_esc(task.description)}</p>`
      : '';

    const dueDateHtml = task.due_date ? _renderDueDate(task.due_date) : '';

    const avatarHtml = task.assignee
      ? `<div class="assignee-avatar" title="${_esc(task.assignee)}">${task.assignee.charAt(0).toUpperCase()}</div>`
      : '';

    let checklistBadgeHtml = '';
    if (Array.isArray(task.checklist) && task.checklist.length > 0) {
      const total   = task.checklist.length;
      const done    = task.checklist.filter(i => i.done).length;
      const allDone = done === total;
      checklistBadgeHtml = `
        <span class="task-checklist-badge${allDone ? ' all-done' : ''}">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
          ${done}/${total}
        </span>`;
    }

    el.innerHTML = `
      <p class="task-card-title">${_esc(task.title)}</p>
      ${descHtml}
      ${tagsHtml}
      <div class="task-card-footer">
        <div class="task-card-meta">
          <span class="priority-badge ${task.priority}">${_priorityDot(task.priority)} ${task.priority}</span>
          ${checklistBadgeHtml}
          ${dueDateHtml}
        </div>
        ${avatarHtml}
      </div>
    `;

    // Click → edit modal
    el.addEventListener('click', () => Modal.openTaskModal(task));  // task has _id

    // Drag events
    el.addEventListener('dragstart', e => {
      _draggedTask = task;
      el.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(task._id));
    });

    el.addEventListener('dragend', () => {
      el.classList.remove('dragging');
      _draggedTask = null;
      document.querySelectorAll('.drag-over').forEach(x => x.classList.remove('drag-over'));
    });

    return el;
  }

  /* ============================================================
     PRIVATE: Drop zone setup for a column's cards list
     ============================================================ */
  function _setupDropZone(cardsList, columnId) {
    cardsList.addEventListener('dragover', e => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      cardsList.closest('.kanban-column').classList.add('drag-over');
    });

    cardsList.addEventListener('dragleave', e => {
      if (!cardsList.contains(e.relatedTarget)) {
        cardsList.closest('.kanban-column').classList.remove('drag-over');
      }
    });

    cardsList.addEventListener('drop', async e => {
      e.preventDefault();
      cardsList.closest('.kanban-column').classList.remove('drag-over');

      if (!_draggedTask) return;
      if (_draggedTask.column_id === columnId) return;

      const task = _draggedTask; // captura antes de qualquer await

      try {
        const newPos = _tasks.filter(t => t.column_id === columnId).length;
        await api.moveTask(task._id, { column_id: columnId, position: newPos });

        const idx = _tasks.findIndex(t => t._id === task._id);
        if (idx !== -1) _tasks[idx] = { ..._tasks[idx], column_id: columnId, position: newPos };

        _renderBoard();
        showToast('Tarefa movida!', 'success');
      } catch (err) {
        showToast('Erro ao mover tarefa', 'error');
      }
    });
  }

  /* ============================================================
     PRIVATE: Helpers
     ============================================================ */
  function _renderDueDate(dateStr) {
    const date  = new Date(dateStr + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffDays = Math.round((date - today) / 86400000);

    let cls = 'due-date-badge';
    if (diffDays < 0)     cls += ' overdue';
    else if (diffDays <= 3) cls += ' soon';

    const label = date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
    return `
      <span class="${cls}">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <rect x="3" y="4" width="18" height="18" rx="2"/>
          <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
          <line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
        ${label}
      </span>`;
  }

  function _priorityDot(p) {
    return { Alta: '🔴', Média: '🟡', Baixa: '🟢' }[p] || '⚪';
  }

  function _esc(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function _getFilteredTasks() {
    return _tasks.filter(t => {
      const q = _searchQuery.toLowerCase();
      const matchQ = !q || t.title.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q);
      const matchP = !_priorityFilter || t.priority === _priorityFilter;
      return matchQ && matchP;
    });
  }

  /* ============================================================
     PUBLIC: Toast
     ============================================================ */
  function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icons = { success: '✅', error: '❌', info: 'ℹ️' };
    toast.textContent = `${icons[type]}  ${message}`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  }

  /* ============================================================
     PUBLIC: CRUD wrappers
     ============================================================ */
  async function addColumn(name, color) {
    const col = await api.createColumn({ board_id: _currentBoard._id, name, color });
    _columns.push(col);
    _refreshColumnFilter();
    _renderBoard();
    showToast('Coluna criada!', 'success');
  }

  async function updateColumnData(id, data) {
    const col = await api.updateColumn(id, data);
    const idx = _columns.findIndex(c => c._id === id);
    if (idx !== -1) _columns[idx] = col;
    _refreshColumnFilter();
    _renderBoard();
    showToast('Coluna atualizada!', 'success');
  }

  async function deleteColumn(id) {
    if (!confirm('Excluir esta coluna e todas as suas tarefas?')) return;
    await api.deleteColumn(id);
    _columns = _columns.filter(c => c._id !== id);
    _tasks   = _tasks.filter(t => t.column_id !== id);
    if (_columnFilter === id) _columnFilter = '';
    _refreshColumnFilter();
    _renderBoard();
    showToast('Coluna excluída', 'info');
  }

  async function createTask(data) {
    const task = await api.createTask({ ...data, board_id: _currentBoard._id });
    _tasks.push(task);
    _renderBoard();
    showToast('Tarefa criada!', 'success');
  }

  async function updateTask(id, data) {
    const task = await api.updateTask(id, data);
    const idx = _tasks.findIndex(t => t._id === id);
    if (idx !== -1) _tasks[idx] = { ..._tasks[idx], ...task };
    _renderBoard();
    showToast('Tarefa atualizada!', 'success');
  }

  async function deleteTask(id) {
    await api.deleteTask(id);
    _tasks = _tasks.filter(t => t._id !== id);
    _renderBoard();
    showToast('Tarefa excluída', 'info');
  }

  function setFilters(search, priority, column) {
    _searchQuery    = search;
    _priorityFilter = priority;
    if (column !== undefined) _columnFilter = column;
    _renderBoard();
  }

  /* ============================================================
     PUBLIC: Accessors
     ============================================================ */
  function getColumns() { return _columns; }

  return {
    loadBoard,
    addColumn, updateColumnData, deleteColumn,
    createTask, updateTask, deleteTask,
    setFilters, showToast, getColumns
  };
})();
