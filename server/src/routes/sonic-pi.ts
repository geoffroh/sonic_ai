import { Router, Request, Response } from 'express';
import { runCode, stopAll, checkConnection, getDetectedPort, resetClient } from '../services/osc-client.js';

export const sonicPiRouter = Router();

// POST /api/run - Send code to Sonic Pi
sonicPiRouter.post('/run', async (req: Request, res: Response) => {
  try {
    const { code } = req.body;

    if (!code || typeof code !== 'string') {
      res.status(400).json({
        success: false,
        error: 'Code is required and must be a string',
      });
      return;
    }

    await runCode(code);

    res.json({
      success: true,
      message: 'Code sent to Sonic Pi',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error running code:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send code to Sonic Pi',
    });
  }
});

// POST /api/stop - Stop all Sonic Pi jobs
sonicPiRouter.post('/stop', async (req: Request, res: Response) => {
  try {
    await stopAll();

    res.json({
      success: true,
      message: 'Stop command sent to Sonic Pi',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error stopping:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to stop Sonic Pi',
    });
  }
});

// GET /api/status - Check Sonic Pi connection
sonicPiRouter.get('/status', async (req: Request, res: Response) => {
  try {
    const port = await getDetectedPort();
    const connected = await checkConnection();

    res.json({
      success: true,
      connected,
      host: process.env.SONIC_PI_HOST || '127.0.0.1',
      port,
      message: connected
        ? `Sonic Pi connection OK (port ${port})`
        : `Unable to verify Sonic Pi connection on port ${port}`,
    });
  } catch (error) {
    res.json({
      success: false,
      connected: false,
      error: error instanceof Error ? error.message : 'Connection check failed',
    });
  }
});

// POST /api/reset - Reset OSC client (re-detect port)
sonicPiRouter.post('/reset', (req: Request, res: Response) => {
  resetClient();
  res.json({
    success: true,
    message: 'OSC client reset - will re-detect port on next request',
  });
});

// GET /api/test - Send a simple test beep to Sonic Pi
sonicPiRouter.get('/test', async (req: Request, res: Response) => {
  try {
    // Simple test - just play a beep
    const testCode = 'play 60';
    console.log('Sending test beep to Sonic Pi...');
    await runCode(testCode);

    res.json({
      success: true,
      message: 'Test beep sent - you should hear a note!',
    });
  } catch (error) {
    console.error('Test failed:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Test failed',
    });
  }
});
