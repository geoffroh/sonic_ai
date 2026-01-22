# Live Coding Sample Mixer

A live-coding sample mixer that uses Sonic Pi as the audio engine. Analyze your samples folder, generate Sonic Pi code, and edit/run it in a web-based live-coding environment.

## Prerequisites

- **Sonic Pi** installed and running (download from [sonic-pi.net](https://sonic-pi.net))
- **Node.js 18+**
- A folder with audio samples organized in subfolders (e.g., `drums/`, `bass/`, `synth/`)

## Quick Start

1. **Install dependencies:**
   ```bash
   npm run install:all
   ```

2. **Start Sonic Pi** (must be running before the app can send audio commands)

3. **Start the app:**
   ```bash
   npm run dev
   ```

4. Open http://localhost:5173 in your browser

5. Configure your samples folder path in the sidebar, click **Generate**, then click **Run**!

## Project Structure

```
sonic_ai/
├── server/           # Express server with OSC bridge
│   └── src/
│       ├── routes/   # API endpoints
│       └── services/ # Scanner, generator, OSC client
├── client/           # React UI with Monaco editor
│   └── src/
│       ├── components/
│       └── api/
└── samples/          # Your audio samples (configurable)
```

## Sample Folder Organization

Organize your samples in subfolders for automatic instrument detection:

```
samples/
├── drums/           -> Creates drum pattern
│   ├── kick_01.wav
│   ├── snare_01.wav
│   └── hihat_01.wav
├── bass/            -> Creates bass loop
│   └── sub_loop.wav
├── synth/           -> Creates synth/pad layer
│   └── pad_long.wav
└── fx/              -> Creates FX triggers
    └── riser.wav
```

Supported formats: `.wav`, `.mp3`, `.aiff`, `.flac`, `.ogg`

## Keyboard Shortcuts

- **Ctrl/Cmd + Enter**: Run code

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/samples` | List samples grouped by instrument |
| POST | `/api/samples/generate` | Generate Sonic Pi code |
| POST | `/api/run` | Send code to Sonic Pi |
| POST | `/api/stop` | Stop all Sonic Pi jobs |
| GET | `/api/status` | Check Sonic Pi connection |

## Troubleshooting

**Sonic Pi not connecting?**
- Make sure Sonic Pi is running before starting the server
- Check that port 4560 is not blocked

**No samples found?**
- Verify your samples path is correct
- Ensure you have audio files in the folder
- Check file extensions are supported

## License

MIT
