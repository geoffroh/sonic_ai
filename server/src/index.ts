import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { samplesRouter } from './routes/samples.js';
import { sonicPiRouter } from './routes/sonic-pi.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Routes
app.use('/api/samples', samplesRouter);
app.use('/api', sonicPiRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`🎵 Sample Mixer server running on http://localhost:${PORT}`);
  console.log(`📁 Samples path: ${process.env.SAMPLES_PATH || './samples'}`);
});
