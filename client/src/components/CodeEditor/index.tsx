import Editor, { OnMount } from '@monaco-editor/react';
import { useRef, useCallback } from 'react';

interface CodeEditorProps {
  code: string;
  onChange: (code: string) => void;
  onRun?: () => void;
}

export function CodeEditor({ code, onChange, onRun }: CodeEditorProps) {
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);

  const handleEditorMount: OnMount = useCallback(
    (editor, monaco) => {
      editorRef.current = editor;

      // Register Ruby language for Sonic Pi
      monaco.languages.register({ id: 'ruby' });

      // Add Sonic Pi specific keywords to Ruby
      monaco.languages.setMonarchTokensProvider('ruby', {
        keywords: [
          'live_loop',
          'sample',
          'play',
          'sleep',
          'use_bpm',
          'sync',
          'cue',
          'in_thread',
          'with_fx',
          'use_synth',
          'do',
          'end',
          'if',
          'else',
          'elsif',
          'unless',
          'while',
          'until',
          'for',
          'loop',
          'def',
          'return',
          'true',
          'false',
          'nil',
          'and',
          'or',
          'not',
          'amp',
          'rate',
          'pan',
          'attack',
          'decay',
          'sustain',
          'release',
          'beat_stretch',
          'pitch_stretch',
        ],
        symbols: /[=><!~?:&|+\-*\/\^%]+/,
        tokenizer: {
          root: [
            [/#.*$/, 'comment'],
            [/"([^"\\]|\\.)*$/, 'string.invalid'],
            [/"/, 'string', '@string'],
            [/'([^'\\]|\\.)*$/, 'string.invalid'],
            [/'/, 'string', '@stringSingle'],
            [/:[\w]+/, 'type.identifier'],
            [/\d+\.?\d*/, 'number'],
            [
              /[a-zA-Z_]\w*/,
              {
                cases: {
                  '@keywords': 'keyword',
                  '@default': 'identifier',
                },
              },
            ],
            [/[{}()\[\]]/, '@brackets'],
            [/@symbols/, 'operator'],
            [/[;,.]/, 'delimiter'],
          ],
          string: [
            [/[^\\"]+/, 'string'],
            [/\\./, 'string.escape'],
            [/"/, 'string', '@pop'],
          ],
          stringSingle: [
            [/[^\\']+/, 'string'],
            [/\\./, 'string.escape'],
            [/'/, 'string', '@pop'],
          ],
        },
      });

      // Define editor theme
      monaco.editor.defineTheme('sonic-pi-dark', {
        base: 'vs-dark',
        inherit: true,
        rules: [
          { token: 'keyword', foreground: 'ff6b9d', fontStyle: 'bold' },
          { token: 'comment', foreground: '6a9955' },
          { token: 'string', foreground: 'ce9178' },
          { token: 'number', foreground: 'b5cea8' },
          { token: 'type.identifier', foreground: '4ec9b0' },
          { token: 'identifier', foreground: '9cdcfe' },
        ],
        colors: {
          'editor.background': '#1e1e1e',
          'editor.foreground': '#d4d4d4',
          'editor.lineHighlightBackground': '#2a2a2a',
          'editorCursor.foreground': '#ff6b9d',
          'editor.selectionBackground': '#264f78',
        },
      });

      monaco.editor.setTheme('sonic-pi-dark');

      // Add Ctrl+Enter / Cmd+Enter to run code
      editor.addAction({
        id: 'run-code',
        label: 'Run Code',
        keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter],
        run: () => {
          onRun?.();
        },
      });

      // Focus editor
      editor.focus();
    },
    [onRun]
  );

  const handleChange = useCallback(
    (value: string | undefined) => {
      onChange(value || '');
    },
    [onChange]
  );

  return (
    <div className="h-full w-full">
      <Editor
        height="100%"
        defaultLanguage="ruby"
        value={code}
        onChange={handleChange}
        onMount={handleEditorMount}
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          fontFamily: "'Fira Code', 'Monaco', 'Menlo', monospace",
          lineNumbers: 'on',
          renderLineHighlight: 'line',
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
          wordWrap: 'on',
          padding: { top: 16, bottom: 16 },
        }}
        loading={
          <div className="flex items-center justify-center h-full text-gray-400">
            Loading editor...
          </div>
        }
      />
    </div>
  );
}
