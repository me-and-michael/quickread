<!-- eslint-disable vue/multi-word-component-names -->
<script setup lang="ts">
import WordComponent from './components/WordComponent.vue'
import ControlsComponent from './components/ControlsComponent.vue'
import { computed, ref, onMounted, watch } from 'vue'

const DEFAULT_INTERVAL = 100
const props = withDefaults(
  defineProps<{
    text?: string
  }>(),
  { text: '' },
)

function PUNCTUATION_DELAY_MULTIPLIER(char: string | undefined) {
  switch (char) {
    case "." : return 2;
    case "," : return 1.5;
    case ":" : return 1.25;
    case "?" : return 1.75;
    case '"' : return 1.15;
    case "'" : return 1.15;
    case "!" : return 1.75;
    case ";" : return 1.5;
    default: return 1;
  }
}

const words = computed<string[]>(() =>
  props.text
    .split(/[ \n]/)
    .map((word) => word.trim())
    .filter((word) => word.length > 0),
)
const wordCount = computed(() => words.value.length)

function getWordAtIndex(index: number): string {
  return words.value[index] ?? ''
}

const longestWordLen = ref(1)
const shortestWordLen = ref(1)
function updateWordLengths() {
  let longest = 0
  let shortest = Number.POSITIVE_INFINITY

  for (const word of words.value) {
    if (longest < word.length) longest = word.length
    if (shortest > word.length) shortest = word.length
  }

  longestWordLen.value = longest || 1
  shortestWordLen.value = shortest === Number.POSITIVE_INFINITY ? 1 : shortest
}

const wordIndex = ref(0)
const playing = ref(false)
const currentWord = computed<string>(() => getWordAtIndex(wordIndex.value))

watch(words, () => {
  wordIndex.value = 0
  playing.value = false
  updateWordLengths()
})
onMounted(updateWordLengths)

const wpm = ref(DEFAULT_INTERVAL)
const interval = computed(() : number => {
  if (wordCount.value === 0) return DEFAULT_INTERVAL

  if (wpm.value > 0) {
    const lastChar = currentWord.value[currentWord.value.length - 1]
    const punctDelayMult : number = PUNCTUATION_DELAY_MULTIPLIER(lastChar);
    const wordLengthMult = longestWordLen.value !== shortestWordLen.value ? (((currentWord.value.length - shortestWordLen.value)/(longestWordLen.value - shortestWordLen.value))) : 1
    const rampUpMult = 2 - Math.min(1, (4*wordIndex.value)/wordCount.value);
    return rampUpMult*punctDelayMult*Math.max(1, wordLengthMult**2) * ((60 * 1000) / wpm.value);
  }
  // eslint-disable-next-line vue/no-side-effects-in-computed-properties
  playing.value = false // this part only ever runs should wpm.value be set to 0, which should not be allowed anyways
  console.warn("WPM SET TO 0 OR NEGATIVE NUMBER");
  return DEFAULT_INTERVAL;
})

function startLoop() {
  function nextWord() {
    if (!playing.value || (wordIndex.value >= wordCount.value - 1)) {
      playing.value = false;
      return;
    }
    wordIndex.value++
    setTimeout(nextWord, interval.value)
  }
  setTimeout(nextWord, interval.value)
}

function changeWPM(newWPM: number) {
  wpm.value = newWPM;
}

function changeIndex(newIndex: number) {
  if (newIndex < 0 || newIndex >= wordCount.value) return
  wordIndex.value = newIndex
}

function startstop() {
  if (wordCount.value === 0) return

  if (!playing.value && wordIndex.value >= wordCount.value - 1) {
    wordIndex.value = 0
  }

  playing.value = !playing.value
  if (playing.value) startLoop()
}

function backwards() {
  if (wordIndex.value <= 0) return
  playing.value = false
  wordIndex.value--
}
function forwards() {
  if (wordIndex.value >= wordCount.value - 1) return
  playing.value = false
  wordIndex.value++
}
</script>

<template>
  <div class="word-box">
  </div>
  <WordComponent
    v-model:word="currentWord"
  />
  <ControlsComponent
    :playing="playing"
    :wpm="wpm"
    :max-word-index="wordCount - 1"
    :current-index="wordIndex"
    @backwards="backwards"
    @startstop="startstop"
    @forwards="forwards"
    @change-wpm="changeWPM"
    @change-index="changeIndex"
  />
</template>

<style>
body{
  background-color: rgba(26, 26, 26, 1);
}
</style>
