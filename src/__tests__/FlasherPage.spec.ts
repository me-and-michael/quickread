import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

import Flasher from '../Flasher.vue'
import FlasherPage from '../FlasherPage.vue'
import PdfViewer from '../components/PdfViewer.vue'
import { getPdf } from '../pdfStorage'

vi.mock('../pdfStorage', () => ({
  getPdf: vi.fn<() => Promise<{ file: File; text: string; savedAt: number } | null>>(),
  savePdf: vi.fn<(file: File, text?: string) => Promise<void>>(),
}))

vi.mock('../pdfText', () => ({
  extractPdfText: vi.fn<(file: File) => Promise<string>>(),
}))

vi.mock('../contentStorage', () => ({
  loadText: vi.fn<() => string>(() => 'text from the textarea'),
}))

const mockedGetPdf = vi.mocked(getPdf)

describe('FlasherPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows the PDF that was saved from the homepage', async () => {
    const file = new File(['%PDF-1.7'], 'uploaded.pdf', { type: 'application/pdf' })
    mockedGetPdf.mockResolvedValue({ file, text: 'pdf words', savedAt: 1 })

    const wrapper = mount(FlasherPage, {
      global: {
        stubs: {
          'fa-icon': true,
          Flasher: true,
          PdfViewer: true,
        },
      },
    })
    await flushPromises()

    expect(wrapper.findComponent(PdfViewer).props('file')).toBe(file)
    expect(wrapper.findComponent(Flasher).props('text')).toBe('pdf words')
  })

  it('falls back to the textarea text when no PDF was saved', async () => {
    mockedGetPdf.mockResolvedValue(null)

    const wrapper = mount(FlasherPage, {
      global: {
        stubs: {
          'fa-icon': true,
          Flasher: true,
          PdfViewer: true,
        },
      },
    })
    await flushPromises()

    expect(wrapper.findComponent(PdfViewer).exists()).toBe(false)
    expect(wrapper.text()).toContain('text from the textarea')
    expect(wrapper.findComponent(Flasher).props('text')).toBe('text from the textarea')
  })
})
