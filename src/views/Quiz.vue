<template>
  <div class="w100 h100 quiz" :style="containerStyle">
    <div class="quiz-wrapper"></div>

    <div class="quiz-top">
      <router-link class="quiz-back" to="/">返回色譜</router-link>
      <div class="quiz-meta">
        <span>識色 · 第 {{ roundIndex }}/{{ totalRounds }} 題</span>
        <span>得分 {{ score }}</span>
      </div>
    </div>

    <div v-if="!finished" class="quiz-main">
      <div class="quiz-swatch" :style="swatchStyle" aria-hidden="true"></div>
      <p class="quiz-prompt">此色何名？</p>

      <div class="quiz-options">
        <button
          v-for="opt in options"
          :key="opt.name"
          type="button"
          class="quiz-option"
          :class="optionClass(opt)"
          :disabled="answered"
          @click="pick(opt)"
        >
          {{ opt.name }}
        </button>
      </div>

      <div v-if="answered" class="quiz-feedback">
        <p class="quiz-feedback-result">{{ lastCorrect ? '正是此色' : '非也' }}</p>
        <p class="quiz-feedback-name">{{ target.name }} · {{ target.category }}</p>
        <p v-if="flavor" class="quiz-feedback-flavor">{{ flavor }}</p>
        <button type="button" class="quiz-next" @click="next">
          {{ roundIndex >= totalRounds ? '看成績' : '下一題' }}
        </button>
      </div>
    </div>

    <div v-else class="quiz-result">
      <p class="quiz-result-title">識色終</p>
      <p class="quiz-result-score">{{ score }} / {{ totalRounds }}</p>
      <p class="quiz-result-hint">以色識名，以名觀世。</p>
      <div class="quiz-result-actions">
        <button type="button" class="quiz-next" @click="restart">再試一回</button>
        <router-link class="quiz-back-inline" to="/">返回色譜</router-link>
      </div>
    </div>
  </div>
</template>

<script>
import { flattenPalette, buildRound, flavorText } from '@/utils/quiz'

const TOTAL = 10

export default {
  name: 'Quiz',
  data() {
    return {
      palette: [],
      totalRounds: TOTAL,
      roundIndex: 1,
      score: 0,
      target: null,
      options: [],
      answered: false,
      lastCorrect: false,
      finished: false,
      usedNames: [],
      pickedName: ''
    }
  },
  computed: {
    containerStyle() {
      if (!this.target) {
        return { backgroundColor: '#2c2c2c', color: '#f5f0e6' }
      }
      const { r, g, b, fontColor } = this.target
      return {
        backgroundColor: `rgb(${r}, ${g}, ${b})`,
        color: fontColor || '#ffffff',
        transition: 'background-color 0.45s linear, color 0.45s linear'
      }
    },
    swatchStyle() {
      if (!this.target) {
        return {}
      }
      return {
        backgroundColor: this.target.hex || `rgb(${this.target.r}, ${this.target.g}, ${this.target.b})`,
        boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.08)'
      }
    },
    flavor() {
      return flavorText(this.target)
    }
  },
  mounted() {
    this.palette = flattenPalette()
    this.loadRound()
  },
  methods: {
    loadRound() {
      const round = buildRound(this.palette, this.usedNames)
      this.target = round.target
      this.options = round.options
      this.answered = false
      this.lastCorrect = false
      this.pickedName = ''
      this.usedNames.push(round.target.name)
    },
    optionClass(opt) {
      if (!this.answered) {
        return {}
      }
      const isTarget = opt.name === this.target.name
      return {
        correct: isTarget,
        wrong: !isTarget && opt.name === this.pickedName
      }
    },
    pick(opt) {
      if (this.answered) {
        return
      }
      this.answered = true
      this.pickedName = opt.name
      this.lastCorrect = opt.name === this.target.name
      if (this.lastCorrect) {
        this.score += 1
      }
    },
    next() {
      if (this.roundIndex >= this.totalRounds) {
        this.finished = true
        return
      }
      this.roundIndex += 1
      this.loadRound()
    },
    restart() {
      this.roundIndex = 1
      this.score = 0
      this.finished = false
      this.usedNames = []
      this.pickedName = ''
      this.loadRound()
    }
  }
}
</script>

<style scoped lang="less">
@import "@/assets/css/common.less";

.quiz {
  position: relative;
  overflow: hidden;

  &-wrapper {
    position: fixed;
    inset: 0;
    background-image: url("../assets/imgs/grain.png");
    pointer-events: none;
    opacity: 0.55;
  }

  &-top {
    position: relative;
    z-index: 2;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1.25em 1.5em;
    letter-spacing: 0.12em;
  }

  &-back {
    color: inherit;
    text-decoration: none;
    opacity: 0.85;
    border-bottom: 1px solid currentColor;
    padding-bottom: 0.1em;

    &:hover {
      opacity: 1;
    }
  }

  &-meta {
    display: flex;
    gap: 1.5em;
    font-size: 0.95em;
    opacity: 0.9;
  }

  &-main,
  &-result {
    position: relative;
    z-index: 2;
    max-width: 36em;
    margin: 0 auto;
    padding: 2em 1.5em 3em;
    text-align: center;
  }

  &-swatch {
    width: 18em;
    max-width: 70vw;
    height: 14em;
    max-height: 40vh;
    margin: 0 auto 1.5em;
    border-radius: 0.35em;
    border: 1px solid rgba(0, 0, 0, 0.12);
  }

  &-prompt {
    font-size: 1.6em;
    letter-spacing: 0.35em;
    margin-bottom: 1.5em;
  }

  &-options {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.85em;
  }

  &-option {
    font-family: inherit;
    font-size: 1.15em;
    letter-spacing: 0.2em;
    padding: 0.85em 0.5em;
    cursor: pointer;
    color: inherit;
    background: rgba(255, 255, 255, 0.12);
    border: 1px solid rgba(0, 0, 0, 0.18);
    border-radius: 0.25em;
    transition: transform 0.15s ease, background 0.2s ease, opacity 0.2s ease;

    &:hover:not(:disabled) {
      transform: translateY(-1px);
      background: rgba(255, 255, 255, 0.22);
    }

    &:disabled {
      cursor: default;
    }

    &.correct {
      background: rgba(255, 255, 255, 0.35);
      border-color: currentColor;
    }

    &.wrong {
      opacity: 0.45;
      text-decoration: line-through;
    }
  }

  &-feedback {
    margin-top: 1.75em;
    letter-spacing: 0.08em;

    &-result {
      font-size: 1.35em;
      margin-bottom: 0.4em;
    }

    &-name {
      opacity: 0.9;
      margin-bottom: 0.8em;
    }

    &-flavor {
      white-space: pre-line;
      line-height: 1.7;
      opacity: 0.85;
      max-width: 28em;
      margin: 0 auto 1.25em;
      font-size: 0.95em;
    }
  }

  &-next {
    font-family: inherit;
    font-size: 1em;
    letter-spacing: 0.2em;
    padding: 0.65em 1.4em;
    color: inherit;
    background: rgba(0, 0, 0, 0.18);
    border: 1px solid currentColor;
    border-radius: 0.25em;
    cursor: pointer;
  }

  &-result {
    padding-top: 18vh;

    &-title {
      font-size: 2.4em;
      letter-spacing: 0.45em;
      margin-bottom: 0.6em;
    }

    &-score {
      font-size: 2em;
      letter-spacing: 0.2em;
      margin-bottom: 0.8em;
    }

    &-hint {
      opacity: 0.8;
      margin-bottom: 2em;
      letter-spacing: 0.2em;
    }

    &-actions {
      display: flex;
      gap: 1.5em;
      justify-content: center;
      align-items: center;
      flex-wrap: wrap;
    }
  }

  &-back-inline {
    color: inherit;
    text-decoration: none;
    border-bottom: 1px solid currentColor;
    letter-spacing: 0.15em;
    opacity: 0.9;
  }
}

@media screen and (max-width: 600px) {
  .quiz-options {
    grid-template-columns: 1fr;
  }

  .quiz-top {
    flex-direction: column;
    gap: 0.6em;
    align-items: flex-start;
  }
}
</style>
