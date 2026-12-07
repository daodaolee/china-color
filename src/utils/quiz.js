import ColorJson from '@/global/color.json'

/**
 * Flatten nested solar-term palette into a single list of unique-named colors.
 */
export function flattenPalette(data = ColorJson) {
  const seen = new Set()
  const list = []
  data.forEach((group) => {
    group.forEach((color) => {
      if (!color || !color.name || seen.has(color.name)) {
        return
      }
      seen.add(color.name)
      list.push(color)
    })
  })
  return list
}

function shuffle(arr) {
  const copy = arr.slice()
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/**
 * Build one quiz round: target swatch + 4 name options (1 correct).
 */
export function buildRound(palette, excludeNames = []) {
  const pool = palette.filter((c) => !excludeNames.includes(c.name))
  const source = pool.length >= 4 ? pool : palette
  const shuffled = shuffle(source)
  const target = shuffled[0]
  const distractors = shuffled.
    slice(1).
    filter((c) => c.name !== target.name).
    slice(0, 3)
  const options = shuffle([target, ...distractors]).map((c) => ({
    name: c.name,
    category: c.category
  }))
  return { target, options }
}

/**
 * Flavor line from existing fields only; omit blanks, never invent.
 */
export function flavorText(color) {
  if (!color) {
    return ''
  }
  const parts = []
  if (color.sentence) {
    parts.push(color.sentence)
  }
  const fromBits = [color.author, color.sentenceFrom].filter(Boolean)
  if (fromBits.length) {
    parts.push(fromBits.join(' · '))
  }
  return parts.join('\n')
}
