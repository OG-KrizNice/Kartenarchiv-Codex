import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { extname, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../dist/', import.meta.url))
const port = 4173
const host = '127.0.0.1'
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json', '.json': 'application/json',
}

const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
const html = await readFile(resolve(root, 'index.html'), 'utf8').catch(() => {
  console.error('Die App wurde noch nicht gebaut. Führe zuerst Installieren.ps1 aus.')
  process.exit(1)
})
if (!html.includes(`content="${version}"` + ' name="archive-version"') &&
    !html.includes(`name="archive-version" content="${version}"`)) {
  console.error(`Der lokale Build passt nicht zu Version ${version}. Führe Installieren.ps1 aus.`)
  process.exit(1)
}

createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }

  try {
    const pathname = decodeURIComponent(new URL(request.url, `http://${host}`).pathname)
    const file = resolve(root, pathname === '/' ? 'index.html' : `.${pathname}`)
    const pathFromRoot = relative(root, file)
    if (!pathFromRoot || pathFromRoot === '..' || pathFromRoot.startsWith(`..${sep}`) ||
        pathFromRoot.includes(':') || !Object.hasOwn(types, extname(file))) {
      response.writeHead(404).end()
      return
    }
    const info = await stat(file)
    if (!info.isFile()) {
      response.writeHead(404).end()
      return
    }
    response.writeHead(200, {
      'Content-Type': types[extname(file)],
      'Content-Length': info.size,
      'Cache-Control': pathFromRoot.startsWith(`assets${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    })
    if (request.method === 'HEAD') response.end()
    else createReadStream(file).on('error', () => response.destroy()).pipe(response)
  } catch {
    response.writeHead(404).end()
  }
}).on('error', error => {
  console.error(`Lokaler Server konnte nicht gestartet werden: ${error.message}`)
  process.exitCode = 1
}).listen(port, host, () => console.log(`Mein Kartenarchiv ${version}: http://${host}:${port}/`))
