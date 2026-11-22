const DATABASE_NAME = 'quickread'
const STORE_NAME = 'files'
const PDF_KEY = 'current-pdf'

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1)

    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function savePdf(file: File): Promise<void> {
  const database = await openDatabase()

  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    transaction.objectStore(STORE_NAME).put(file, PDF_KEY)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error)
  })

  database.close()
}

export async function getPdf(): Promise<File | null> {
  const database = await openDatabase()

  const file = await new Promise<File | null>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readonly')
    const request = transaction.objectStore(STORE_NAME).get(PDF_KEY)
    request.onsuccess = () => resolve((request.result as File | undefined) ?? null)
    request.onerror = () => reject(request.error)
  })

  database.close()
  return file
}