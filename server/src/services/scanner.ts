import fs from 'fs/promises';
import path from 'path';

export interface Sample {
  name: string;
  path: string;
  relativePath: string;
  category: string;
  extension: string;
}

export interface SampleGroup {
  category: string;
  instrument: InstrumentType;
  samples: Sample[];
}

export type InstrumentType = 'drums' | 'bass' | 'synth' | 'vocals' | 'fx' | 'other';

// Folder name to instrument type mapping
const INSTRUMENT_ALIASES: Record<string, InstrumentType> = {
  // Drums
  drums: 'drums',
  drum: 'drums',
  kick: 'drums',
  kicks: 'drums',
  snare: 'drums',
  snares: 'drums',
  hihat: 'drums',
  hihats: 'drums',
  'hi-hat': 'drums',
  'hi-hats': 'drums',
  perc: 'drums',
  percussion: 'drums',
  cymbals: 'drums',
  toms: 'drums',

  // Bass
  bass: 'bass',
  sub: 'bass',
  subs: 'bass',
  '808': 'bass',
  '808s': 'bass',
  bassline: 'bass',
  basslines: 'bass',

  // Synth
  synth: 'synth',
  synths: 'synth',
  lead: 'synth',
  leads: 'synth',
  pad: 'synth',
  pads: 'synth',
  keys: 'synth',
  keyboard: 'synth',
  piano: 'synth',
  organ: 'synth',
  strings: 'synth',

  // Vocals
  vocals: 'vocals',
  vocal: 'vocals',
  vox: 'vocals',
  voice: 'vocals',
  voices: 'vocals',
  acapella: 'vocals',

  // FX
  fx: 'fx',
  sfx: 'fx',
  effects: 'fx',
  effect: 'fx',
  riser: 'fx',
  risers: 'fx',
  impact: 'fx',
  impacts: 'fx',
  transition: 'fx',
  transitions: 'fx',
};

const SUPPORTED_EXTENSIONS = ['.wav', '.mp3', '.aiff', '.flac', '.ogg'];

function categorizeFolder(folderName: string): InstrumentType {
  const normalized = folderName.toLowerCase().replace(/[_-]/g, '');
  return INSTRUMENT_ALIASES[normalized] || 'other';
}

async function isDirectory(filePath: string): Promise<boolean> {
  try {
    const stat = await fs.stat(filePath);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

async function scanDirectory(
  dirPath: string,
  basePath: string,
  category: string
): Promise<Sample[]> {
  const samples: Sample[] = [];

  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);

      if (entry.isDirectory()) {
        // Recursively scan subdirectories
        const subSamples = await scanDirectory(fullPath, basePath, category || entry.name);
        samples.push(...subSamples);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (SUPPORTED_EXTENSIONS.includes(ext)) {
          samples.push({
            name: path.basename(entry.name, ext),
            path: fullPath,
            relativePath: path.relative(basePath, fullPath),
            category: category || 'root',
            extension: ext,
          });
        }
      }
    }
  } catch (error) {
    console.error(`Error scanning directory ${dirPath}:`, error);
  }

  return samples;
}

export async function scanSamplesFolder(samplesPath: string): Promise<SampleGroup[]> {
  const absolutePath = path.resolve(samplesPath);
  const groups: Map<string, SampleGroup> = new Map();

  try {
    const entries = await fs.readdir(absolutePath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(absolutePath, entry.name);

      if (entry.isDirectory()) {
        const category = entry.name;
        const instrument = categorizeFolder(category);
        const samples = await scanDirectory(fullPath, absolutePath, category);

        if (samples.length > 0) {
          groups.set(category, {
            category,
            instrument,
            samples,
          });
        }
      } else if (entry.isFile()) {
        // Handle samples in root folder
        const ext = path.extname(entry.name).toLowerCase();
        if (SUPPORTED_EXTENSIONS.includes(ext)) {
          const rootGroup = groups.get('root') || {
            category: 'root',
            instrument: 'other' as InstrumentType,
            samples: [],
          };
          rootGroup.samples.push({
            name: path.basename(entry.name, ext),
            path: fullPath,
            relativePath: entry.name,
            category: 'root',
            extension: ext,
          });
          groups.set('root', rootGroup);
        }
      }
    }
  } catch (error) {
    console.error(`Error scanning samples folder ${absolutePath}:`, error);
    throw new Error(`Failed to scan samples folder: ${error}`);
  }

  return Array.from(groups.values());
}

export function getSamplesPath(): string {
  return path.resolve(process.env.SAMPLES_PATH || './samples');
}
