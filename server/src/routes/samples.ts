import { Router, Request, Response } from 'express';
import { scanSamplesFolder, getSamplesPath, InstrumentType } from '../services/scanner.js';
import { generateSonicPiCode, generateEmptyTemplate, generateSingleLoop } from '../services/generator.js';

export const samplesRouter = Router();

// GET /api/samples - List all samples grouped by category
samplesRouter.get('/', async (req: Request, res: Response) => {
  try {
    const samplesPath = (req.query.path as string) || getSamplesPath();
    const groups = await scanSamplesFolder(samplesPath);

    res.json({
      success: true,
      samplesPath,
      groups,
      totalSamples: groups.reduce((sum, g) => sum + g.samples.length, 0),
    });
  } catch (error) {
    console.error('Error scanning samples:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to scan samples folder',
    });
  }
});

// POST /api/samples/generate - Generate Sonic Pi code from samples
samplesRouter.post('/generate', async (req: Request, res: Response) => {
  try {
    const { path: samplesPath, bpm = 120 } = req.body;
    const resolvedPath = samplesPath || getSamplesPath();

    const groups = await scanSamplesFolder(resolvedPath);

    if (groups.length === 0 || groups.every((g) => g.samples.length === 0)) {
      res.json({
        success: true,
        code: generateEmptyTemplate(bpm),
        message: 'No samples found. Using empty template.',
      });
      return;
    }

    const code = generateSonicPiCode(groups, {
      bpm,
      samplesPath: resolvedPath,
    });

    res.json({
      success: true,
      code,
      samplesPath: resolvedPath,
      groups: groups.map((g) => ({
        category: g.category,
        instrument: g.instrument,
        sampleCount: g.samples.length,
      })),
    });
  } catch (error) {
    console.error('Error generating code:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to generate code',
    });
  }
});

// POST /api/samples/regenerate-loop - Regenerate a single loop
samplesRouter.post('/regenerate-loop', async (req: Request, res: Response) => {
  try {
    const { path: samplesPath, instrumentType, loopName, bpm = 120 } = req.body;
    const resolvedPath = samplesPath || getSamplesPath();

    if (!instrumentType) {
      res.status(400).json({
        success: false,
        error: 'instrumentType is required',
      });
      return;
    }

    const groups = await scanSamplesFolder(resolvedPath);
    const code = generateSingleLoop(groups, instrumentType as InstrumentType, loopName || instrumentType, bpm);

    res.json({
      success: true,
      code,
      instrumentType,
      loopName: loopName || instrumentType,
    });
  } catch (error) {
    console.error('Error regenerating loop:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to regenerate loop',
    });
  }
});
