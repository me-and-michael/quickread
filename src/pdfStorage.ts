const DATABASE_NAME = 'quickread'
const DATABASE_VERSION = 1
const STORE_NAME = 'files'
const PDF_KEY = 'current-pdf'

interface StoredPdfRecord {
  file: File
  text: string
  savedAt: number
}

export interface StoredPdf {
  file: File
  text: string
  savedAt: number
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION)

    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open PDF storage.'))
    request.onblocked = () => reject(new Error('PDF storage is blocked by another tab.'))
  })
}

function isBlobLike(value: unknown): value is Blob {
  if (typeof value !== 'object' || value === null) return false

  const candidate = value as Partial<Blob>
  return (
    typeof candidate.size === 'number' &&
    typeof candidate.type === 'string' &&
    typeof candidate.arrayBuffer === 'function'
  )
}

function asFile(value: unknown): File | null {
  if (!isBlobLike(value)) return null

  const name = (value as Partial<File>).name
  if (typeof name === 'string') {
    // This can be a File from another realm (for example, restored by IndexedDB),
    // so use its File shape instead of relying on instanceof.
    return value as File
  }

  return new File([value], 'document.pdf', { type: value.type || 'application/pdf' })
}

function asStoredPdf(value: unknown): StoredPdf | null {
  const file = asFile(value)
  if (file) {
    // Migrate files saved by the previous version of the app.
    return { file, text: '', savedAt: 0 }
  }

  if (typeof value !== 'object' || value === null) return null

  const record = value as Partial<StoredPdfRecord>
  const storedFile = asFile(record.file)
  if (!storedFile) return null

  return {
    file: storedFile,
    text: typeof record.text === 'string' ? record.text : '',
    savedAt: typeof record.savedAt === 'number' ? record.savedAt : 0,
  }
}

function runTransaction<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDatabase().then(
    (database) =>
      new Promise<T>((resolve, reject) => {
        let result: T

        try {
          const transaction = database.transaction(STORE_NAME, mode)
          const request = operation(transaction.objectStore(STORE_NAME))

          request.onsuccess = () => {
            result = request.result
          }
          request.onerror = () => {
            reject(request.error ?? new Error('PDF storage request failed.'))
          }
          transaction.oncomplete = () => {
            database.close()
            resolve(result)
          }
          transaction.onerror = () => {
            database.close()
            reject(transaction.error ?? new Error('PDF storage transaction failed.'))
          }
          transaction.onabort = () => {
            database.close()
            reject(transaction.error ?? new Error('PDF storage transaction was aborted.'))
          }
        } catch (error) {
          database.close()
          reject(error)
        }
      }),
  )
}

export async function savePdf(file: File, text = ''): Promise<void> {
  const record: StoredPdfRecord = { file, text, savedAt: Date.now() }
  await runTransaction('readwrite', (store) => store.put(record, PDF_KEY))
}

export async function getPdf(): Promise<StoredPdf | null> {
  const value = await runTransaction<unknown>('readonly', (store) => store.get(PDF_KEY))
  return asStoredPdf(value)
}

export async function clearPdf(): Promise<void> {
  await runTransaction('readwrite', (store) => store.delete(PDF_KEY))
}
