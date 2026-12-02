import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { mkdirSync } from 'node:fs';
import pool from './config/db.js';
import { UPLOAD_DIR } from './config/uploads.js';
import noteRoutes from './routes/noteRoutes.js'
import folderRoutes from './routes/folderRoutes.js'
import tagRoutes from './routes/tagRoutes.js';
import attachmentRoutes from './routes/attachmentRoutes.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

mkdirSync(UPLOAD_DIR, { recursive: true });

app.use(cors());
app.use(express.json());

app.use('/uploads', express.static(UPLOAD_DIR, {
  index: false,
  dotfiles: 'deny',
  maxAge: '1d',
  setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
}));

app.get('/api/health', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT 1 AS ok');
    res.json({
      status: 'ok',
      database: rows[0].ok === 1 ? 'connected' : 'unknown',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      status: 'error',
      database: 'disconnected',
      message: error.message,
    });
  }
});

app.use('/api/notes', noteRoutes)
app.use('/api/folders', folderRoutes)
app.use('/api/tags', tagRoutes);
app.use('/api/notes/:noteId/attachments', attachmentRoutes);

const server = app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});

const shutdown = async (signal) => {
  console.log(`${signal} received, shutting down`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

export default app;
