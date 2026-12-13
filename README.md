# Islamic History Studio

Local, subscription-free documentary and Shorts studio for Hindi/Urdu/English Islamic historical storytelling.

## Windows startup

Install Node.js 20+ and FFmpeg (`ffmpeg -version` must work). Clone the repository and run:

```powershell
npm start
```

Open **http://localhost:4173** in Chrome or Edge. No Docker or paid AI API, and no npm dependencies.

Paste a narrative, choose long video (16:9) or Short (9:16), click Generate Scenes, then optionally upload a WAV or MP3 voice-over. Review scene choices and timing in the editor. Click **Record & Export MP4**; keep the tab in the foreground during real-time capture. FFmpeg transcodes to H.264 CRF 17 / 1080p / 30 FPS with AAC 192 kbps audio when supplied.

## What is and is not implemented

- Seed-driven procedural Canvas artwork: various atmospheric backgrounds, dunes, caves, sea, forts, mountains, city buildings, warriors, cavalry, palms, and animated schematic routes. Different backgrounds/actions/seeds vary the composition; this is **not** hundreds of independently illustrated or photorealistic images. Artistic non-duplication is not guaranteed.
- Rule-based Hindi/Urdu/English keyword matching generates provisional scene locations/actions; it does not truly understand historical meaning. Review the generated storyboard.
- Voice upload automatically scales the scene durations to match **total narration duration**. Exact per-sentence or word timestamps are **not** detected. Use individual scene duration edits for finer alignment.
- Export uses browser MediaRecorder and local FFmpeg. MP4 settings are high quality but frame drops may occur on slower PCs or background tabs.
- Illustrated maps are schematic, **not verified historical routes**. Verify battle claims, years and depictions independently.
- Input project JSON export/import is supported. Demo script supplied in UI.

## Architecture

`public/index.html` is the self-contained, dependency-free timeline editor, visual generator, audio preview and recording frontend.
`server/index.js` is the local HTTP server and FFmpeg H.264 exporter.

This is a working foundation, not an AI image/video generation system. Never present religious legends as verified history without evidence.
