import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

import Home from '../Home.vue'
import { clearText, saveText } from '../contentStorage'
import { clearPdf, savePdf } from '../pdfStorage'
import { extractPdfText } from '../pdfText'

const { pushMock } = vi.hoisted(() => ({
  pushMock: vi.fn<(path: string) => Promise<void>>(),
}))

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('vue-router')>()
  return { ...actual, useRouter: () => ({ push: pushMock }) }
})

vi.mock('../pdfStorage', () => ({
  clearPdf: vi.fn<() => Promise<void>>(),
  savePdf: vi.fn<(file: File, text?: string) => Promise<void>>(),
}))

vi.mock('../contentStorage', () => ({
  clearText: vi.fn<() => void>(),
  saveText: vi.fn<(text: string) => void>(),
}))

vi.mock('../pdfText', () => ({
  extractPdfText: vi.fn<(file: File) => Promise<string>>(),
}))

const mockedClearPdf = vi.mocked(clearPdf)
const mockedSavePdf = vi.mocked(savePdf)
const mockedClearText = vi.mocked(clearText)
const mockedSaveText = vi.mocked(saveText)
const mockedExtractPdfText = vi.mocked(extractPdfText)

function mountHome() {
  return mount(Home, {
    global: {
      stubs: {
        'fa-icon': true,
      },
    },
  })
}

describe('Home', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedExtractPdfText.mockResolvedValue('text from the selected PDF')
  })

  it('saves the PDF and its text before opening the Flasher page', async () => {
    const wrapper = mountHome()
    const file = new File(['%PDF-1.7'], 'uploaded.pdf', { type: 'application/pdf' })
    const input = wrapper.find('input[type="file"]')
    Object.defineProperty(input.element, 'files', {
      configurable: true,
      value: [file],
    })

    await input.trigger('change')
    await flushPromises()

    expect(mockedExtractPdfText).toHaveBeenCalledWith(file)
    expect(mockedSavePdf).toHaveBeenCalledWith(file, 'text from the selected PDF')
    expect(mockedClearText).toHaveBeenCalled()
    expect(mockedSavePdf.mock.invocationCallOrder[0]).toBeLessThan(
      pushMock.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
    )
    expect(pushMock).toHaveBeenCalledWith('/flasher')
  })

  it('clears the previous PDF before starting a text-only session', async () => {
    const wrapper = mountHome()

    await wrapper.find('textarea').setValue('pasted text')
    await wrapper.find('.flasher-button').trigger('click')
    await flushPromises()

    expect(mockedClearPdf).toHaveBeenCalled()
    expect(mockedSaveText).toHaveBeenCalledWith('pasted text')
    expect(mockedClearPdf.mock.invocationCallOrder[0]).toBeLessThan(
      pushMock.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
    )
    expect(pushMock).toHaveBeenCalledWith('/flasher')
  })

  it('does not navigate when the PDF cannot be saved', async () => {
    mockedSavePdf.mockRejectedValueOnce(new Error('Quota exceeded'))
    const wrapper = mountHome()
    const file = new File(['%PDF-1.7'], 'uploaded.pdf', { type: 'application/pdf' })
    const input = wrapper.find('input[type="file"]')
    Object.defineProperty(input.element, 'files', {
      configurable: true,
      value: [file],
    })

    await input.trigger('change')
    await flushPromises()

    expect(wrapper.get('[role="alert"]').text()).toContain('could not be saved')
    expect(pushMock).not.toHaveBeenCalled()
  })
})
