import { useEffect, useRef } from 'react';

export interface LogEntry {
  id: string;
  type: 'info' | 'success' | 'error' | 'warning';
  message: string;
  timestamp: Date;
}

interface ConsoleProps {
  logs: LogEntry[];
  onClear: () => void;
}

function LogIcon({ type }: { type: LogEntry['type'] }) {
  switch (type) {
    case 'success':
      return <span className="text-sonic-success">✓</span>;
    case 'error':
      return <span className="text-red-400">✗</span>;
    case 'warning':
      return <span className="text-sonic-warning">⚠</span>;
    default:
      return <span className="text-gray-400">▸</span>;
  }
}

export function Console({ logs, onClear }: ConsoleProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new logs are added
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="h-full flex flex-col bg-sonic-panel border-t border-sonic-border">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-sonic-border">
        <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">Console</span>
        <button
          onClick={onClear}
          className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
        >
          Clear
        </button>
      </div>

      {/* Log output */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-2 font-mono text-xs space-y-0.5"
      >
        {logs.length === 0 ? (
          <div className="text-gray-500 italic">
            Ready. Press Run (Ctrl/Cmd+Enter) to execute code.
          </div>
        ) : (
          logs.map((log) => (
            <div
              key={log.id}
              className={`flex items-start gap-2 ${
                log.type === 'error'
                  ? 'text-red-400'
                  : log.type === 'success'
                  ? 'text-sonic-success'
                  : log.type === 'warning'
                  ? 'text-sonic-warning'
                  : 'text-gray-300'
              }`}
            >
              <span className="text-gray-600 shrink-0">{formatTime(log.timestamp)}</span>
              <LogIcon type={log.type} />
              <span className="whitespace-pre-wrap break-all">{log.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
