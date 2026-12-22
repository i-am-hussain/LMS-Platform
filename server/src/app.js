import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes.js';
import configRoutes from './routes/config.routes.js';
import courseRoutes from './routes/course.routes.js';
import enrollmentRoutes from './routes/enrollment.routes.js';
import educatorRoutes from './routes/educator.routes.js';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/error.js';

const app = express();

app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'forma-api', time: new Date().toISOString() });
});

app.use('/api', configRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/educator', educatorRoutes);

app.use('/api', notFound);

// In production the API also serves the built React app.
const clientDist = path.join(env.rootDir, 'client', 'dist');
const indexFile = path.join(clientDist, 'index.html');
if (fs.existsSync(indexFile)) {
  app.use(express.static(clientDist, { index: false }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(indexFile, (err) => {
      if (err) return next();
    });
  });
}

app.use(notFound);
app.use(errorHandler);

export default app;
