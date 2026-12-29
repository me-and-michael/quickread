import { File as NodeFile } from 'node:buffer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'

import { clearPdf, getPdf, savePdf } from '../pdfStorage'

describe('pdfStorage', () => {
  beforeEach(() => {
    // jsdom's File has no own properties, so fake-indexeddb cannot clone it.
    vi.stubGlobal('File', NodeFile)
    vi.stubGlobal('indexedDB', new IDBFactory())
  })

  it('persists the uploaded PDF file and its extracted text', async () => {
    const file = new File(['%PDF-1.7 test'], 'saved.pdf', { type: 'application/pdf' })

    await savePdf(file, 'text from the PDF')

    const savedPdf = await getPdf()

    expect(savedPdf?.file.name).toBe('saved.pdf')
    expect(savedPdf?.file.type).toBe('application/pdf')
    expect(await savedPdf?.file.text()).toBe('%PDF-1.7 test')
    expect(savedPdf?.text).toBe('text from the PDF')
  })

  it('replaces an older PDF instead of accumulating stale files', async () => {
    await savePdf(new File(['old'], 'old.pdf', { type: 'application/pdf' }), 'old text')
    await savePdf(new File(['new'], 'new.pdf', { type: 'application/pdf' }), 'new text')

    expect((await getPdf())?.file.name).toBe('new.pdf')
  })

  it('clears the PDF when a text-only session starts', async () => {
    await savePdf(new File(['pdf'], 'saved.pdf', { type: 'application/pdf' }), 'text')

    await clearPdf()

    expect(await getPdf()).toBeNull()
  })
})
