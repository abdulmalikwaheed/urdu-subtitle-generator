const TIME_RE =
  /(\d{1,2}:)?(\d{1,2}):(\d{1,3})[.,](\d{1,3})\s*-->\s*(\d{1,2}:)?(\d{1,2}):(\d{1,3})[.,](\d{1,3})/

function two(n) {
  return String(n).padStart(2, '0')
}

function padMs(n) {
  return String(n).padStart(3, '0')
}

function toTimestamp(segments) {
  // segments: [leadingHour?, min, sec, ms]
  const hasHour = segments.length === 4 && segments[0] !== undefined
  const h = hasHour ? Number(segments[0].replace(':', '')) : 0
  const m = Number(segments[hasHour ? 1 : 0])
  const s = Number(segments[hasHour ? 2 : 1])
  const ms = Number(segments[hasHour ? 3 : 2])
  return `${two(h)}:${two(m)}:${two(s)},${padMs(ms)}`
}

export function parseSrt(text) {
  // Strip UTF-8 Byte Order Mark (BOM) if present
  if (text.startsWith('\ufeff')) {
    text = text.slice(1)
  }

  const blocks = text
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)

  const cues = []
  let autoIndex = 1

  for (const block of blocks) {
    const lines = block.split('\n')
    let timeLineIdx = lines.findIndex((l) => l.includes('-->'))

    if (timeLineIdx === -1) continue

    const match = lines[timeLineIdx].match(TIME_RE)
    if (!match) continue

    // index: either the line above the timing, or sequential
    let index = autoIndex
    if (timeLineIdx > 0) {
      const maybeIndex = Number(lines[timeLineIdx - 1].trim())
      if (Number.isInteger(maybeIndex)) {
        index = maybeIndex
        timeLineIdx -= 1
      }
    }
    autoIndex = index + 1

    const [, ...startParts] = match
    const start = toTimestamp(startParts.slice(0, 4))
    const end = toTimestamp(startParts.slice(4, 8))

    const textLines = lines.filter((l, i) => i > timeLineIdx && l.trim() !== '')
    if (textLines.length === 0) continue

    cues.push({
      index,
      start,
      end,
      arabic: textLines.join('\n'),
      urdu: '',
    })
  }

  return cues
}

export function formatSrt(cues) {
  return cues
    .map((c, i) => `${i + 1}\n${c.start} --> ${c.end}\n${c.urdu || c.arabic}`)
    .join('\n\n')
}
