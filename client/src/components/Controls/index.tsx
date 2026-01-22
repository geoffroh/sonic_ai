import { useState } from 'react';

interface ControlsProps {
  bpm: number;
  onBpmChange: (bpm: number) => void;
  onRun: () => void;
  onStop: () => void;
  onGenerate: () => void;
  onAddRandomLoop: () => void;
  onRemoveLoop: (loopName: string) => void;
  detectedLoops: string[];
  isRunning: boolean;
  isConnected: boolean;
}

export function Controls({
  bpm,
  onBpmChange,
  onRun,
  onStop,
  onGenerate,
  onAddRandomLoop,
  onRemoveLoop,
  detectedLoops,
  isRunning,
  isConnected,
}: ControlsProps) {
  const [showLoopMenu, setShowLoopMenu] = useState(false);
  const bpmOptions = [80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180];

  return (
    <header className="flex items-center justify-between px-4 py-2 bg-sonic-panel border-b border-sonic-border">
      {/* Left: Title and status */}
      <div className="flex items-center gap-4">
        <h1 className="text-lg font-bold text-sonic-accent">Sample Mixer</h1>
        <div className="flex items-center gap-2 text-xs">
          <span
            className={`w-2 h-2 rounded-full ${isConnected ? 'bg-sonic-success' : 'bg-red-500'}`}
          />
          <span className={isConnected ? 'text-sonic-success' : 'text-red-400'}>
            {isConnected ? 'Sonic Pi Connected' : 'Sonic Pi Disconnected'}
          </span>
        </div>
      </div>

      {/* Right: Controls */}
      <div className="flex items-center gap-3">
        {/* BPM selector */}
        <div className="flex items-center gap-2">
          <label htmlFor="bpm" className="text-sm text-gray-400">
            BPM:
          </label>
          <select
            id="bpm"
            value={bpm}
            onChange={(e) => onBpmChange(parseInt(e.target.value, 10))}
            className="bg-sonic-bg border border-sonic-border rounded px-2 py-1 text-sm focus:outline-none focus:border-sonic-accent"
          >
            {bpmOptions.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        {/* Generate button */}
        <button
          onClick={onGenerate}
          className="flex items-center gap-1 px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium rounded transition-colors"
          title="Generate a completely new arrangement"
        >
          Shuffle All
        </button>

        {/* Add Random Loop button */}
        <button
          onClick={onAddRandomLoop}
          className="flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-500 text-white text-sm font-medium rounded transition-colors"
          title="Add a new random loop"
        >
          + Add Loop
        </button>

        {/* Loop management dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowLoopMenu(!showLoopMenu)}
            className="flex items-center gap-1 px-3 py-1.5 bg-sonic-border hover:bg-gray-600 text-sm rounded transition-colors"
            title="Remove loops"
          >
            <span>Loops ({detectedLoops.length})</span>
            <span className="text-xs">{showLoopMenu ? '▲' : '▼'}</span>
          </button>

          {showLoopMenu && (
            <div className="absolute right-0 top-full mt-1 w-72 bg-sonic-panel border border-sonic-border rounded shadow-lg z-50">
              <div className="p-2 border-b border-sonic-border">
                <span className="text-xs text-gray-400 uppercase">Current Loops</span>
              </div>
              {detectedLoops.length === 0 ? (
                <div className="p-3 text-sm text-gray-500">No loops in code yet</div>
              ) : (
                <div className="max-h-64 overflow-y-auto">
                  {detectedLoops.map((loop) => (
                    <div
                      key={loop}
                      className="flex items-center justify-between px-3 py-2 hover:bg-sonic-bg"
                    >
                      <span className="text-sm text-gray-300 font-mono">
                        :{loop}
                        {loop === 'clock' && (
                          <span className="ml-2 text-xs text-gray-500">(master)</span>
                        )}
                      </span>
                      {loop === 'clock' ? (
                        <span className="px-2 py-0.5 text-xs text-gray-500">Protected</span>
                      ) : (
                        <button
                          onClick={() => {
                            onRemoveLoop(loop);
                            setShowLoopMenu(false);
                          }}
                          className="px-2 py-0.5 text-xs bg-red-600 hover:bg-red-500 text-white rounded"
                          title="Remove this loop"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Run button */}
        <button
          onClick={onRun}
          disabled={!isConnected}
          className={`flex items-center gap-1 px-4 py-1.5 text-sm font-medium rounded transition-colors ${
            isRunning
              ? 'bg-sonic-success text-black'
              : 'bg-green-600 hover:bg-green-500 text-white'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          <span>▶</span>
          <span>Run</span>
        </button>

        {/* Stop button */}
        <button
          onClick={onStop}
          disabled={!isConnected}
          className="flex items-center gap-1 px-4 py-1.5 bg-red-600 hover:bg-red-500 text-white text-sm font-medium rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span>■</span>
          <span>Stop</span>
        </button>
      </div>
    </header>
  );
}
