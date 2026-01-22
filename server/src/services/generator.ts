import { SampleGroup, Sample, InstrumentType } from './scanner.js';

export interface GeneratorOptions {
  bpm: number;
  samplesPath: string;
  seed?: number; // For reproducible randomization
}

interface SampleAnalysis {
  sample: Sample;
  varName: string;
  type: 'oneshot' | 'loop';
  subType: string;
  detectedBpm: number | null;
  detectedBars: number | null;
  detectedKey: string | null;
}

// Simple seeded random number generator
class SeededRandom {
  private seed: number;

  constructor(seed?: number) {
    this.seed = seed ?? Date.now();
  }

  next(): number {
    this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff;
    return this.seed / 0x7fffffff;
  }

  // Random integer between min (inclusive) and max (exclusive)
  int(min: number, max: number): number {
    return Math.floor(this.next() * (max - min)) + min;
  }

  // Pick random element from array
  pick<T>(arr: T[]): T {
    return arr[this.int(0, arr.length)];
  }

  // Pick multiple unique elements
  pickMultiple<T>(arr: T[], count: number): T[] {
    const shuffled = [...arr].sort(() => this.next() - 0.5);
    return shuffled.slice(0, Math.min(count, arr.length));
  }

  // Random float between min and max
  float(min: number, max: number): number {
    return this.next() * (max - min) + min;
  }

  // Random boolean with probability
  chance(probability: number): boolean {
    return this.next() < probability;
  }
}

let rng = new SeededRandom();

function sanitizeVariableName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .substring(0, 30);
}

function analyzeSample(sample: Sample, prefix: string): SampleAnalysis {
  const name = sample.name.toLowerCase();
  const varName = `${prefix}_${sanitizeVariableName(sample.name)}`;

  const bpmMatch = name.match(/(\d{2,3})\s*bpm/i) || name.match(/_(\d{2,3})_/);
  const detectedBpm = bpmMatch ? parseInt(bpmMatch[1], 10) : null;

  const barMatch = name.match(/(\d+)\s*[-_]?\s*bars?/i);
  const detectedBars = barMatch ? parseInt(barMatch[1], 10) : null;

  const keyMatch = name.match(/[_\s-]([A-G][#b]?(?:m|maj|min|major|minor)?)[_\s.-]/i);
  const detectedKey = keyMatch ? keyMatch[1] : null;

  const isLoop = /loop|lp|phrase|riff|progression/i.test(name) ||
    detectedBars !== null ||
    detectedBpm !== null;

  let subType = 'generic';

  if (/kick|kck|bd|bassdrum|bass_drum/i.test(name)) subType = 'kick';
  else if (/snare|snr|sd|rim/i.test(name)) subType = 'snare';
  else if (/hat|hh|hihat|hi-hat|closed|open/i.test(name)) subType = 'hihat';
  else if (/clap|clp|handclap/i.test(name)) subType = 'clap';
  else if (/tom|percussion|perc|conga|bongo/i.test(name)) subType = 'perc';
  else if (/cymbal|crash|ride/i.test(name)) subType = 'cymbal';
  else if (/shaker|tambourine|tamb/i.test(name)) subType = 'shaker';
  else if (/sub|808|low/i.test(name)) subType = 'sub';
  else if (/bass|bas/i.test(name)) subType = 'bass';
  else if (/pad|atmosphere|atmo|ambient/i.test(name)) subType = 'pad';
  else if (/lead|ld|melody|mel/i.test(name)) subType = 'lead';
  else if (/arp|arpegg/i.test(name)) subType = 'arp';
  else if (/chord|chrd|stab/i.test(name)) subType = 'chord';
  else if (/pluck|plu/i.test(name)) subType = 'pluck';
  else if (/string|str/i.test(name)) subType = 'string';
  else if (/key|piano|pno|organ|rhodes/i.test(name)) subType = 'keys';
  else if (/riser|rise|build/i.test(name)) subType = 'riser';
  else if (/impact|hit|drop/i.test(name)) subType = 'impact';
  else if (/sweep|whoosh|swish/i.test(name)) subType = 'sweep';
  else if (/fx|effect|sfx/i.test(name)) subType = 'fx';
  else if (/vox|vocal|voice|acapella|chant|choir/i.test(name)) subType = 'vocal';

  return {
    sample,
    varName,
    type: isLoop ? 'loop' : 'oneshot',
    subType,
    detectedBpm,
    detectedBars,
    detectedKey,
  };
}

function generateVariableAssignments(analyses: SampleAnalysis[]): string {
  const lines: string[] = ['# Sample paths'];
  for (const analysis of analyses) {
    lines.push(`${analysis.varName} = "${analysis.sample.path}"`);
  }
  return lines.join('\n');
}

// Drum pattern variations
const DRUM_PATTERNS = {
  fourOnFloor: (kick: string, snare: string | null, hihat: string | null) => {
    const lines: string[] = [];
    lines.push('  # Four-on-the-floor');
    lines.push('  4.times do |i|');
    lines.push(`    sample ${kick}`);
    if (hihat) lines.push(`    sample ${hihat}, amp: ${rng.float(0.3, 0.5).toFixed(2)}`);
    lines.push('    sleep 0.5');
    if (hihat) lines.push(`    sample ${hihat}, amp: ${rng.float(0.2, 0.35).toFixed(2)}`);
    lines.push('    sleep 0.25');
    if (snare) lines.push(`    sample ${snare}, amp: 0.8 if i == 1 || i == 3`);
    lines.push('    sleep 0.25');
    lines.push('  end');
    return lines;
  },

  breakbeat: (kick: string, snare: string | null, hihat: string | null) => {
    const lines: string[] = [];
    lines.push('  # Breakbeat');
    lines.push(`  sample ${kick}`);
    if (hihat) lines.push(`  sample ${hihat}, amp: 0.4`);
    lines.push('  sleep 0.5');
    if (hihat) lines.push(`  sample ${hihat}, amp: 0.3`);
    lines.push('  sleep 0.25');
    if (snare) lines.push(`  sample ${snare}`);
    lines.push('  sleep 0.25');
    if (hihat) lines.push(`  sample ${hihat}, amp: 0.35`);
    lines.push('  sleep 0.25');
    lines.push(`  sample ${kick}, amp: 0.7`);
    lines.push('  sleep 0.25');
    if (hihat) lines.push(`  sample ${hihat}, amp: 0.3`);
    lines.push('  sleep 0.25');
    if (snare) lines.push(`  sample ${snare}, amp: 0.9`);
    if (hihat) lines.push(`  sample ${hihat}, amp: 0.4`);
    lines.push('  sleep 0.25');
    return lines;
  },

  boomBap: (kick: string, snare: string | null, hihat: string | null) => {
    const lines: string[] = [];
    lines.push('  # Boom bap');
    lines.push(`  sample ${kick}`);
    if (hihat) lines.push(`  sample ${hihat}, amp: 0.35`);
    lines.push('  sleep 0.5');
    if (hihat) lines.push(`  sample ${hihat}, amp: 0.25`);
    lines.push('  sleep 0.5');
    if (snare) lines.push(`  sample ${snare}`);
    if (hihat) lines.push(`  sample ${hihat}, amp: 0.35`);
    lines.push('  sleep 0.5');
    if (hihat) lines.push(`  sample ${hihat}, amp: 0.25`);
    lines.push('  sleep 0.25');
    lines.push(`  sample ${kick}, amp: 0.7`);
    lines.push('  sleep 0.25');
    return lines;
  },

  halftime: (kick: string, snare: string | null, hihat: string | null) => {
    const lines: string[] = [];
    lines.push('  # Half-time');
    lines.push(`  sample ${kick}`);
    lines.push('  sleep 1');
    if (hihat) lines.push(`  sample ${hihat}, amp: 0.4`);
    lines.push('  sleep 0.5');
    if (hihat) lines.push(`  sample ${hihat}, amp: 0.3`);
    lines.push('  sleep 0.5');
    if (snare) lines.push(`  sample ${snare}`);
    lines.push('  sleep 1');
    if (hihat) lines.push(`  sample ${hihat}, amp: 0.4`);
    lines.push('  sleep 1');
    return lines;
  },

  trap: (kick: string, snare: string | null, hihat: string | null) => {
    const lines: string[] = [];
    lines.push('  # Trap');
    lines.push(`  sample ${kick}`);
    if (hihat) {
      lines.push(`  sample ${hihat}, amp: 0.3`);
      lines.push('  sleep 0.125');
      lines.push(`  sample ${hihat}, amp: 0.25`);
      lines.push('  sleep 0.125');
      lines.push(`  sample ${hihat}, amp: 0.3`);
      lines.push('  sleep 0.125');
      lines.push(`  sample ${hihat}, amp: 0.2`);
      lines.push('  sleep 0.125');
    } else {
      lines.push('  sleep 0.5');
    }
    if (hihat) lines.push(`  sample ${hihat}, amp: 0.35`);
    lines.push('  sleep 0.5');
    if (snare) lines.push(`  sample ${snare}`);
    lines.push(`  sample ${kick}, amp: 0.6`);
    if (hihat) {
      lines.push(`  sample ${hihat}, amp: 0.3`);
      lines.push('  sleep 0.25');
      lines.push(`  sample ${hihat}, amp: 0.25`);
      lines.push('  sleep 0.25');
      lines.push(`  sample ${hihat}, amp: 0.35`);
      lines.push('  sleep 0.25');
      lines.push(`  sample ${hihat}, amp: 0.2`);
      lines.push('  sleep 0.25');
    } else {
      lines.push('  sleep 1');
    }
    return lines;
  },

  dnb: (kick: string, snare: string | null, hihat: string | null) => {
    const lines: string[] = [];
    lines.push('  # DnB / Jungle');
    lines.push(`  sample ${kick}`);
    if (hihat) lines.push(`  sample ${hihat}, amp: 0.4`);
    lines.push('  sleep 0.25');
    if (hihat) lines.push(`  sample ${hihat}, amp: 0.25`);
    lines.push('  sleep 0.25');
    if (snare) lines.push(`  sample ${snare}, amp: 0.9`);
    if (hihat) lines.push(`  sample ${hihat}, amp: 0.4`);
    lines.push('  sleep 0.25');
    if (hihat) lines.push(`  sample ${hihat}, amp: 0.25`);
    lines.push('  sleep 0.25');
    return lines;
  },

  minimal: (kick: string, snare: string | null, hihat: string | null) => {
    const lines: string[] = [];
    lines.push('  # Minimal');
    lines.push(`  sample ${kick}`);
    lines.push('  sleep 1');
    if (snare && rng.chance(0.5)) {
      lines.push(`  sample ${snare}, amp: 0.6`);
    }
    lines.push('  sleep 1');
    if (rng.chance(0.3)) {
      lines.push(`  sample ${kick}, amp: 0.5`);
    }
    lines.push('  sleep 1');
    if (hihat) lines.push(`  sample ${hihat}, amp: 0.3`);
    lines.push('  sleep 1');
    return lines;
  },
};

// Generate the persistent clock loop that all other loops sync to
function generateClockLoop(): string {
  const lines: string[] = [];
  lines.push('# Master clock - all loops sync to this');
  lines.push('# DO NOT REMOVE - other loops depend on this!');
  lines.push('live_loop :clock do');
  lines.push('  sleep 4  # One bar');
  lines.push('end');
  return lines.join('\n');
}

function generateDrumPattern(analyses: SampleAnalysis[], bpm: number): string {
  const kicks = analyses.filter(a => a.subType === 'kick');
  const snares = analyses.filter(a => a.subType === 'snare' || a.subType === 'clap');
  const hihats = analyses.filter(a => a.subType === 'hihat');
  const percs = analyses.filter(a => a.subType === 'perc' || a.subType === 'shaker');

  if (kicks.length === 0 && snares.length === 0 && hihats.length === 0) {
    return '';
  }

  // Randomly select samples if multiple available
  const kick = kicks.length > 0 ? rng.pick(kicks) : null;
  const snare = snares.length > 0 ? rng.pick(snares) : null;
  const hihat = hihats.length > 0 ? rng.pick(hihats) : null;
  const perc = percs.length > 0 ? rng.pick(percs) : null;

  if (!kick) return '';

  const lines: string[] = [];
  lines.push('# Drum pattern');
  lines.push('live_loop :drums do');
  lines.push('  sync :clock');

  // Select pattern based on BPM with some randomness
  let patternOptions: (keyof typeof DRUM_PATTERNS)[];

  if (bpm >= 160) {
    patternOptions = ['dnb', 'breakbeat'];
  } else if (bpm >= 135) {
    patternOptions = ['dnb', 'breakbeat', 'fourOnFloor'];
  } else if (bpm >= 118) {
    patternOptions = ['fourOnFloor', 'breakbeat', 'minimal'];
  } else if (bpm >= 90) {
    patternOptions = ['boomBap', 'trap', 'breakbeat', 'halftime'];
  } else {
    patternOptions = ['halftime', 'minimal', 'boomBap'];
  }

  const pattern = rng.pick(patternOptions);
  const patternLines = DRUM_PATTERNS[pattern](
    kick.varName,
    snare?.varName || null,
    hihat?.varName || null
  );
  lines.push(...patternLines);
  lines.push('end');

  // Add percussion with some probability
  if (perc && rng.chance(0.6)) {
    lines.push('');
    lines.push('# Percussion layer');
    lines.push('live_loop :perc do');
    lines.push('  sync :clock');
    const offset = rng.pick([0.25, 0.5, 0.75, 1]);
    lines.push(`  sleep ${offset}`);
    lines.push(`  sample ${perc.varName}, amp: ${rng.float(0.25, 0.4).toFixed(2)}`);
    lines.push(`  sleep ${rng.pick([1, 1.5, 2])}`);
    if (rng.chance(0.5)) {
      lines.push(`  sample ${perc.varName}, amp: ${rng.float(0.2, 0.35).toFixed(2)}, rate: ${rng.float(0.9, 1.15).toFixed(2)}`);
      lines.push(`  sleep ${rng.pick([1, 1.5, 2])}`);
    }
    lines.push('end');
  }

  return lines.join('\n');
}

function generateBassPattern(analyses: SampleAnalysis[], bpm: number): string {
  if (analyses.length === 0) return '';

  const loops = analyses.filter(a => a.type === 'loop');
  const oneshots = analyses.filter(a => a.type === 'oneshot');

  // Pick random sample
  const useLoop = loops.length > 0 && rng.chance(0.7);
  const sample = useLoop ? rng.pick(loops) : (oneshots.length > 0 ? rng.pick(oneshots) : rng.pick(analyses));

  const lines: string[] = [];
  lines.push('# Bass');
  lines.push('live_loop :bass do');
  lines.push('  sync :clock');

  if (sample.type === 'loop') {
    const bars = sample.detectedBars || rng.pick([2, 4, 8]);
    const beats = bars * 4;
    lines.push(`  sample ${sample.varName}, beat_stretch: ${beats}, amp: ${rng.float(0.7, 0.9).toFixed(2)}`);
    lines.push(`  sleep ${beats}`);
  } else {
    // Create a rhythmic pattern
    const patternType = rng.pick(['simple', 'syncopated', 'offbeat']);

    if (patternType === 'simple') {
      lines.push(`  sample ${sample.varName}, amp: 0.8`);
      lines.push(`  sleep ${rng.pick([2, 4])}`);
    } else if (patternType === 'syncopated') {
      lines.push(`  sample ${sample.varName}, amp: 0.8`);
      lines.push('  sleep 1.5');
      lines.push(`  sample ${sample.varName}, amp: 0.6, rate: ${rng.float(0.9, 1.05).toFixed(2)}`);
      lines.push('  sleep 0.5');
      lines.push(`  sample ${sample.varName}, amp: 0.7`);
      lines.push('  sleep 2');
    } else {
      lines.push('  sleep 0.5');
      lines.push(`  sample ${sample.varName}, amp: 0.75`);
      lines.push('  sleep 1.5');
      lines.push(`  sample ${sample.varName}, amp: 0.65`);
      lines.push('  sleep 2');
    }
  }

  lines.push('end');
  return lines.join('\n');
}

function generateSynthPattern(analyses: SampleAnalysis[], bpm: number): string {
  if (analyses.length === 0) return '';

  const pads = analyses.filter(a => a.subType === 'pad' || a.subType === 'string');
  const leads = analyses.filter(a => a.subType === 'lead' || a.subType === 'arp' || a.subType === 'pluck');
  const chords = analyses.filter(a => a.subType === 'chord' || a.subType === 'keys');
  const generic = analyses.filter(a => a.subType === 'generic');

  const lines: string[] = [];

  // Pad layer
  if (pads.length > 0 && rng.chance(0.8)) {
    const pad = rng.pick(pads);
    const bars = pad.detectedBars || rng.pick([4, 8]);
    const beats = bars * 4;

    lines.push('# Pad / Atmosphere');
    lines.push('live_loop :pad do');
    lines.push('  sync :clock');
    if (pad.type === 'loop') {
      lines.push(`  sample ${pad.varName}, beat_stretch: ${beats}, amp: ${rng.float(0.3, 0.45).toFixed(2)}, attack: ${rng.float(0.5, 1.5).toFixed(1)}, release: ${rng.float(1, 3).toFixed(1)}`);
      lines.push(`  sleep ${beats}`);
    } else {
      lines.push(`  sample ${pad.varName}, amp: ${rng.float(0.3, 0.45).toFixed(2)}, attack: ${rng.float(0.3, 1).toFixed(1)}, release: ${rng.float(2, 4).toFixed(1)}`);
      lines.push(`  sleep ${rng.pick([4, 8])}`);
    }
    lines.push('end');
    lines.push('');
  }

  // Lead / Arp layer
  if (leads.length > 0 && rng.chance(0.7)) {
    const lead = rng.pick(leads);
    const bars = lead.detectedBars || rng.pick([2, 4]);
    const beats = bars * 4;
    const entryDelay = rng.pick([0, 4, 8, 16]);

    lines.push('# Lead / Melody');
    lines.push('live_loop :lead do');
    lines.push('  sync :clock');
    if (entryDelay > 0) lines.push(`  sleep ${entryDelay}  # Enter after ${entryDelay / 4} bars`);
    if (lead.type === 'loop') {
      lines.push(`  sample ${lead.varName}, beat_stretch: ${beats}, amp: ${rng.float(0.4, 0.6).toFixed(2)}`);
      lines.push(`  sleep ${beats}`);
    } else {
      lines.push(`  sample ${lead.varName}, amp: ${rng.float(0.4, 0.6).toFixed(2)}`);
      lines.push(`  sleep ${rng.pick([2, 4])}`);
    }
    lines.push('end');
    lines.push('');
  }

  // Chord stabs
  if (chords.length > 0 && rng.chance(0.6)) {
    const chord = rng.pick(chords);
    const rhythm = rng.pick(['regular', 'offbeat', 'sparse']);

    lines.push('# Chords / Stabs');
    lines.push('live_loop :chords do');
    lines.push('  sync :clock');

    if (rhythm === 'regular') {
      lines.push(`  sample ${chord.varName}, amp: ${rng.float(0.35, 0.5).toFixed(2)}`);
      lines.push(`  sleep ${rng.pick([2, 4])}`);
    } else if (rhythm === 'offbeat') {
      lines.push('  sleep 0.5');
      lines.push(`  sample ${chord.varName}, amp: ${rng.float(0.35, 0.5).toFixed(2)}`);
      lines.push('  sleep 3.5');
    } else {
      lines.push(`  sample ${chord.varName}, amp: ${rng.float(0.35, 0.5).toFixed(2)}`);
      lines.push(`  sleep ${rng.pick([6, 8])}`);
    }
    lines.push('end');
    lines.push('');
  }

  // Generic synth samples
  if (generic.length > 0 && lines.length === 0) {
    const synth = rng.pick(generic);
    lines.push('# Synth');
    lines.push('live_loop :synth do');
    lines.push('  sync :clock');
    lines.push(`  sample ${synth.varName}, amp: ${rng.float(0.4, 0.6).toFixed(2)}`);
    lines.push(`  sleep ${rng.pick([2, 4, 8])}`);
    lines.push('end');
    lines.push('');
  }

  return lines.join('\n');
}

function generateVocalPattern(analyses: SampleAnalysis[], bpm: number): string {
  if (analyses.length === 0) return '';

  const vocal = rng.pick(analyses);
  const bars = vocal.detectedBars || rng.pick([2, 4, 8]);
  const beats = bars * 4;
  const entryDelay = rng.pick([0, 8, 16, 32]);

  const lines: string[] = [];
  lines.push('# Vocals');
  lines.push('live_loop :vox do');
  lines.push('  sync :clock');
  if (entryDelay > 0) lines.push(`  sleep ${entryDelay}  # Enter after ${entryDelay / 4} bars`);

  if (vocal.type === 'loop') {
    lines.push(`  sample ${vocal.varName}, beat_stretch: ${beats}, amp: ${rng.float(0.55, 0.75).toFixed(2)}`);
    lines.push(`  sleep ${beats}`);
  } else {
    lines.push(`  sample ${vocal.varName}, amp: ${rng.float(0.55, 0.75).toFixed(2)}`);
    lines.push(`  sleep ${rng.pick([4, 8])}`);
  }

  lines.push('end');
  return lines.join('\n');
}

function generateFxPattern(analyses: SampleAnalysis[], bpm: number): string {
  if (analyses.length === 0) return '';

  const risers = analyses.filter(a => a.subType === 'riser');
  const impacts = analyses.filter(a => a.subType === 'impact');
  const sweeps = analyses.filter(a => a.subType === 'sweep' || a.subType === 'fx' || a.subType === 'generic');

  const lines: string[] = [];

  if (risers.length > 0 && rng.chance(0.7)) {
    const riser = rng.pick(risers);
    const interval = rng.pick([32, 64]);
    lines.push('# Riser / Build');
    lines.push('live_loop :riser do');
    lines.push('  sync :clock');
    lines.push(`  sleep ${interval - 4}`);
    lines.push(`  sample ${riser.varName}, amp: ${rng.float(0.4, 0.6).toFixed(2)}`);
    lines.push('  sleep 4');
    lines.push('end');
    lines.push('');
  }

  if (impacts.length > 0 && rng.chance(0.6)) {
    const impact = rng.pick(impacts);
    const interval = rng.pick([32, 64]);
    lines.push('# Impact / Drop');
    lines.push('live_loop :impact do');
    lines.push('  sync :clock');
    lines.push(`  sample ${impact.varName}, amp: ${rng.float(0.45, 0.65).toFixed(2)}`);
    lines.push(`  sleep ${interval}`);
    lines.push('end');
    lines.push('');
  }

  if (sweeps.length > 0 && rng.chance(0.5)) {
    const sweep = rng.pick(sweeps);
    lines.push('# FX / Sweeps');
    lines.push('live_loop :fx do');
    lines.push('  sync :clock');
    lines.push(`  sleep ${rng.pick([8, 12, 16])}`);
    lines.push(`  sample ${sweep.varName}, amp: ${rng.float(0.25, 0.4).toFixed(2)}, rate: ${rng.float(0.85, 1.15).toFixed(2)}`);
    lines.push(`  sleep ${rng.pick([16, 20, 24])}`);
    lines.push('end');
    lines.push('');
  }

  return lines.join('\n');
}

function generateOtherPattern(analyses: SampleAnalysis[], category: string): string {
  if (analyses.length === 0) return '';

  const sample = rng.pick(analyses);
  const loopName = sanitizeVariableName(category) || `other_${rng.int(1, 999)}`;

  const lines: string[] = [];
  lines.push(`# ${category}`);
  lines.push(`live_loop :${loopName} do`);
  lines.push('  sync :clock');

  const entryDelay = rng.pick([0, 4, 8]);
  if (entryDelay > 0) lines.push(`  sleep ${entryDelay}`);

  if (sample.type === 'loop') {
    const bars = sample.detectedBars || rng.pick([2, 4]);
    const beats = bars * 4;
    lines.push(`  sample ${sample.varName}, beat_stretch: ${beats}, amp: ${rng.float(0.4, 0.6).toFixed(2)}`);
    lines.push(`  sleep ${beats}`);
  } else {
    lines.push(`  sample ${sample.varName}, amp: ${rng.float(0.4, 0.6).toFixed(2)}`);
    lines.push(`  sleep ${rng.pick([2, 4, 8])}`);
  }

  lines.push('end');
  return lines.join('\n');
}

export function generateSonicPiCode(
  groups: SampleGroup[],
  options: GeneratorOptions
): string {
  // Initialize RNG with seed for reproducibility, or random for variation
  rng = new SeededRandom(options.seed);

  const analysisByInstrument: Map<InstrumentType, SampleAnalysis[]> = new Map();
  const allAnalyses: SampleAnalysis[] = [];

  for (const group of groups) {
    const prefix = sanitizeVariableName(group.category);
    const groupAnalyses: SampleAnalysis[] = [];

    for (const sample of group.samples) {
      const analysis = analyzeSample(sample, prefix);
      groupAnalyses.push(analysis);
      allAnalyses.push(analysis);
    }

    const existing = analysisByInstrument.get(group.instrument) || [];
    analysisByInstrument.set(group.instrument, [...existing, ...groupAnalyses]);
  }

  const header = `# Auto-generated mix from ${options.samplesPath}
# Generated: ${new Date().toISOString().split('T')[0]} | Seed: ${options.seed || 'random'}
# Analyzed ${allAnalyses.length} samples across ${groups.length} folders
#
# Tip: Edit the patterns below and press Run (Ctrl/Cmd+Enter) to hear changes!
# Tip: Click Generate again for a completely different arrangement!

use_bpm ${options.bpm}
`;

  const variables = generateVariableAssignments(allAnalyses);
  const sections: string[] = [];

  // Always include the clock loop first - all other loops sync to it
  sections.push(generateClockLoop());

  const drumAnalyses = analysisByInstrument.get('drums') || [];
  if (drumAnalyses.length > 0) {
    sections.push(generateDrumPattern(drumAnalyses, options.bpm));
  }

  const bassAnalyses = analysisByInstrument.get('bass') || [];
  if (bassAnalyses.length > 0) {
    sections.push(generateBassPattern(bassAnalyses, options.bpm));
  }

  const synthAnalyses = analysisByInstrument.get('synth') || [];
  if (synthAnalyses.length > 0) {
    sections.push(generateSynthPattern(synthAnalyses, options.bpm));
  }

  const vocalAnalyses = analysisByInstrument.get('vocals') || [];
  if (vocalAnalyses.length > 0) {
    sections.push(generateVocalPattern(vocalAnalyses, options.bpm));
  }

  const fxAnalyses = analysisByInstrument.get('fx') || [];
  if (fxAnalyses.length > 0) {
    sections.push(generateFxPattern(fxAnalyses, options.bpm));
  }

  const otherGroups = groups.filter(g => g.instrument === 'other');
  for (const group of otherGroups) {
    const prefix = sanitizeVariableName(group.category);
    const analyses = group.samples.map(s => analyzeSample(s, prefix));
    sections.push(generateOtherPattern(analyses, group.category));
  }

  return [header, variables, '', ...sections.filter(s => s.length > 0)].join('\n\n');
}

// Generate a single loop for a specific instrument type
export function generateSingleLoop(
  groups: SampleGroup[],
  instrumentType: InstrumentType,
  loopName: string,
  bpm: number
): string {
  rng = new SeededRandom(); // Fresh random each time

  // Try to find samples of the requested type
  let relevantGroups = groups.filter(g => g.instrument === instrumentType);

  // If no samples of requested type, pick a random available type
  if (relevantGroups.length === 0 && groups.length > 0) {
    const availableGroup = rng.pick(groups);
    relevantGroups = [availableGroup];
    instrumentType = availableGroup.instrument;
  }

  if (relevantGroups.length === 0) return '';

  const analyses: SampleAnalysis[] = [];
  for (const group of relevantGroups) {
    const prefix = sanitizeVariableName(group.category);
    for (const sample of group.samples) {
      analyses.push(analyzeSample(sample, prefix));
    }
  }

  switch (instrumentType) {
    case 'drums':
      return generateDrumPattern(analyses, bpm);
    case 'bass':
      return generateBassPattern(analyses, bpm);
    case 'synth':
      return generateSynthPattern(analyses, bpm);
    case 'vocals':
      return generateVocalPattern(analyses, bpm);
    case 'fx':
      return generateFxPattern(analyses, bpm);
    default:
      return generateOtherPattern(analyses, loopName);
  }
}

export function generateEmptyTemplate(bpm: number): string {
  return `# Sample Mixer - Empty Template
# Add your samples folder and click Generate to create a mix!

use_bpm ${bpm}

# Master clock - all loops sync to this
# DO NOT REMOVE - other loops depend on this!
live_loop :clock do
  sleep 4  # One bar
end

live_loop :drums do
  sync :clock
  sample :bd_haus
  sleep 0.5
  sample :drum_cymbal_closed, amp: 0.4
  sleep 0.5
  sample :sn_dolf, amp: 0.8
  sleep 0.5
  sample :drum_cymbal_closed, amp: 0.3
  sleep 0.5
end
`;
}
