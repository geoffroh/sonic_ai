const API_BASE = '/api';

export interface Sample {
  name: string;
  path: string;
  relativePath: string;
  category: string;
  extension: string;
}

export interface SampleGroup {
  category: string;
  instrument: string;
  samples: Sample[];
}

export interface SamplesResponse {
  success: boolean;
  samplesPath: string;
  groups: SampleGroup[];
  totalSamples: number;
  error?: string;
}

export interface GenerateResponse {
  success: boolean;
  code: string;
  samplesPath?: string;
  message?: string;
  error?: string;
}

export interface StatusResponse {
  success: boolean;
  connected: boolean;
  host: string;
  port: number;
  message: string;
  error?: string;
}

export interface RunResponse {
  success: boolean;
  message: string;
  timestamp: string;
  error?: string;
}

export async function getSamples(path?: string): Promise<SamplesResponse> {
  const url = path ? `${API_BASE}/samples?path=${encodeURIComponent(path)}` : `${API_BASE}/samples`;
  const response = await fetch(url);
  return response.json();
}

export async function generateCode(path?: string, bpm: number = 120): Promise<GenerateResponse> {
  const response = await fetch(`${API_BASE}/samples/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path, bpm }),
  });
  return response.json();
}

export async function runCode(code: string): Promise<RunResponse> {
  const response = await fetch(`${API_BASE}/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  });
  return response.json();
}

export async function stopAll(): Promise<RunResponse> {
  const response = await fetch(`${API_BASE}/stop`, {
    method: 'POST',
  });
  return response.json();
}

export async function getStatus(): Promise<StatusResponse> {
  const response = await fetch(`${API_BASE}/status`);
  return response.json();
}

export interface RegenerateLoopResponse {
  success: boolean;
  code: string;
  instrumentType: string;
  loopName: string;
  error?: string;
}

export async function regenerateLoop(
  instrumentType: string,
  loopName: string,
  path?: string,
  bpm: number = 120
): Promise<RegenerateLoopResponse> {
  const response = await fetch(`${API_BASE}/samples/regenerate-loop`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path, instrumentType, loopName, bpm }),
  });
  return response.json();
}
