import pdfWorkerUrl from '../pdfjs-6.3.289-dist/build/pdf.worker.mjs?url'

export interface PdfTextItem {
  str?: string
  hasEOL?: boolean
}

export interface PdfTextContent {
  items: PdfTextItem[]
}

export interface PdfViewport {
  width: number
  height: number
}

export interface PdfRenderTask {
  promise: Promise<void>
  cancel(): void
}

export interface PdfPage {
  getViewport(parameters: { scale: number }): PdfViewport
  getTextContent(): Promise<PdfTextContent>
  render(parameters: {
    canvasContext: CanvasRenderingContext2D
    viewport: PdfViewport
    transform?: number[]
  }): PdfRenderTask
  cleanup(): void
}

export interface PdfDocument {
  numPages: number
  getPage(pageNumber: number): Promise<PdfPage>
}

interface PdfLoadingTask {
  promise: Promise<PdfDocument>
  destroy(): Promise<void>
}

interface PdfJsModule {
  GlobalWorkerOptions: { workerSrc: string }
  getDocument(source: { data: ArrayBuffer }): PdfLoadingTask
}

export interface LoadedPdf {
  document: PdfDocument
  destroy(): Promise<void>
}

let pdfJsPromise: Promise<PdfJsModule> | null = null

function loadPdfJs(): Promise<PdfJsModule> {
  if (!pdfJsPromise) {
    pdfJsPromise = import('../pdfjs-6.3.289-dist/build/pdf.mjs').then((module) => {
      const pdfJs = module as unknown as PdfJsModule
      pdfJs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl
      return pdfJs
    })
  }

  return pdfJsPromise
}

export async function loadPdfDocument(file: File): Promise<LoadedPdf> {
  const pdfJs = await loadPdfJs()
  const loadingTask = pdfJs.getDocument({ data: await file.arrayBuffer() })

  try {
    const document = await loadingTask.promise
    return {
      document,
      destroy: () => loadingTask.destroy(),
    }
  } catch (error) {
    await loadingTask.destroy()
    throw error
  }
}

function pageText(content: PdfTextContent): string {
  let text = ''

  for (const item of content.items) {
    if (typeof item.str !== 'string') continue
    text += item.str
    if (item.hasEOL) text += '\n'
    else if (item.str.length > 0 && !item.str.endsWith(' ')) text += ' '
  }

  return text
}

export async function extractPdfText(file: File): Promise<string> {
  const pdf = await loadPdfDocument(file)

  try {
    const pages: string[] = []

    for (let pageNumber = 1; pageNumber <= pdf.document.numPages; pageNumber++) {
      const page = await pdf.document.getPage(pageNumber)
      try {
        pages.push(pageText(await page.getTextContent()))
      } finally {
        page.cleanup()
      }
    }

    return pages
      .join('\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/ *\n */g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  } finally {
    await pdf.destroy()
  }
}
