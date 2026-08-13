const API = 'https://api.mymemory.translated.net/get'

export class TranslationError extends Error {
  constructor(message) {
    super(message)
    this.name = 'TranslationError'
  }
}

export async function translateText(q, email, signal) {
  const params = new URLSearchParams({
    q,
    langpair: 'ar|ur',
  })
  if (email) params.set('de', email)

  const res = await fetch(`${API}?${params.toString()}`, { signal })
  if (!res.ok) throw new TranslationError(`HTTP ${res.status} from translation service`)

  const data = await res.json()
  const status = Number(data.responseStatus)

  if (status === 200) {
    return data.responseData?.translatedText ?? ''
  }

  const matches = data.responseDetails || `Translation failed (status ${status})`
  throw new TranslationError(matches)
}

export async function translateCues(cues, { email, signal, onProgress } = {}) {
  const results = new Array(cues.length)
  let done = 0
  const concurrency = 5

  const worker = async (i) => {
    const text = cues[i].arabic
    if (!text.trim()) {
      results[i] = ''
      return
    }
    results[i] = await translateText(text, email, signal)
  }

  let next = 0
  const run = async () => {
    while (next < cues.length) {
      if (signal?.aborted) throw new DOMException('aborted', 'AbortError')
      const i = next++
      await worker(i)
      done += 1
      onProgress?.(done)
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, cues.length) }, () => run()),
  )

  return results
}
