/* api.js — Todas as chamadas REST para o backend */

const API_BASE = '/api';

const api = {

  /* ==============================
     BOARDS
     ============================== */
  async getBoards() {
    const r = await fetch(`${API_BASE}/boards`);
    if (!r.ok) throw new Error('Erro ao buscar quadros');
    return r.json();
  },

  async createBoard(data) {
    const r = await fetch(`${API_BASE}/boards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!r.ok) throw new Error('Erro ao criar quadro');
    return r.json();
  },

  async updateBoard(id, data) {
    const r = await fetch(`${API_BASE}/boards/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!r.ok) throw new Error('Erro ao atualizar quadro');
    return r.json();
  },

  async deleteBoard(id) {
    const r = await fetch(`${API_BASE}/boards/${id}`, { method: 'DELETE' });
    if (!r.ok) throw new Error('Erro ao excluir quadro');
    return r.json();
  },

  async getBoardColumns(id) {
    const r = await fetch(`${API_BASE}/boards/${id}/columns`);
    if (!r.ok) throw new Error('Erro ao buscar colunas');
    return r.json();
  },

  async getBoardTasks(id) {
    const r = await fetch(`${API_BASE}/boards/${id}/tasks`);
    if (!r.ok) throw new Error('Erro ao buscar tarefas');
    return r.json();
  },

  /* ==============================
     COLUMNS
     ============================== */
  async createColumn(data) {
    const r = await fetch(`${API_BASE}/columns`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!r.ok) throw new Error('Erro ao criar coluna');
    return r.json();
  },

  async updateColumn(id, data) {
    const r = await fetch(`${API_BASE}/columns/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!r.ok) throw new Error('Erro ao atualizar coluna');
    return r.json();
  },

  async deleteColumn(id) {
    const r = await fetch(`${API_BASE}/columns/${id}`, { method: 'DELETE' });
    if (!r.ok) throw new Error('Erro ao excluir coluna');
    return r.json();
  },

  /* ==============================
     TASKS
     ============================== */
  async createTask(data) {
    const r = await fetch(`${API_BASE}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!r.ok) throw new Error('Erro ao criar tarefa');
    return r.json();
  },

  async updateTask(id, data) {
    const r = await fetch(`${API_BASE}/tasks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!r.ok) throw new Error('Erro ao atualizar tarefa');
    return r.json();
  },

  async moveTask(id, data) {
    const r = await fetch(`${API_BASE}/tasks/${id}/move`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!r.ok) throw new Error('Erro ao mover tarefa');
    return r.json();
  },

  async deleteTask(id) {
    const r = await fetch(`${API_BASE}/tasks/${id}`, { method: 'DELETE' });
    if (!r.ok) throw new Error('Erro ao excluir tarefa');
    return r.json();
  }
};
