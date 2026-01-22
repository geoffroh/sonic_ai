import { useState } from 'react';
import type { SampleGroup } from '../../api';

interface SamplePanelProps {
  groups: SampleGroup[];
  samplesPath: string;
  onPathChange: (path: string) => void;
  onRefresh: () => void;
  loading: boolean;
}

function InstrumentIcon({ instrument }: { instrument: string }) {
  const icons: Record<string, string> = {
    drums: '🥁',
    bass: '🎸',
    synth: '🎹',
    vocals: '🎤',
    fx: '✨',
    other: '🎵',
  };
  return <span className="mr-2">{icons[instrument] || icons.other}</span>;
}

export function SamplePanel({
  groups,
  samplesPath,
  onPathChange,
  onRefresh,
  loading,
}: SamplePanelProps) {
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(groups.map((g) => g.category)));
  const [editingPath, setEditingPath] = useState(false);
  const [pathInput, setPathInput] = useState(samplesPath);

  const toggleGroup = (category: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  const handlePathSubmit = () => {
    onPathChange(pathInput);
    setEditingPath(false);
  };

  return (
    <div className="h-full flex flex-col bg-sonic-panel border-r border-sonic-border">
      {/* Header */}
      <div className="p-3 border-b border-sonic-border">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">Samples</h2>
          <button
            onClick={onRefresh}
            disabled={loading}
            className="text-xs px-2 py-1 bg-sonic-border hover:bg-gray-600 rounded transition-colors disabled:opacity-50"
          >
            {loading ? '...' : 'Refresh'}
          </button>
        </div>

        {/* Path input */}
        {editingPath ? (
          <div className="flex gap-1">
            <input
              type="text"
              value={pathInput}
              onChange={(e) => setPathInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handlePathSubmit()}
              className="flex-1 text-xs px-2 py-1 bg-sonic-bg border border-sonic-border rounded focus:outline-none focus:border-sonic-accent"
              autoFocus
            />
            <button
              onClick={handlePathSubmit}
              className="text-xs px-2 py-1 bg-sonic-accent text-white rounded"
            >
              OK
            </button>
          </div>
        ) : (
          <button
            onClick={() => setEditingPath(true)}
            className="w-full text-left text-xs text-gray-400 hover:text-gray-300 truncate"
            title={samplesPath}
          >
            📁 {samplesPath || 'Click to set path...'}
          </button>
        )}
      </div>

      {/* Sample tree */}
      <div className="flex-1 overflow-y-auto p-2">
        {loading ? (
          <div className="text-gray-400 text-sm p-2">Scanning...</div>
        ) : groups.length === 0 ? (
          <div className="text-gray-400 text-sm p-2">
            No samples found.
            <br />
            <span className="text-xs">Add audio files to your samples folder.</span>
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.category} className="mb-1">
              <button
                onClick={() => toggleGroup(group.category)}
                className="w-full flex items-center px-2 py-1.5 text-sm text-gray-300 hover:bg-sonic-border rounded transition-colors"
              >
                <span className="mr-1 text-xs text-gray-500">
                  {expandedGroups.has(group.category) ? '▼' : '▶'}
                </span>
                <InstrumentIcon instrument={group.instrument} />
                <span className="flex-1 text-left truncate">{group.category}</span>
                <span className="text-xs text-gray-500">{group.samples.length}</span>
              </button>

              {expandedGroups.has(group.category) && (
                <div className="ml-4 border-l border-sonic-border">
                  {group.samples.map((sample) => (
                    <div
                      key={sample.path}
                      className="flex items-center px-3 py-1 text-xs text-gray-400 hover:text-gray-300 hover:bg-sonic-bg rounded-r cursor-default"
                      title={sample.path}
                    >
                      <span className="mr-2 text-gray-500">♪</span>
                      <span className="truncate">{sample.name}</span>
                      <span className="ml-auto text-gray-600">{sample.extension}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Stats footer */}
      <div className="p-2 border-t border-sonic-border text-xs text-gray-500">
        {groups.reduce((sum, g) => sum + g.samples.length, 0)} samples in {groups.length} folders
      </div>
    </div>
  );
}
