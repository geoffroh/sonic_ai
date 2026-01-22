import { Client } from 'node-osc';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

// Temp file for code that's too large to send via OSC
const TEMP_CODE_FILE = path.join(os.tmpdir(), 'sonic_ai_code.rb');

// Sonic Pi log file location (for auto-detecting port and token)
const SONIC_PI_LOG_PATH = path.join(os.homedir(), '.sonic-pi', 'log', 'spider.log');

let oscClient: Client | null = null;
let detectedPort: number | null = null;
let detectedToken: number | null = null;

interface SonicPiConfig {
  port: number;
  token: number;
}

async function detectSonicPiConfig(): Promise<SonicPiConfig> {
  // Return cached values if available
  if (detectedPort && detectedToken) {
    return { port: detectedPort, token: detectedToken };
  }

  // Try to read from Sonic Pi log file
  try {
    const content = await fs.readFile(SONIC_PI_LOG_PATH, 'utf-8');

    // Look for server_port: {:server_port=>36574, ...}
    const portMatch = content.match(/:server_port\s*=>\s*(\d+)/);
    if (portMatch) {
      detectedPort = parseInt(portMatch[1], 10);
      console.log(`📡 Auto-detected Sonic Pi server port: ${detectedPort}`);
    }

    // Look for token: Token: -768329047
    const tokenMatch = content.match(/Token:\s*(-?\d+)/);
    if (tokenMatch) {
      detectedToken = parseInt(tokenMatch[1], 10);
      console.log(`🔑 Auto-detected Sonic Pi token: ${detectedToken}`);
    }
  } catch (error) {
    console.error('Could not read Sonic Pi log file:', error);
  }

  // Use environment variables as fallback/override
  if (process.env.SONIC_PI_PORT) {
    detectedPort = parseInt(process.env.SONIC_PI_PORT, 10);
    console.log(`📡 Using configured Sonic Pi port: ${detectedPort}`);
  }

  if (process.env.SONIC_PI_TOKEN) {
    detectedToken = parseInt(process.env.SONIC_PI_TOKEN, 10);
    console.log(`🔑 Using configured Sonic Pi token`);
  }

  // Final fallbacks
  if (!detectedPort) {
    detectedPort = 4560;
    console.log('📡 Using default Sonic Pi port: 4560');
  }

  if (!detectedToken) {
    detectedToken = 0;
    console.log('🔑 Warning: No Sonic Pi token found, commands may be rejected');
  }

  return { port: detectedPort, token: detectedToken };
}

async function getClient(): Promise<Client> {
  const config = await detectSonicPiConfig();
  const host = process.env.SONIC_PI_HOST || '127.0.0.1';

  if (!oscClient) {
    oscClient = new Client(host, config.port);
    console.log(`📡 OSC client connected to ${host}:${config.port}`);
  }
  return oscClient;
}

async function getToken(): Promise<number> {
  const config = await detectSonicPiConfig();
  return config.token;
}

// Reset client (useful if Sonic Pi restarts with a new port/token)
export function resetClient(): void {
  if (oscClient) {
    oscClient.close();
    oscClient = null;
  }
  detectedPort = null;
  detectedToken = null;
  console.log('📡 OSC client reset - will re-detect port and token on next request');
}

// Max safe UDP payload size (leaving room for OSC overhead)
const MAX_OSC_SIZE = 8192;

export async function runCode(code: string): Promise<void> {
  // If code is small enough, send directly
  if (code.length < MAX_OSC_SIZE) {
    return sendCodeDirectly(code);
  }

  // Otherwise, write to file and use run_file
  console.log(`Code too large (${code.length} bytes), using file-based execution`);
  await fs.writeFile(TEMP_CODE_FILE, code, 'utf-8');

  // Send a command to run the file
  const runFileCode = `run_file "${TEMP_CODE_FILE}"`;
  return sendCodeDirectly(runFileCode);
}

async function sendCodeDirectly(code: string): Promise<void> {
  const client = await getClient();
  const token = await getToken();

  return new Promise((resolve, reject) => {
    try {
      client.send('/run-code', token, code, (err: Error | null) => {
        if (err) {
          console.error('OSC send error:', err);
          reject(err);
        } else {
          console.log('✅ Code sent to Sonic Pi');
          resolve();
        }
      });
    } catch (error) {
      console.error('OSC client error:', error);
      reject(error);
    }
  });
}

export async function stopAll(): Promise<void> {
  const client = await getClient();
  const token = await getToken();

  return new Promise((resolve, reject) => {
    try {
      client.send('/stop-all-jobs', token, (err: Error | null) => {
        if (err) {
          console.error('OSC send error:', err);
          reject(err);
        } else {
          console.log('⏹️ Stop command sent to Sonic Pi');
          resolve();
        }
      });
    } catch (error) {
      console.error('OSC client error:', error);
      reject(error);
    }
  });
}

export async function checkConnection(): Promise<boolean> {
  try {
    const client = await getClient();
    const token = await getToken();

    return new Promise((resolve) => {
      // Send a harmless ping - just a comment
      client.send('/run-code', token, '# ping', (err: Error | null) => {
        if (err) {
          resolve(false);
        } else {
          resolve(true);
        }
      });
    });
  } catch {
    return false;
  }
}

export async function getDetectedPort(): Promise<number> {
  const config = await detectSonicPiConfig();
  return config.port;
}

export function closeConnection(): void {
  if (oscClient) {
    oscClient.close();
    oscClient = null;
    console.log('📡 OSC client disconnected');
  }
}
