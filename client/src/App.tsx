import { useState, useEffect, useCallback, useMemo } from 'react';
import { CodeEditor } from './components/CodeEditor';
import { Controls } from './components/Controls';
import { Console, LogEntry } from './components/Console';
import { SamplePanel } from './components/SamplePanel';
import * as api from './api';
import type { SampleGroup } from './api';

const DEFAULT_CODE = `# Sample Mixer - Sonic Pi Live Coding
# Configure your samples path in the sidebar, then click Shuffle All!

use_bpm 120

# Example pattern (will be replaced when you generate)
live_loop :example do
  sample :bd_haus
  sleep 0.5
  sample :drum_cymbal_closed, amp: 0.3
  sleep 0.5
end
`;

// Helper to detect live_loop names in code
function detectLoops(code: string): string[] {
  const regex = /live_loop\s+:(\w+)\s+do/g;
  const loops: string[] = [];
  let match;
  while ((match = regex.exec(code)) !== null) {
    loops.push(match[1]);
  }
  return loops;
}

// Helper to find loop boundaries in code
function findLoopBoundaries(code: string, loopName: string): { start: number; end: number } | null {
  // Match the live_loop and find its corresponding end
  const loopStartRegex = new RegExp(`(#[^\\n]*\\n)?live_loop\\s+:${loopName}\\s+do`, 'g');
  const match = loopStartRegex.exec(code);

  if (!match) return null;

  const startIndex = match.index;
  let depth = 1;
  let pos = match.index + match[0].length;

  // Find matching 'end' by counting do/end pairs
  while (pos < code.length && depth > 0) {
    const remaining = code.slice(pos);

    // Look for 'do' or 'end' keywords
    const doMatch = remaining.match(/^\s*\b(\d+\.times\s+)?do\b/);
    const endMatch = remaining.match(/^\s*\bend\b/);

    if (doMatch && remaining.indexOf('do') < (endMatch ? remaining.indexOf('end') : Infinity)) {
      depth++;
      pos += remaining.indexOf('do') + 2;
    } else if (endMatch) {
      depth--;
      if (depth === 0) {
        pos += remaining.indexOf('end') + 3;
        break;
      }
      pos += remaining.indexOf('end') + 3;
    } else {
      pos++;
    }
  }

  return { start: startIndex, end: pos };
}

// Generate unique loop name
function generateUniqueLoopName(baseName: string, existingLoops: string[]): string {
  if (!existingLoops.includes(baseName)) {
    return baseName;
  }
  let counter = 2;
  while (existingLoops.includes(`${baseName}${counter}`)) {
    counter++;
  }
  return `${baseName}${counter}`;
}

function App() {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [bpm, setBpm] = useState(120);
  const [samplesPath, setSamplesPath] = useState('./samples');
  const [sampleGroups, setSampleGroups] = useState<SampleGroup[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  // Detect loops in current code
  const detectedLoops = useMemo(() => detectLoops(code), [code]);

  const addLog = useCallback((type: LogEntry['type'], message: string) => {
    setLogs((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random()}`,
        type,
        message,
        timestamp: new Date(),
      },
    ]);
  }, []);

  // Check Sonic Pi connection
  useEffect(() => {
    const checkStatus = async () => {
      try {
        const status = await api.getStatus();
        setIsConnected(status.connected);
      } catch {
        setIsConnected(false);
      }
    };

    checkStatus();
    const interval = setInterval(checkStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  // Load samples on mount
  useEffect(() => {
    loadSamples();
  }, []);

  const loadSamples = async (path?: string) => {
    setLoading(true);
    try {
      const result = await api.getSamples(path || samplesPath);
      if (result.success) {
        setSampleGroups(result.groups);
        setSamplesPath(result.samplesPath);
        addLog('info', `Loaded ${result.totalSamples} samples from ${result.groups.length} folders`);
      } else {
        addLog('error', result.error || 'Failed to load samples');
      }
    } catch (error) {
      addLog('error', `Failed to load samples: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  // Generate all new code
  const handleGenerate = async () => {
    setLoading(true);
    try {
      const result = await api.generateCode(samplesPath, bpm);
      if (result.success) {
        setCode(result.code);
        addLog('success', result.message || 'New arrangement generated!');
      } else {
        addLog('error', result.error || 'Failed to generate code');
      }
    } catch (error) {
      addLog('error', `Failed to generate code: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  // Add a random new loop
  const handleAddRandomLoop = async () => {
    try {
      // Pick a random instrument type
      const instrumentTypes = ['drums', 'bass', 'synth', 'vocals', 'fx'];
      const instrumentType = instrumentTypes[Math.floor(Math.random() * instrumentTypes.length)];

      // Generate a unique loop name
      const baseNames: Record<string, string> = {
        drums: 'drums',
        bass: 'bass',
        synth: 'synth',
        vocals: 'vox',
        fx: 'fx',
      };
      const baseName = baseNames[instrumentType] || instrumentType;
      const loopName = generateUniqueLoopName(baseName, detectedLoops);

      addLog('info', `Adding new ${instrumentType} loop...`);

      const result = await api.regenerateLoop(instrumentType, loopName, samplesPath, bpm);

      if (result.success && result.code) {
        // Append the new loop to the code
        setCode(code + '\n\n' + result.code);
        addLog('success', `Added new :${loopName} loop`);
      } else {
        addLog('error', result.error || 'Failed to add loop');
      }
    } catch (error) {
      addLog('error', `Failed to add loop: ${error}`);
    }
  };

  // Remove a loop from the code
  const handleRemoveLoop = (loopName: string) => {
    // Prevent removal of the clock loop - it's required for sync
    if (loopName === 'clock') {
      addLog('warning', 'Cannot remove :clock loop - other loops sync to it');
      return;
    }

    const boundaries = findLoopBoundaries(code, loopName);

    if (boundaries) {
      const before = code.slice(0, boundaries.start);
      const after = code.slice(boundaries.end);
      // Clean up extra newlines
      const newCode = (before + after).replace(/\n{3,}/g, '\n\n');
      setCode(newCode);
      addLog('info', `Removed :${loopName} loop`);
    } else {
      addLog('warning', `Could not find :${loopName} loop to remove`);
    }
  };

  // Run code
  const handleRun = async () => {
    if (!isConnected) {
      addLog('error', 'Sonic Pi is not connected. Please start Sonic Pi first.');
      return;
    }

    try {
      addLog('info', 'Sending code to Sonic Pi...');
      const result = await api.runCode(code);
      if (result.success) {
        setIsRunning(true);
        addLog('success', 'Code is running!');
      } else {
        addLog('error', result.error || 'Failed to run code');
      }
    } catch (error) {
      addLog('error', `Failed to run code: ${error}`);
    }
  };

  // Stop all
  const handleStop = async () => {
    try {
      addLog('info', 'Stopping all jobs...');
      const result = await api.stopAll();
      if (result.success) {
        setIsRunning(false);
        addLog('info', 'All jobs stopped');
      } else {
        addLog('error', result.error || 'Failed to stop');
      }
    } catch (error) {
      addLog('error', `Failed to stop: ${error}`);
    }
  };

  const handlePathChange = (path: string) => {
    setSamplesPath(path);
    loadSamples(path);
  };

  const handleClearLogs = () => {
    setLogs([]);
  };

  return (
    <div className="h-screen flex flex-col bg-sonic-bg">
      <Controls
        bpm={bpm}
        onBpmChange={setBpm}
        onRun={handleRun}
        onStop={handleStop}
        onGenerate={handleGenerate}
        onAddRandomLoop={handleAddRandomLoop}
        onRemoveLoop={handleRemoveLoop}
        detectedLoops={detectedLoops}
        isRunning={isRunning}
        isConnected={isConnected}
      />

      <div className="flex-1 flex overflow-hidden">
        <div className="w-64 shrink-0">
          <SamplePanel
            groups={sampleGroups}
            samplesPath={samplesPath}
            onPathChange={handlePathChange}
            onRefresh={() => loadSamples()}
            loading={loading}
          />
        </div>

        <div className="flex-1 flex flex-col">
          <div className="flex-1 min-h-0">
            <CodeEditor code={code} onChange={setCode} onRun={handleRun} />
          </div>

          <div className="h-32 shrink-0">
            <Console logs={logs} onClear={handleClearLogs} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
