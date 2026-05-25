/* app.js — Main Application Entry Point */

const App = (() => {
  let _boards       = [];
  let _activeBoardId = null;

  /* ============================================================
     INIT
     ============================================================ */
  async function init() {
    Modal.init();
    _setupEventListeners();

    try {
      await _loadBoards();
      if (_boards.length > 0) {
        await _selectBoard(_boards[0]);
      }
    } catch (err) {
      Board.showToast(
        'Não foi possível conectar ao servidor. Verifique se o backend está rodando na porta 3001.',
        'error'
      );
      console.error(err);
    }
  }

  /* ============================================================
     BOARDS
     ============================================================ */
  async function _loadBoards() {
    _boards = await api.getBoards();
    _renderSidebar();
  }

  function _renderSidebar() {
    const list = document.getElementById('boardList');
    list.innerHTML = '';

    _boards.forEach(board => {
      const item = document.createElement('div');
      item.className = `board-item ${_activeBoardId === board._id ? 'active' : ''}`;
      item.dataset.boardId = board._id;
      item.setAttribute('role', 'button');
      item.setAttribute('tabindex', '0');
      item.setAttribute('aria-label', `Quadro ${board.name}`);

      item.innerHTML = `
        <span class="board-item-icon">${board.icon}</span>
        <span class="board-item-name">${board.name}</span>
        <span class="board-item-count" id="bcount-${board._id}">—</span>
      `;

      item.addEventListener('click', () => _selectBoard(board));
      item.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') _selectBoard(board); });
      item.addEventListener('contextmenu', e => _showBoardContextMenu(e, board));

      list.appendChild(item);
    });

    // Load counts async
    _boards.forEach(b => _refreshBoardCount(b._id));
  }

  async function _refreshBoardCount(boardId) {
    try {
      const tasks = await api.getBoardTasks(boardId);
      const el = document.getElementById(`bcount-${boardId}`);
      if (el) el.textContent = tasks.length;
    } catch (e) { /* ignore */ }
  }

  async function _selectBoard(board) {
    _activeBoardId = board._id;
    _renderSidebar();
    await Board.loadBoard(board);
  }

  function _showBoardContextMenu(e, board) {
    e.preventDefault();
    // Remove any existing menus
    document.querySelectorAll('.context-menu').forEach(m => m.remove());

    const menu = document.createElement('div');
    menu.className = 'context-menu';
    menu.style.left = `${e.clientX}px`;
    menu.style.top  = `${e.clientY}px`;

    menu.innerHTML = `
      <div class="context-menu-item" id="ctx-edit">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
        </svg>
        Editar quadro
      </div>
      <div class="context-menu-sep"></div>
      <div class="context-menu-item danger" id="ctx-del">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <polyline points="3 6 5 6 21 6"/>
          <path d="M19 6l-1 14H6L5 6m3 0V4h8v2"/>
        </svg>
        Excluir quadro
      </div>
    `;

    document.body.appendChild(menu);

    menu.querySelector('#ctx-edit').addEventListener('click', () => {
      Modal.openBoardModal(board);
      menu.remove();
    });

    menu.querySelector('#ctx-del').addEventListener('click', () => {
      if (confirm(`Excluir o quadro "${board.name}" e todas as suas tarefas?`)) {
        deleteBoard(board._id);
      }
      menu.remove();
    });

    // Close on outside click
    setTimeout(() => {
      const close = ev => {
        if (!menu.contains(ev.target)) {
          menu.remove();
          document.removeEventListener('click', close);
        }
      };
      document.addEventListener('click', close);
    }, 10);
  }

  /* ============================================================
     PUBLIC: Board CRUD
     ============================================================ */
  async function createBoard(data) {
    const board = await api.createBoard(data);
    _boards.push(board);
    _renderSidebar();
    await _selectBoard(board);
    Board.showToast('Quadro criado!', 'success');
  }

  async function updateBoard(id, data) {
    const board = await api.updateBoard(id, data);
    const idx = _boards.findIndex(b => b._id === id);
    if (idx !== -1) _boards[idx] = board;
    _renderSidebar();

    if (_activeBoardId === id) {
      document.getElementById('boardTitle').textContent       = board.name;
      document.getElementById('boardIconDisplay').textContent  = board.icon;
    }
    Board.showToast('Quadro atualizado!', 'success');
  }

  async function deleteBoard(id) {
    await api.deleteBoard(id);
    _boards = _boards.filter(b => b._id !== id);

    if (_activeBoardId === id) {
      _activeBoardId = null;
      document.getElementById('emptyState').style.display   = 'flex';
      document.getElementById('kanbanBoard').style.display  = 'none';
      document.getElementById('boardTitle').textContent      = 'Selecione um quadro';
      document.getElementById('boardIconDisplay').textContent = '📋';
      document.getElementById('btnAddTask').disabled         = true;
    }

    _renderSidebar();

    // Auto-select first remaining board
    if (_boards.length > 0 && !_activeBoardId) {
      await _selectBoard(_boards[0]);
    }

    Board.showToast('Quadro excluído', 'info');
  }

  /* ============================================================
     PRIVATE: Event Listeners
     ============================================================ */
  function _setupEventListeners() {
    // Sidebar toggle
    document.getElementById('sidebarToggle').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('collapsed');
    });

    // Add board buttons
    document.getElementById('btnAddBoard').addEventListener('click', () => Modal.openBoardModal());
    document.getElementById('btnAddBoardEmpty').addEventListener('click', () => Modal.openBoardModal());

    // Add task (from topbar)
    document.getElementById('btnAddTask').addEventListener('click', () => {
      const cols = Board.getColumns();
      if (cols.length > 0) Modal.openTaskModal(null, cols[0]._id);
      else Board.showToast('Crie uma coluna primeiro', 'info');
    });

    // Add column
    document.getElementById('btnAddColumn').addEventListener('click', () => Modal.openColumnModal());

    // Search
    document.getElementById('searchInput').addEventListener('input', e => {
      Board.setFilters(e.target.value, document.getElementById('priorityFilter').value, document.getElementById('columnFilter').value);
    });

    // Priority filter
    document.getElementById('priorityFilter').addEventListener('change', e => {
      Board.setFilters(document.getElementById('searchInput').value, e.target.value, document.getElementById('columnFilter').value);
    });

    // Column filter
    document.getElementById('columnFilter').addEventListener('change', e => {
      Board.setFilters(document.getElementById('searchInput').value, document.getElementById('priorityFilter').value, e.target.value);
    });
  }

  return { init, createBoard, updateBoard, deleteBoard };
})();

/* ============================================================
   Bootstrap
   ============================================================ */
document.addEventListener('DOMContentLoaded', App.init);
