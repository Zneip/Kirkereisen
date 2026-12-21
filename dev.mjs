import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const server = createServer(async (req, res) => {
  if (!['/', '/Spill.html'].includes(req.url)) {
    res.writeHead(404).end()
    return
  }
  try {
    const data = await readFile('dist/Spill.html')
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(data)
  } catch {
    res.writeHead(503).end('Kjør npm run build først.')
  }
})
server.listen(5173, '127.0.0.1', () =>
  console.log('Åpne http://127.0.0.1:5173/ og last siden på nytt etter endringer.'),
)
