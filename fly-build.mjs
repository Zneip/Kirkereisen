import { buildWeb } from './web-build.mjs'
import { readFile } from 'node:fs/promises'

// Independent mobile playtest. No production scores, accounts or travel codes.
const version = '0.60.0-fly.2'
const html = await readFile('src/flight/preview.html', 'utf8')
const license = (await readFile('node_modules/three/LICENSE', 'utf8')).replace(
  'three.js authors',
  'three.js authors\nqrcode-generator · Copyright (c) 2009 Kazuhiko Arase',
)
await buildWeb(html.replace('FLY_VERSION', version), license, version)
