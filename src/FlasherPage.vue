<script setup lang="ts">
import Flasher from './Flasher.vue'
import { ref } from 'vue'
import { getPdf } from './pdfStorage'

const text = ref('');
const pdfFile = ref<File | null>(null)
const savedData = localStorage.getItem('text');
if (savedData) {
  text.value = JSON.parse(savedData);
}

getPdf().then((file) => {
    pdfFile.value = file
})

function isPdfNull() {
    return pdfFile.value === null;
}

</script>

<template>
    <div class="layout">
        <div class="flasher">
            <Flasher />
        </div>
        <div v-if="isPdfNull()" class="full-text">
            <p>{{ text }}</p>
        </div>
        <div v-else class="full-text">
            <pdf src="CV.pdf" />
        </div>
    </div>
</template>

<style>
html,
body,
#app {
  height: 100%;
  margin: 0;
  overflow: hidden;
}
.layout {
    display: grid;
    grid-template-columns: 65% 35%;
    height: 100vh;
    overflow: hidden;
}
.flasher {
    height: 100vh;
}
.full-text {
    height: 100vh;
    border-left: 1px solid rgba(54, 54, 54, 1);
    background-color: rgba(35, 35, 35, 1);
}
p {
    padding: 20px;
    font-size: 1em;
    line-height: 1.5em;
    overflow-y: scroll;
    height: 100%;
    font-family: 'Hammersmith One', sans-serif;
    color: rgba(239, 239, 239, 1);
}
</style>