<script setup lang="ts">
import { onMounted, ref } from 'vue'

import Flasher from './Flasher.vue'
import PdfViewer from './components/PdfViewer.vue'
import { loadText } from './contentStorage'
import { getPdf, savePdf } from './pdfStorage'
import { extractPdfText } from './pdfText'

const text = ref('')
const pdfFile = ref<File | null>(null)
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    const savedPdf = await getPdf()

    if (savedPdf) {
      pdfFile.value = savedPdf.file
      text.value = savedPdf.text

      if (!savedPdf.text.trim()) {
        // Also handles PDFs saved by older versions that only stored the file.
        try {
          text.value = await extractPdfText(savedPdf.file)
          await savePdf(savedPdf.file, text.value)
        } catch (extractionError) {
          console.warn('Could not extract text from the saved PDF.', extractionError)
        }
      }
    } else {
      text.value = loadText()
    }
  } catch (storageError) {
    console.error('Could not load the saved content.', storageError)
    error.value = 'The saved content could not be loaded.'
    text.value = loadText()
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="layout">
    <div class="flasher">
      <p v-if="loading" class="status">Loading…</p>
      <Flasher v-else :text="text" />
    </div>
    <div class="full-text">
      <p v-if="error" class="status error" role="alert">{{ error }}</p>
      <PdfViewer v-else-if="pdfFile" :file="pdfFile" />
      <p v-else-if="loading" class="status">Loading…</p>
      <p v-else class="text-content">{{ text || 'Nothing to display yet.' }}</p>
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
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100vh;
  border-left: 1px solid rgba(54, 54, 54, 1);
  background-color: rgba(35, 35, 35, 1);
}
.text-content {
  box-sizing: border-box;
  margin: 0;
  padding: 20px;
  font-size: 1em;
  line-height: 1.5em;
  overflow-y: auto;
  height: 100%;
  font-family: 'Hammersmith One', sans-serif;
  color: rgba(239, 239, 239, 1);
  white-space: pre-wrap;
}
.status {
  box-sizing: border-box;
  margin: 0;
  padding: 20px;
  color: rgba(239, 239, 239, 1);
  font-family: 'Hammersmith One', sans-serif;
}
.status.error {
  color: rgba(222, 57, 39, 1);
}
</style>
