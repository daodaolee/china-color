// 由 r/g/b 推导 color.json 中的 hex 与 fontColor。
// node scripts/colors.js        同步并写回
// node scripts/colors.js --check 只检查，不一致时退出码为 1
const fs = require('fs')
const path = require('path')

const FILE = path.resolve(__dirname, '../src/global/color.json')
const WHITE = '#FFFFFF'
const DARK = '#343333'

const toHex = ({ r, g, b }) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase()

const luminance = hex => {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// 已有的 fontColor 保留；白字对比度低于 2:1 且未标注时才补深色字
const MIN_WHITE_CONTRAST = 2

const derive = color => {
  const hex = toHex(color)
  const next = { ...color, hex }
  if (!next.fontColor && contrast(hex, WHITE) < MIN_WHITE_CONTRAST) {
    next.fontColor = DARK
  }
  return next
}

const source = fs.readFileSync(FILE, 'utf8')
const data = JSON.parse(source).map(group => group.map(derive))
const output = JSON.stringify(data, null, 2)

if (process.argv.includes('--check')) {
  if (output !== source) {
    console.error('color.json 与 r/g/b 推导结果不一致，请运行 npm run colors:sync')
    process.exit(1)
  }
  console.log('color.json 已与 r/g/b 一致')
} else {
  fs.writeFileSync(FILE, output)
  console.log('color.json 已按 r/g/b 同步')
}
