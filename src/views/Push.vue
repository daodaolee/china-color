<template>
  <div
    class="push"
    :class="{ 'same-base': sameBase, dragging: dragging }"
    :style="rootVars"
    @keydown.esc.prevent="clearSameBase"
  >
    <header class="push-top">
      <router-link class="push-back" to="/">返回色譜</router-link>
      <p class="push-title">同簽異命 · 推襯</p>
    </header>

    <main class="push-desk" aria-label="綢樣案頭">
      <section
        class="push-panel"
        :style="{ backgroundColor: leftSurround }"
        aria-label="左側襯底"
      >
        <button
          type="button"
          class="push-silk"
          :aria-pressed="selectedSide === 'left' ? 'true' : 'false'"
          aria-label="左側月白綢樣"
          @click="selectSide('left')"
        ></button>
        <p class="push-end-label">
          <span class="push-end-name">{{ leftEndName }}</span>
          <span class="push-end-note">{{ leftEndNote }}</span>
        </p>
      </section>

      <section
        class="push-panel"
        :style="{ backgroundColor: rightSurround }"
        aria-label="右側襯底"
      >
        <button
          type="button"
          class="push-silk"
          :aria-pressed="selectedSide === 'right' ? 'true' : 'false'"
          aria-label="右側月白綢樣"
          @click="selectSide('right')"
        ></button>
        <p class="push-end-label">
          <span class="push-end-name">{{ rightEndName }}</span>
          <span class="push-end-note">{{ rightEndNote }}</span>
        </p>
      </section>
    </main>

    <aside v-if="selectedSide" class="push-chip" aria-live="polite">
      <div class="push-chip-swatch" :style="{ backgroundColor: SILK }"></div>
      <div class="push-chip-text">
        <p class="push-chip-name">月白 · {{ selectedSide === 'left' ? '左側' : '右側' }}</p>
        <p class="push-chip-hex">{{ SILK }}</p>
        <p v-if="yuebaiFlavor" class="push-chip-flavor">{{ yuebaiFlavor }}</p>
      </div>
      <button type="button" class="push-chip-close" aria-label="關閉色簽" @click="selectedSide = null">
        關閉
      </button>
    </aside>

    <footer class="push-controls">
      <label class="push-slider-wrap" for="push-slider">
        <span class="push-slider-hint">推襯</span>
        <input
          id="push-slider"
          class="push-slider"
          type="range"
          min="0"
          max="1000"
          step="1"
          :value="Math.round(progress * 1000)"
          aria-valuemin="0"
          aria-valuemax="1000"
          :aria-valuenow="Math.round(progress * 1000)"
          aria-label="橫推襯底，兩側近色與深色互換"
          @pointerdown="dragging = true"
          @pointerup="dragging = false"
          @pointercancel="dragging = false"
          @change="dragging = false"
          @input="onSliderInput"
        />
      </label>

      <button
        type="button"
        class="push-same"
        :aria-pressed="sameBase ? 'true' : 'false'"
        aria-label="同底看，按住臨時對照，點按切換"
        @pointerdown.prevent="onSameDown"
        @pointerup="onSameUp"
        @pointercancel="onSameUp"
        @pointerleave="onSameLeave"
        @blur="onSameBlur"
        @keydown.space.prevent="onSameKeyDown"
        @keydown.enter.prevent="onSameKeyDown"
        @keyup.space.prevent="onSameKeyUp"
        @keyup.enter.prevent="onSameKeyUp"
      >
        同底看
      </button>

      <p class="push-honesty">
        近端「魚白」屏顯替補自星郎 {{ NEAR }}；深端「石青」屏顯替補自花青 {{ DEEP }}；綢樣「月白」{{ SILK }}
        為站內樣。同底為中性灰 {{ NEUTRAL }}，非檔案色簽。
      </p>
    </footer>
  </div>
</template>

<script>
import { flattenPalette } from '@/utils/quiz'

/** 站内可复现 · 绸样锁色 */
const SILK = '#D4E5EF'
/** 档案名「鱼白」· 屏显替补自星郎 */
const NEAR = '#BCD4E7'
/** 档案名「石青」· 屏显替补自花青 */
const DEEP = '#1A2847'
/** 同底中性灰 · 非三枚档案签 */
const NEUTRAL = '#8F8F8F'

const HOLD_TOGGLE_MS = 280

function hexToRgb(hex) {
  const h = hex.replace('#', '')
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16)
  }
}

function srgbToLinear(c) {
  const x = c / 255
  return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)
}

function linearToSrgb(c) {
  const x = Math.max(0, Math.min(1, c))
  const v = x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055
  return Math.round(Math.max(0, Math.min(255, v * 255)))
}

function rgbToOklab({ r, g, b }) {
  const lr = srgbToLinear(r)
  const lg = srgbToLinear(g)
  const lb = srgbToLinear(b)
  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb
  const l_ = Math.cbrt(l)
  const m_ = Math.cbrt(m)
  const s_ = Math.cbrt(s)
  return {
    L: 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
    a: 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
    b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_
  }
}

function oklabToRgb({ L, a, b }) {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b
  const s_ = L - 0.0894841775 * a - 1.291485548 * b
  const l = l_ * l_ * l_
  const m = m_ * m_ * m_
  const s = s_ * s_ * s_
  const lr = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
  const lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
  const lb = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
  return {
    r: linearToSrgb(lr),
    g: linearToSrgb(lg),
    b: linearToSrgb(lb)
  }
}

function mixOklab(hexA, hexB, t) {
  const A = rgbToOklab(hexToRgb(hexA))
  const B = rgbToOklab(hexToRgb(hexB))
  const lab = {
    L: A.L + (B.L - A.L) * t,
    a: A.a + (B.a - A.a) * t,
    b: A.b + (B.b - A.b) * t
  }
  const { r, g, b } = oklabToRgb(lab)
  const toHex = (n) => n.toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

export default {
  name: 'Push',
  data() {
    return {
      SILK,
      NEAR,
      DEEP,
      NEUTRAL,
      progress: 0,
      dragging: false,
      sameHold: false,
      sameToggle: false,
      sameDownAt: 0,
      selectedSide: null,
      yuebai: null,
      reducedMotion: false
    }
  },
  computed: {
    sameBase() {
      return this.sameHold || this.sameToggle
    },
    leftSurround() {
      if (this.sameBase) {
        return NEUTRAL
      }
      return mixOklab(NEAR, DEEP, this.progress)
    },
    rightSurround() {
      if (this.sameBase) {
        return NEUTRAL
      }
      return mixOklab(DEEP, NEAR, this.progress)
    },
    leftEndName() {
      if (this.sameBase) {
        return '同底'
      }
      return this.progress < 0.5 ? '魚白' : '石青'
    },
    rightEndName() {
      if (this.sameBase) {
        return '同底'
      }
      return this.progress < 0.5 ? '石青' : '魚白'
    },
    leftEndNote() {
      if (this.sameBase) {
        return '中性灰'
      }
      return this.progress < 0.5 ? '屏顯替補自星郎' : '屏顯替補自花青'
    },
    rightEndNote() {
      if (this.sameBase) {
        return '中性灰'
      }
      return this.progress < 0.5 ? '屏顯替補自花青' : '屏顯替補自星郎'
    },
    yuebaiFlavor() {
      if (!this.yuebai) {
        return ''
      }
      const parts = []
      if (this.yuebai.sentence) {
        parts.push(this.yuebai.sentence)
      }
      const from = [this.yuebai.author, this.yuebai.sentenceFrom].filter(Boolean).join(' · ')
      if (from) {
        parts.push(from)
      }
      return parts.join(' ')
    },
    rootVars() {
      return {
        '--silk': SILK,
        '--near': NEAR,
        '--deep': DEEP,
        '--neutral': NEUTRAL,
        '--surround-ease': this.dragging || this.reducedMotion ? '0ms' : '120ms'
      }
    }
  },
  mounted() {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    this.reducedMotion = mq.matches
    this._mq = mq
    this._onMq = (e) => {
      this.reducedMotion = e.matches
    }
    if (mq.addEventListener) {
      mq.addEventListener('change', this._onMq)
    } else if (mq.addListener) {
      mq.addListener(this._onMq)
    }

    const palette = flattenPalette()
    this.yuebai = palette.find((c) => c.name === '月白') || null

    window.addEventListener('keydown', this.onGlobalKey)
    this.$el && this.$el.focus && this.$el.setAttribute('tabindex', '-1')
  },
  beforeDestroy() {
    window.removeEventListener('keydown', this.onGlobalKey)
    if (this._mq) {
      if (this._mq.removeEventListener) {
        this._mq.removeEventListener('change', this._onMq)
      } else if (this._mq.removeListener) {
        this._mq.removeListener(this._onMq)
      }
    }
  },
  methods: {
    onSliderInput(e) {
      this.progress = Number(e.target.value) / 1000
      this.dragging = true
    },
    selectSide(side) {
      this.selectedSide = this.selectedSide === side ? null : side
    },
    clearSameBase() {
      this.sameHold = false
      this.sameToggle = false
    },
    onSameDown(e) {
      this.sameDownAt = Date.now()
      this.sameHold = true
      if (e.currentTarget && e.currentTarget.setPointerCapture && e.pointerId !== null && e.pointerId !== undefined) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch (_) {
          /* ignore */
        }
      }
    },
    onSameUp() {
      if (!this.sameHold && !this.sameDownAt) {
        return
      }
      const held = Date.now() - this.sameDownAt
      this.sameHold = false
      if (held > 0 && held < HOLD_TOGGLE_MS) {
        this.sameToggle = !this.sameToggle
      }
      this.sameDownAt = 0
    },
    onSameLeave(e) {
      if (e.buttons === 0) {
        this.sameHold = false
      }
    },
    onSameBlur() {
      this.sameHold = false
    },
    onSameKeyDown() {
      if (!this.sameDownAt) {
        this.sameDownAt = Date.now()
        this.sameHold = true
      }
    },
    onSameKeyUp() {
      this.onSameUp()
    },
    onGlobalKey(e) {
      if (e.key === 'Escape') {
        this.clearSameBase()
        this.selectedSide = null
      }
    }
  }
}
</script>

<style lang="less" scoped>
.push {
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #1c1c1c;
  color: #f2efe8;
  font-family: 'FangZhengFangSong-GBK-1', serif;
  overflow: hidden;
}

.push-top {
  flex: 0 0 auto;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.75rem 1rem 0.5rem;
}

.push-back {
  color: inherit;
  text-decoration: none;
  opacity: 0.85;
  letter-spacing: 0.15em;
  font-size: 0.875rem;
  border-bottom: 1px solid transparent;

  &:hover,
  &:focus-visible {
    opacity: 1;
    border-bottom-color: currentColor;
  }
}

.push-title {
  margin: 0;
  letter-spacing: 0.35em;
  font-size: 0.95rem;
  opacity: 0.95;
}

.push-desk {
  flex: 1 1 auto;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0;
  min-height: 0;
  padding: 0.25rem 0.5rem 0.5rem;
}

.push-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 0;
  padding: 8% 6%;
  transition: background-color var(--surround-ease) linear;
}

.push-silk {
  appearance: none;
  border: 0;
  padding: 0;
  margin: 0;
  width: ~"min(78%, 18rem)";
  aspect-ratio: 3 / 4;
  max-height: 72%;
  background: var(--silk);
  cursor: pointer;
  box-shadow: none;
  outline: none;

  &:focus-visible {
    outline: 2px solid rgba(255, 255, 255, 0.55);
    outline-offset: 4px;
  }

  &[aria-pressed='true'] {
    outline: 2px solid rgba(255, 255, 255, 0.7);
    outline-offset: 4px;
  }
}

.push-end-label {
  position: absolute;
  left: 0.75rem;
  right: 0.75rem;
  bottom: 0.65rem;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  pointer-events: none;
  text-align: center;
}

.push-end-name {
  letter-spacing: 0.28em;
  font-size: 0.9rem;
}

.push-end-note {
  font-size: 0.7rem;
  letter-spacing: 0.08em;
  opacity: 0.78;
  line-height: 1.35;
}

.push-chip {
  flex: 0 0 auto;
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  margin: 0 0.75rem;
  padding: 0.65rem 0.75rem;
  background: #2a2a2a;
  color: #f2efe8;
}

.push-chip-swatch {
  width: 2.25rem;
  height: 2.25rem;
  flex: 0 0 auto;
  background: var(--silk);
}

.push-chip-text {
  flex: 1 1 auto;
  min-width: 0;
}

.push-chip-name,
.push-chip-hex,
.push-chip-flavor {
  margin: 0;
}

.push-chip-name {
  letter-spacing: 0.2em;
  font-size: 0.9rem;
}

.push-chip-hex {
  margin-top: 0.15rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.75rem;
  opacity: 0.85;
}

.push-chip-flavor {
  margin-top: 0.35rem;
  font-size: 0.75rem;
  line-height: 1.45;
  opacity: 0.88;
}

.push-chip-close {
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.35);
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 0.7rem;
  letter-spacing: 0.12em;
  padding: 0.2rem 0.45rem;
  cursor: pointer;
}

.push-controls {
  flex: 0 0 auto;
  display: grid;
  grid-template-columns: 1fr auto;
  grid-template-areas:
    'slider same'
    'note note';
  gap: 0.65rem 0.85rem;
  align-items: center;
  padding: 0.65rem 1rem 1rem;
  background: #161616;
}

.push-slider-wrap {
  grid-area: slider;
  display: flex;
  align-items: center;
  gap: 0.65rem;
  min-width: 0;
}

.push-slider-hint {
  flex: 0 0 auto;
  letter-spacing: 0.25em;
  font-size: 0.8rem;
  opacity: 0.85;
}

.push-slider {
  flex: 1 1 auto;
  width: 100%;
  height: 2rem;
  margin: 0;
  cursor: pointer;
  accent-color: #c9c2b4;
}

.push-same {
  grid-area: same;
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.45);
  background: transparent;
  color: inherit;
  font: inherit;
  letter-spacing: 0.22em;
  font-size: 0.85rem;
  padding: 0.55rem 0.9rem;
  cursor: pointer;
  user-select: none;
  touch-action: none;

  &[aria-pressed='true'] {
    background: rgba(255, 255, 255, 0.12);
  }

  &:focus-visible {
    outline: 2px solid rgba(255, 255, 255, 0.55);
    outline-offset: 2px;
  }
}

.push-honesty {
  grid-area: note;
  margin: 0;
  font-size: 0.68rem;
  line-height: 1.5;
  letter-spacing: 0.04em;
  opacity: 0.72;
}

@media (max-width: 640px) {
  .push-desk {
    padding: 0.15rem 0.25rem 0.35rem;
  }

  .push-panel {
    padding: 6% 4%;
  }

  .push-silk {
    width: ~"min(88%, 14rem)";
    max-height: 78%;
  }

  .push-end-name {
    font-size: 0.8rem;
  }

  .push-end-note {
    font-size: 0.62rem;
  }

  .push-controls {
    grid-template-columns: 1fr;
    grid-template-areas:
      'slider'
      'same'
      'note';
  }

  .push-same {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .push-panel {
    transition: none;
  }
}
</style>
