import fs from 'node:fs/promises'
import path from 'node:path'
import pdfParse from 'pdf-parse'
import mammoth from 'mammoth'

export async function extractDocumentText(filePath: string, originalName: string): Promise<string> {
  const ext = path.extname(originalName).toLowerCase()
  if (ext === '.txt') return fs.readFile(filePath, 'utf8')
  if (ext === '.pdf') {
    const buffer = await fs.readFile(filePath)
    const parsed = await pdfParse(buffer)
    return parsed.text.trim()
  }
  if (ext === '.docx') {
    const result = await mammoth.extractRawText({ path: filePath })
    return result.value.trim()
  }
  throw new Error('Unsupported document type')
}
