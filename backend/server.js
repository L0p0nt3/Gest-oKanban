const express = require('express');
const cors    = require('cors');
const path    = require('path');
const multer  = require('multer');
const fs      = require('fs');

const boardsRouter  = require('./routes/boards');
const columnsRouter = require('./routes/columns');
const tasksRouter   = require('./routes/tasks');

const app  = express();
const PORT = process.env.PORT || 3001;

// ============================================================
// Ensure uploads directory exists
// ============================================================
const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// ============================================================
// Multer — file upload config
// ============================================================
const ALLOWED_MIMETYPES = [
  'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
  'application/pdf',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv'
];

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename:    (req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase();
    const name = `file_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, name);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIMETYPES.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Tipo não suportado. Use JPEG, PNG, PDF, Excel (.xlsx/.xls) ou CSV.'));
  }
});

// ============================================================
// Middleware
// ============================================================
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));
app.use('/uploads', express.static(UPLOADS_DIR));

// ============================================================
// Upload endpoints
// ============================================================
app.post('/api/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Nenhum arquivo enviado' });
  res.json({ url: `/uploads/${req.file.filename}`, filename: req.file.filename });
});

app.delete('/api/upload/:filename', (req, res) => {
  try {
    const filePath = path.join(UPLOADS_DIR, req.params.filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// API Routes
// ============================================================
app.use('/api/boards',  boardsRouter);
app.use('/api/columns', columnsRouter);
app.use('/api/tasks',   tasksRouter);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'Arquivo muito grande (máx. 20 MB)' });
  if (err.message) return res.status(400).json({ error: err.message });
  next(err);
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ============================================================
// Start Server
// ============================================================
app.listen(PORT, () => {
  console.log('\n╔════════════════════════════════════════╗');
  console.log('║       🚀  Gestão — Backend             ║');
  console.log('╠════════════════════════════════════════╣');
  console.log(`║  Servidor: http://localhost:${PORT}       ║`);
  console.log('║  Banco:    ./data/*.db  (NeDB local)   ║');
  console.log('║  Uploads:  ./uploads/                  ║');
  console.log('╚════════════════════════════════════════╝\n');
});
