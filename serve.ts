import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, resolve, sep } from 'node:path'

const root = join(import.meta.dirname, 'game')
const mime = new Map([['.html', 'text/html'], ['.js', 'text/javascript'], ['.css', 'text/css']])
const port = Number(process.env.PORT || 8080)
export const server = createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store')
  if (!['GET', 'HEAD'].includes(request.method || '')) {
    response.writeHead(405).end()
    return
  }
  try {
    const url = new URL(request.url || '/', 'http://localhost')
    const file = resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname))
    if (!file.startsWith(root + sep)) throw Error()
    const body = await readFile(file)
    response.writeHead(200, { 'Content-Type': mime.get(extname(file)) || 'application/octet-stream' })
    response.end(body)
  } catch {
    response.writeHead(404).end()
  }
}).listen(port, '127.0.0.1', () => console.log('Playing at http://127.0.0.1:' + port))
