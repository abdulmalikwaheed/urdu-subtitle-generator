import { useEffect, useMemo, useRef, useState } from 'react'
import { parseSrt } from './srt.js'
import { translateCues, TranslationError } from './translate.js'

const SAMPLE = `1
00:00:01,000 --> 00:00:04,500
مرحباً بكم في برنامجنا اليوم

2
00:00:05,000 --> 00:00:08,200
نبدأ الآن مع تقرير خاص عن التعليم

3
00:00:09,000 --> 00:00:12,800
قال المعلم: العلم نور والجهل ظلام

4
00:00:13,500 --> 00:00:16,900
نتمنى لكم مشاهدة ممتعة

5
00:00:17,500 --> 00:00:20,000
إلى اللقاء في الحلقة القادمة
`

function download(filename, text) {
  // Prepend the UTF-8 Byte Order Mark (BOM) so that programs like CapCut and Adobe Premiere Pro
  // correctly recognize the file as UTF-8 encoded, preventing letters from displaying as boxes/tofu or being missing.
  const blob = new Blob(['\ufeff' + text], { type: 'application/x-subrip;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export default function App() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState('urdu')
  const [email, setEmail] = useState('')
  const [translating, setTranslating] = useState(false)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [error, setError] = useState('')
  const [urduTranslations, setUrduTranslations] = useState({})
  const fileRef = useRef(null)
  const abortRef = useRef(null)

  const cues = useMemo(() => {
    const parsed = parseSrt(input)
    return parsed.map((c, i) => ({
      ...c,
      id: i,
      urdu: urduTranslations[i] !== undefined ? urduTranslations[i] : '',
    }))
  }, [input, urduTranslations])

  const translatedCount = cues.filter((c) => c.urdu.trim()).length

  useEffect(() => {
    return () => abortRef.current?.abort()
  }, [])

  function handleFile(file) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setInput(String(reader.result))
      setUrduTranslations({})
    }
    reader.readAsText(file, 'utf-8')
  }

  function updateUrdu(id, value) {
    setUrduTranslations((prev) => ({
      ...prev,
      [id]: value,
    }))
  }

  async function handleTranslate() {
    if (cues.length === 0) {
      setError('No subtitles parsed yet. Paste or upload an SRT file first.')
      return
    }
    setError('')
    setTranslating(true)
    setProgress({ done: 0, total: cues.length })
    abortRef.current = new AbortController()
    try {
      const results = await translateCues(cues, {
        email: email.trim(),
        signal: abortRef.current.signal,
        onProgress: (done) => setProgress({ done, total: cues.length }),
      })
      const newTranslations = {}
      results.forEach((translatedText, i) => {
        newTranslations[i] = translatedText
      })
      setUrduTranslations(newTranslations)
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(
          err instanceof TranslationError
            ? err.message
            : `Translation failed: ${err.message}`,
        )
      }
    } finally {
      setTranslating(false)
    }
  }

  function handleDownload() {
    if (cues.length === 0) return
    const body = cues
      .map((c, i) => {
        const text =
          mode === 'dual'
            ? `${c.arabic}\n${c.urdu || c.arabic}`
            : c.urdu || c.arabic
        return `${i + 1}\n${c.start} --> ${c.end}\n${text}`
      })
      .join('\n\n')
    download('urdu-subtitles.srt', body)
  }

  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0

  return (
    <div className="app">
      <header>
        <h1>Arabic → Urdu Subtitle Generator</h1>
        <p className="tagline">
          Upload an Arabic <code>.srt</code>, get editable Urdu subtitles in seconds.
        </p>
      </header>

      <section className="input-panel">
        <div className="input-toolbar">
          <div className="file-controls">
            <label className="btn ghost">
              Upload .srt
              <input
                type="file"
                accept=".srt,.txt"
                ref={fileRef}
                onChange={(e) => {
                  handleFile(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>
            <button
              className="btn ghost"
              onClick={() => {
                setInput(SAMPLE)
                setUrduTranslations({})
                setError('')
              }}
            >
              Load sample
            </button>
            <button
              className="btn ghost"
              onClick={() => {
                setInput('')
                setUrduTranslations({})
              }}
            >
              Clear
            </button>
          </div>
          <div className="mode-controls">
            <label>
              <input
                type="radio"
                name="mode"
                checked={mode === 'urdu'}
                onChange={() => setMode('urdu')}
              />
              Urdu only
            </label>
            <label>
              <input
                type="radio"
                name="mode"
                checked={mode === 'dual'}
                onChange={() => setMode('dual')}
              />
              Arabic + Urdu
            </label>
          </div>
        </div>

        <textarea
          className="input-box"
          dir="rtl"
          placeholder={'Paste your Arabic SRT here…\n\n1\n00:00:01,000 --> 00:00:04,000\nالنص العربي'}
          value={input}
          onChange={(e) => {
            setInput(e.target.value)
            setUrduTranslations({})
            setError('')
          }}
        />
      </section>

      <section className="controls">
        <div className="email-field">
          <label htmlFor="email">Optional email (boosts free quota)</label>
          <input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="action-row">
          <button
            className="btn primary"
            disabled={translating || cues.length === 0}
            onClick={handleTranslate}
          >
            {translating ? `Translating… ${progress.done}/${progress.total}` : 'Translate to Urdu'}
          </button>
          {translating && (
            <button
              className="btn danger"
              onClick={() => abortRef.current?.abort()}
            >
              Cancel
            </button>
          )}
          <button
            className="btn primary"
            disabled={cues.length === 0 || translating}
            onClick={handleDownload}
          >
            Download .srt
          </button>
        </div>

        {translating && (
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
        )}
        {error && <p className="error">{error}</p>}
      </section>

      {cues.length > 0 && (
        <section className="preview">
          <div className="preview-header">
            <h2>
              Preview <span className="badge">{cues.length} cues</span>
              {translatedCount > 0 && (
                <span className="badge ok">{translatedCount} translated</span>
              )}
            </h2>
            <p>Edit the Urdu text below as needed.</p>
          </div>
          <div className="cues">
            {cues.map((c) => (
              <div className="cue" key={c.id}>
                <div className="cue-meta">
                  <span className="cue-index">{c.index}</span>
                  <span className="cue-time">
                    {c.start} → {c.end}
                  </span>
                </div>
                <div className="cue-langs">
                  <div className="lang-block">
                    <span className="lang-label">Arabic</span>
                    <p className="lang-text" dir="rtl">
                      {c.arabic}
                    </p>
                  </div>
                  <div className="lang-block">
                    <span className="lang-label">Urdu</span>
                    <textarea
                      className="urdu-edit"
                      dir="rtl"
                      rows={c.arabic.split('\n').length}
                      value={c.urdu}
                      placeholder="—"
                      onChange={(e) => updateUrdu(c.id, e.target.value)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <footer>
        Translations powered by{' '}
        <a href="https://mymemory.translated.net" target="_blank" rel="noreferrer">
          MyMemory
        </a>
        . Text never leaves your browser except for translation.
      </footer>
    </div>
  )
}
