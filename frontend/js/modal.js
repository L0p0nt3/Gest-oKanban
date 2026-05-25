/* modal.js — All modal logic (Board / Task / Column) */

const Modal = (() => {
  // Board modal state
  let _editBoardId    = null;
  let _selectedEmoji  = '📋';
  let _selectedColor  = '#6366f1';

  // Task modal state
  let _editTaskId = null;
  let _images     = [];   // [{ url, filename, addedAt }]
  let _checklist  = [];   // [{ text, done }]

  // Column modal state
  let _editColId       = null;
  let _selectedColColor = '#6366f1';

  /* ============================================================
     INIT — Wire all event listeners
     ============================================================ */
  function init() {
    _initBoardModal();
    _initTaskModal();
    _initColumnModal();

    // Global ESC key
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (_isOpen('modalTask'))        closeTaskModal();
      else if (_isOpen('modalBoard'))  closeBoardModal();
      else if (_isOpen('modalColumn')) closeColumnModal();
    });
  }

  function _isOpen(id) {
    return document.getElementById(id).classList.contains('open');
  }

  /* ============================================================
     BOARD MODAL
     ============================================================ */
  function _initBoardModal() {
    const overlay = document.getElementById('modalBoard');
    document.getElementById('modalBoardClose').addEventListener('click', closeBoardModal);
    document.getElementById('modalBoardCancel').addEventListener('click', closeBoardModal);
    overlay.addEventListener('click', e => { if (e.target === overlay) closeBoardModal(); });

    // Emoji picker
    document.querySelectorAll('#emojiPicker .emoji-option').forEach(el => {
      el.addEventListener('click', () => {
        document.querySelectorAll('#emojiPicker .emoji-option').forEach(x => x.classList.remove('selected'));
        el.classList.add('selected');
        _selectedEmoji = el.dataset.emoji;
      });
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') el.click(); });
    });

    // Color picker
    document.querySelectorAll('#colorPicker .color-option').forEach(el => {
      el.addEventListener('click', () => {
        document.querySelectorAll('#colorPicker .color-option').forEach(x => x.classList.remove('selected'));
        el.classList.add('selected');
        _selectedColor = el.dataset.color;
      });
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') el.click(); });
    });

    // Save
    document.getElementById('modalBoardSave').addEventListener('click', async () => {
      const name = document.getElementById('boardNameInput').value.trim();
      if (!name) return Board.showToast('Informe o nome do quadro', 'error');
      try {
        if (_editBoardId) {
          await App.updateBoard(_editBoardId, { name, icon: _selectedEmoji, color: _selectedColor });
        } else {
          await App.createBoard({ name, icon: _selectedEmoji, color: _selectedColor });
        }
        closeBoardModal();
      } catch (err) {
        Board.showToast(err.message || 'Erro ao salvar quadro', 'error');
      }
    });

    document.getElementById('boardNameInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') document.getElementById('modalBoardSave').click();
    });
  }

  function openBoardModal(board = null) {
    _editBoardId   = board?._id ?? null;
    _selectedEmoji = board?.icon  ?? '📋';
    _selectedColor = board?.color ?? '#6366f1';

    document.getElementById('modalBoardTitle').textContent = board ? 'Editar Quadro' : 'Novo Quadro';
    document.getElementById('boardNameInput').value         = board?.name ?? '';

    document.querySelectorAll('#emojiPicker .emoji-option').forEach(el =>
      el.classList.toggle('selected', el.dataset.emoji === _selectedEmoji)
    );
    document.querySelectorAll('#colorPicker .color-option').forEach(el =>
      el.classList.toggle('selected', el.dataset.color === _selectedColor)
    );
    const anySelected = document.querySelector('#colorPicker .color-option.selected');
    if (!anySelected) document.querySelector('#colorPicker .color-option').classList.add('selected');

    document.getElementById('modalBoard').classList.add('open');
    setTimeout(() => document.getElementById('boardNameInput').focus(), 80);
  }

  function closeBoardModal() {
    document.getElementById('modalBoard').classList.remove('open');
    _editBoardId = null;
  }

  /* ============================================================
     TASK MODAL
     ============================================================ */
  function _initTaskModal() {
    const overlay    = document.getElementById('modalTask');
    const fileInput  = document.getElementById('imageFileInput');
    const modalEl    = overlay.querySelector('.modal');

    document.getElementById('modalTaskClose').addEventListener('click', closeTaskModal);
    document.getElementById('modalTaskCancel').addEventListener('click', closeTaskModal);
    overlay.addEventListener('click', e => { if (e.target === overlay) closeTaskModal(); });

    // Delete task
    document.getElementById('modalTaskDelete').addEventListener('click', async () => {
      if (!confirm('Tem certeza que deseja excluir esta tarefa?')) return;
      try {
        await Board.deleteTask(_editTaskId);
        closeTaskModal();
      } catch (err) {
        Board.showToast(err.message || 'Erro ao excluir tarefa', 'error');
      }
    });

    // Save task
    document.getElementById('modalTaskSave').addEventListener('click', async () => {
      const title = document.getElementById('taskTitleInput').value.trim();
      if (!title) return Board.showToast('Informe o título da tarefa', 'error');

      const tagsStr = document.getElementById('taskTagsInput').value.trim();
      const tags = tagsStr ? tagsStr.split(',').map(t => t.trim()).filter(Boolean) : [];

      const data = {
        title,
        description: document.getElementById('taskDescInput').value.trim(),
        column_id:   document.getElementById('taskColumnSelect').value,
        priority:    document.getElementById('taskPrioritySelect').value,
        assignee:    document.getElementById('taskAssigneeInput').value.trim(),
        due_date:    document.getElementById('taskDueDateInput').value || null,
        tags,
        images:    _images,
        checklist: _checklist
      };

      try {
        if (_editTaskId) {
          await Board.updateTask(_editTaskId, data);
        } else {
          await Board.createTask(data);
        }
        closeTaskModal();
      } catch (err) {
        Board.showToast(err.message || 'Erro ao salvar tarefa', 'error');
      }
    });

    document.getElementById('taskTitleInput').addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) document.getElementById('modalTaskSave').click();
    });

    // ── Checklist ──
    _initChecklist();

    // ── Attachment buttons ──
    document.getElementById('btnAddAttachment').addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', () => {
      if (fileInput.files.length > 0) _uploadFiles(Array.from(fileInput.files));
      fileInput.value = '';
    });

    // ── Drag & drop on the whole modal ──
    const dropzone = document.getElementById('attachmentDropzone');

    modalEl.addEventListener('dragover', e => {
      e.preventDefault();
      dropzone.classList.add('visible');
    });
    modalEl.addEventListener('dragleave', e => {
      if (!modalEl.contains(e.relatedTarget)) dropzone.classList.remove('visible');
    });
    modalEl.addEventListener('drop', e => {
      e.preventDefault();
      dropzone.classList.remove('visible');
      const files = Array.from(e.dataTransfer.files).filter(f => _isAllowedType(f));
      if (files.length) _uploadFiles(files);
      else Board.showToast('Tipo não suportado. Use JPEG, PNG, PDF, Excel ou CSV.', 'error');
    });
  }

  /* ──────────────────────────────────────────────
     Upload multiple files sequentially
  ────────────────────────────────────────────── */
  const _ALLOWED_TYPES = [
    'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
    'application/pdf',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv'
  ];

  function _isAllowedType(file) {
    if (_ALLOWED_TYPES.includes(file.type)) return true;
    const ext = file.name.split('.').pop().toLowerCase();
    return ['jpg','jpeg','png','gif','webp','svg','pdf','xls','xlsx','csv'].includes(ext);
  }

  async function _uploadFiles(files) {
    const uploading     = document.getElementById('attachmentUploading');
    const uploadingName = document.getElementById('uploadingName');

    for (const file of files) {
      if (file.size > 20 * 1024 * 1024) {
        Board.showToast(`"${file.name}" é muito grande (máx. 20 MB)`, 'error');
        continue;
      }
      uploading.style.display = 'flex';
      uploadingName.textContent = file.name;

      try {
        const form = new FormData();
        form.append('image', file);
        const res = await fetch('/api/upload', { method: 'POST', body: form });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || 'Erro no upload');
        }
        const data = await res.json();
        _images.push({ url: data.url, filename: file.name, addedAt: new Date().toISOString() });
        _renderAttachments();
        Board.showToast(`"${file.name}" adicionado!`, 'success');
      } catch (err) {
        Board.showToast(err.message || `Erro ao enviar "${file.name}"`, 'error');
      }
    }
    uploading.style.display = 'none';
    uploadingName.textContent = '';
  }

  /* ──────────────────────────────────────────────
     Render the attachment list
  ────────────────────────────────────────────── */
  function _renderAttachments() {
    const list  = document.getElementById('attachmentsList');
    const empty = document.getElementById('attachmentsEmpty');
    const count = document.getElementById('attachmentsCount');

    list.innerHTML = '';

    if (_images.length === 0) {
      empty.style.display = 'flex';
      count.style.display = 'none';
      return;
    }

    empty.style.display = 'none';
    count.textContent   = _images.length;
    count.style.display = 'inline-flex';

    _images.forEach((img, idx) => {
      const date    = new Date(img.addedAt);
      const dateStr = date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
      const ext     = (img.filename || '').split('.').pop().toLowerCase();
      const isImage = ['jpg','jpeg','png','gif','webp','svg'].includes(ext);

      const item = document.createElement('div');
      item.className = 'attachment-item';
      item.dataset.idx = idx;

      const thumbHtml = isImage
        ? `<a class="attachment-thumb" href="${img.url}" target="_blank" rel="noopener noreferrer">
             <img src="${img.url}" alt="${_esc(img.filename)}" loading="lazy">
             <div class="attachment-thumb-overlay">
               <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                 <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                 <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
               </svg>
             </div>
           </a>`
        : `<a class="attachment-thumb attachment-thumb-doc" href="${img.url}" target="_blank" rel="noopener noreferrer" title="Abrir ${_esc(img.filename)}">
             ${_fileIcon(ext)}
             <span class="attachment-ext-badge">${ext.toUpperCase()}</span>
           </a>`;

      item.innerHTML = `
        ${thumbHtml}
        <div class="attachment-info">
          <span class="attachment-filename">${_esc(img.filename)}</span>
          <span class="attachment-date">Adicionado em ${dateStr}</span>
        </div>
        <button class="attachment-remove" data-idx="${idx}" title="Remover anexo" aria-label="Remover ${_esc(img.filename)}">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      `;

      item.querySelector('.attachment-remove').addEventListener('click', e => {
        e.preventDefault();
        _images.splice(idx, 1);
        _renderAttachments();
      });

      list.appendChild(item);
    });
  }

  /* ──────────────────────────────────────────────
     Checklist — init, render, update
  ────────────────────────────────────────────── */
  function _initChecklist() {
    document.getElementById('btnAddChecklistItem').addEventListener('click', () => {
      document.getElementById('btnAddChecklistItem').style.display = 'none';
      document.getElementById('checklistInputBox').style.display   = 'flex';
      document.getElementById('checklistInput').value = '';
      document.getElementById('checklistInput').focus();
    });

    document.getElementById('btnChecklistCancel').addEventListener('click', _hideChecklistInput);

    document.getElementById('btnChecklistConfirm').addEventListener('click', _confirmChecklistItem);

    document.getElementById('checklistInput').addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); _confirmChecklistItem(); }
      if (e.key === 'Escape') _hideChecklistInput();
    });

    document.getElementById('btnClearChecklist').addEventListener('click', () => {
      if (!confirm('Remover todos os itens do checklist?')) return;
      _checklist = [];
      _renderChecklist();
    });
  }

  function _hideChecklistInput() {
    document.getElementById('checklistInputBox').style.display   = 'none';
    document.getElementById('btnAddChecklistItem').style.display = 'inline-flex';
  }

  function _confirmChecklistItem() {
    const text = document.getElementById('checklistInput').value.trim();
    if (!text) return;
    _checklist.push({ text, done: false });
    _renderChecklist();
    document.getElementById('checklistInput').value = '';
    document.getElementById('checklistInput').focus();
  }

  function _renderChecklist() {
    const items    = document.getElementById('checklistItems');
    const progress = document.getElementById('checklistProgress');
    const barFill  = document.getElementById('checklistBarFill');
    const pct      = document.getElementById('checklistPct');
    const pctLabel = document.getElementById('checklistPctLabel');
    const clearBtn = document.getElementById('btnClearChecklist');

    items.innerHTML = '';

    const total = _checklist.length;
    const done  = _checklist.filter(i => i.done).length;
    const pctVal = total > 0 ? Math.round((done / total) * 100) : 0;

    if (total > 0) {
      progress.style.display = 'flex';
      clearBtn.style.display = 'inline-flex';
      pct.textContent  = pctVal + '%';
      pctLabel.textContent = `${done}/${total}`;
      barFill.style.width = pctVal + '%';
      barFill.classList.toggle('complete', pctVal === 100);
    } else {
      progress.style.display = 'none';
      clearBtn.style.display = 'none';
      pctLabel.textContent = '';
    }

    _checklist.forEach((item, idx) => {
      const el = document.createElement('div');
      el.className = `checklist-item${item.done ? ' done' : ''}`;

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'checklist-item-checkbox';
      checkbox.checked = item.done;
      checkbox.addEventListener('change', () => {
        _checklist[idx].done = checkbox.checked;
        _renderChecklist();
      });

      const textEl = document.createElement('span');
      textEl.className = 'checklist-item-text';
      textEl.textContent = item.text;
      textEl.title = 'Clique duas vezes para editar';
      textEl.addEventListener('dblclick', () => {
        textEl.contentEditable = 'true';
        textEl.focus();
        const range = document.createRange();
        range.selectNodeContents(textEl);
        window.getSelection().removeAllRanges();
        window.getSelection().addRange(range);
      });
      textEl.addEventListener('blur', () => {
        textEl.contentEditable = 'false';
        const newText = textEl.textContent.trim();
        if (newText) {
          _checklist[idx].text = newText;
        } else {
          _checklist.splice(idx, 1);
          _renderChecklist();
        }
      });
      textEl.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); textEl.blur(); }
        if (e.key === 'Escape') {
          textEl.textContent = _checklist[idx].text;
          textEl.blur();
        }
      });

      const delBtn = document.createElement('button');
      delBtn.className = 'checklist-item-delete';
      delBtn.title = 'Remover item';
      delBtn.innerHTML = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
      delBtn.addEventListener('click', () => {
        _checklist.splice(idx, 1);
        _renderChecklist();
      });

      el.appendChild(checkbox);
      el.appendChild(textEl);
      el.appendChild(delBtn);
      items.appendChild(el);
    });
  }

  function _esc(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function _fileIcon(ext) {
    if (ext === 'pdf') return `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="13" y2="17"/></svg>`;
    if (['xls','xlsx','csv'].includes(ext)) return `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/><line x1="12" y1="9" x2="12" y2="17"/></svg>`;
    return `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`;
  }

  /* ──────────────────────────────────────────────
     Open / Close Task Modal
  ────────────────────────────────────────────── */
  function openTaskModal(task = null, defaultColumnId = null) {
    _editTaskId = task?._id ?? null;

    // Populate column select
    const columns  = Board.getColumns();
    const colSelect = document.getElementById('taskColumnSelect');
    const targetColId = task ? task.column_id : defaultColumnId;
    colSelect.innerHTML = columns.map(c =>
      `<option value="${c._id}" ${c._id === targetColId ? 'selected' : ''}>${c.name}</option>`
    ).join('');

    document.getElementById('modalTaskTitle').textContent = task ? 'Editar Tarefa' : 'Nova Tarefa';
    document.getElementById('taskTitleInput').value        = task?.title       ?? '';
    document.getElementById('taskDescInput').value         = task?.description ?? '';
    document.getElementById('taskPrioritySelect').value    = task?.priority    ?? 'Média';
    document.getElementById('taskAssigneeInput').value     = task?.assignee    ?? '';
    document.getElementById('taskDueDateInput').value      = task?.due_date    ?? '';

    let tags = [];
    if (task?.tags) {
      try { tags = Array.isArray(task.tags) ? task.tags : JSON.parse(task.tags); } catch (e) {}
    }
    document.getElementById('taskTagsInput').value = tags.join(', ');

    // Load existing images
    if (task?.images && Array.isArray(task.images)) {
      _images = [...task.images];
    } else {
      _images = [];
    }
    _renderAttachments();

    // Load existing checklist
    if (task?.checklist && Array.isArray(task.checklist)) {
      _checklist = task.checklist.map(item =>
        typeof item === 'string' ? { text: item, done: false } : { text: item.text || '', done: !!item.done }
      );
    } else {
      _checklist = [];
    }
    _renderChecklist();

    const delBtn = document.getElementById('modalTaskDelete');
    delBtn.style.display = task ? 'inline-flex' : 'none';

    document.getElementById('modalTask').classList.add('open');
    setTimeout(() => document.getElementById('taskTitleInput').focus(), 80);
  }

  function closeTaskModal() {
    document.getElementById('modalTask').classList.remove('open');
    _editTaskId = null;
    _images     = [];
    _checklist  = [];
  }

  /* ============================================================
     COLUMN MODAL
     ============================================================ */
  function _initColumnModal() {
    const overlay = document.getElementById('modalColumn');
    document.getElementById('modalColumnClose').addEventListener('click', closeColumnModal);
    document.getElementById('modalColumnCancel').addEventListener('click', closeColumnModal);
    overlay.addEventListener('click', e => { if (e.target === overlay) closeColumnModal(); });

    document.querySelectorAll('#columnColorPicker .color-option').forEach(el => {
      el.addEventListener('click', () => {
        document.querySelectorAll('#columnColorPicker .color-option').forEach(x => x.classList.remove('selected'));
        el.classList.add('selected');
        _selectedColColor = el.dataset.color;
      });
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') el.click(); });
    });

    document.getElementById('modalColumnSave').addEventListener('click', async () => {
      const name = document.getElementById('columnNameInput').value.trim();
      if (!name) return Board.showToast('Informe o nome da coluna', 'error');
      try {
        if (_editColId) {
          await Board.updateColumnData(_editColId, { name, color: _selectedColColor });
        } else {
          await Board.addColumn(name, _selectedColColor);
        }
        closeColumnModal();
      } catch (err) {
        Board.showToast(err.message || 'Erro ao salvar coluna', 'error');
      }
    });

    document.getElementById('columnNameInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') document.getElementById('modalColumnSave').click();
    });
  }

  function openColumnModal(column = null) {
    _editColId        = column?._id   ?? null;
    _selectedColColor = column?.color ?? '#6366f1';

    document.getElementById('modalColumnTitle').textContent = column ? 'Editar Coluna' : 'Nova Coluna';
    document.getElementById('columnNameInput').value         = column?.name ?? '';
    document.getElementById('modalColumnSave').textContent   = column ? 'Salvar Coluna' : 'Criar Coluna';

    document.querySelectorAll('#columnColorPicker .color-option').forEach(el =>
      el.classList.toggle('selected', el.dataset.color === _selectedColColor)
    );

    document.getElementById('modalColumn').classList.add('open');
    setTimeout(() => document.getElementById('columnNameInput').focus(), 80);
  }

  function closeColumnModal() {
    document.getElementById('modalColumn').classList.remove('open');
    _editColId = null;
  }

  return {
    init,
    openBoardModal,  closeBoardModal,
    openTaskModal,   closeTaskModal,
    openColumnModal, closeColumnModal
  };
})();
