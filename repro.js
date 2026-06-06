import { createRequire } from 'node:module'
import http from 'node:http'
import { once } from 'node:events'

import * as undici7 from 'undici7'
import * as undici8 from 'undici8'

const require = createRequire(import.meta.url)
const undici7Version = require('undici7/package.json').version
const undici8Version = require('undici8/package.json').version

const mode = process.argv[2] ?? 'ok'

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/plain' })
  res.end('hello from local server')
})

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const { port } = server.address()
const url = `http://127.0.0.1:${port}/`

try {
  console.log({ mode, undici7: undici7Version, undici8: undici8Version, url })

  if (mode === 'ok') {
    // A fetch implementation and dispatcher from the same undici major are compatible.
    undici8.setGlobalDispatcher(new undici8.Agent())
    const response = await undici8.fetch(url)
    console.log('status', response.status)
    console.log('body', await response.text())
  } else if (mode === 'ko') {
    // This mirrors the broken app shape: undici@8 installs the process-global
    // dispatcher, then undici@7's fetch uses it. The request handler objects are
    // not ABI-compatible across these majors.
    undici8.setGlobalDispatcher(new undici8.Agent())
    const response = await undici7.fetch(url)
    console.log('status', response.status)
    console.log('body', await response.text())
  } else {
    throw new Error(`unknown mode: ${mode}`)
  }
} finally {
  server.close()
  await once(server, 'close')
}
