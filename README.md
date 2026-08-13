# Arabic → Urdu Subtitle Generator

A client-side web app that converts Arabic subtitles (`.srt`) into Urdu subtitles.
Paste or upload an Arabic SRT file, translate it to Urdu, edit the result, and
download a fresh `.srt` file — all in your browser.

## Features

- Paste Arabic text or upload a `.srt` / `.txt` file
- Robust SRT parsing (handles `HH:MM:SS,mmm` and `MM:SS,mmm` timestamps, multi-line cues)
- One-click translation of every cue to Urdu via the free [MyMemory API](https://mymemory.translated.net)
- Urdu-only or dual-line (Arabic + Urdu) output modes
- Editable per-cue Urdu preview before export
- Downloads a valid UTF-8 `.srt` file
- RTL rendering for Arabic and Urdu text

## Getting started

Requires Node.js 18+.

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Scripts

| Command          | Description                  |
| ---------------- | ---------------------------- |
| `npm run dev`    | Start the Vite dev server    |
| `npm run build`  | Production build to `dist/`  |
| `npm run preview`| Preview the production build |

## Notes

- Translation runs through MyMemory's free endpoint (`ar|ur`). No API key is
  required. You can optionally add an email address, which raises the free
  daily quota from 5,000 to 50,000 characters.
- Subtitles that fail to translate fall back to the original Arabic line.
- Translations are processed 5 lines at a time with a built-in cancel button.
