/// <reference types="vite/client" />

// The vendored PDF.js build does not include TypeScript declarations.
declare module '*pdfjs-6.3.289-dist/build/pdf.mjs' {
  const pdfjs: unknown
  export default pdfjs
}
