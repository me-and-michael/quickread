<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'

import { loadPdfDocument } from '../pdfText'

const props = defineProps<{
  file: File | null
}>()

const pagesElement = ref<HTMLDivElement | null>(null)
const loading = ref(false)
const error = ref('')
let renderGeneration = 0
let cancelCurrentPage: (() => void) | null = null

function clearPages() {
  cancelCurrentPage?.()
  cancelCurrentPage = null
  pagesElement.value?.replaceChildren()
}

async function renderPdf(file: File | null) {
  const generation = ++renderGeneration
  clearPages()
  error.value = ''

  if (!file) {
    loading.value = false
    return
  }

  loading.value = true

  try {
    const pdf = await loadPdfDocument(file)
    await nextTick()

    try {
      const container = pagesElement.value
      if (!container) return

      const pageWidth = Math.max(container.clientWidth - 24, 240)
      const outputScale = window.devicePixelRatio || 1

      for (let pageNumber = 1; pageNumber <= pdf.document.numPages; pageNumber++) {
        if (generation !== renderGeneration) return

        const page = await pdf.document.getPage(pageNumber)
        try {
          const baseViewport = page.getViewport({ scale: 1 })
          const viewport = page.getViewport({ scale: pageWidth / baseViewport.width })
          const canvas = document.createElement('canvas')
          const context = canvas.getContext('2d')

          if (!context) throw new Error('Could not create a canvas for the PDF page.')

          canvas.width = Math.floor(viewport.width * outputScale)
          canvas.height = Math.floor(viewport.height * outputScale)
          canvas.style.width = `${Math.floor(viewport.width)}px`
          canvas.style.height = `${Math.floor(viewport.height)}px`
          canvas.className = 'pdf-page'

          const renderTask = page.render({
            canvasContext: context,
            viewport,
            transform: outputScale === 1 ? undefined : [outputScale, 0, 0, outputScale, 0, 0],
          })
          cancelCurrentPage = () => renderTask.cancel()
          await renderTask.promise
          cancelCurrentPage = null

          if (generation !== renderGeneration) return
          container.appendChild(canvas)
        } finally {
          page.cleanup()
        }
      }
    } finally {
      await pdf.destroy()
    }
  } catch (renderError) {
    if (generation !== renderGeneration) return
    console.error('Could not display the PDF.', renderError)
    error.value = 'The PDF could not be displayed.'
  } finally {
    if (generation === renderGeneration) loading.value = false
  }
}

watch(
  () => props.file,
  (file) => {
    void renderPdf(file)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  renderGeneration++
  clearPages()
})
</script>

<template>
  <div class="pdf-viewer">
    <p v-if="loading" class="pdf-status">Loading PDF…</p>
    <p v-else-if="error" class="pdf-status pdf-error" role="alert">{{ error }}</p>
    <p v-else-if="!file" class="pdf-status">No PDF is loaded.</p>
    <div ref="pagesElement" class="pdf-pages"></div>
  </div>
</template>

<style scoped>
.pdf-viewer {
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  background-color: rgba(35, 35, 35, 1);
}

.pdf-pages {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  box-sizing: border-box;
  min-height: 100%;
  padding: 12px;
}

.pdf-pages :deep(.pdf-page) {
  display: block;
  max-width: 100%;
  height: auto !important;
  background-color: white;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.45);
}

.pdf-status {
  box-sizing: border-box;
  margin: 0;
  padding: 20px;
  color: rgba(239, 239, 239, 1);
  font-family: 'Hammersmith One', sans-serif;
}

.pdf-error {
  color: rgba(222, 57, 39, 1);
}
</style>
