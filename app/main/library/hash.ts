import { createHash } from 'crypto'
import { createReadStream } from 'fs'

export async function sha256File(filePath: string): Promise<string> {
  const hash = createHash('sha256')
  const stream = createReadStream(filePath)
  for await (const chunk of stream) hash.update(chunk)
  return hash.digest('hex')
}

/** @deprecated 使用 sha256File */
export function hashFile(path: string): Promise<string> {
  return sha256File(path)
}
