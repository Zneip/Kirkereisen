import { readFile } from 'node:fs/promises'
import { buildSailingPreview } from './web-build.mjs'

const license = (await readFile('node_modules/three/LICENSE', 'utf8')).replace(
  'three.js authors',
  'three.js authors\nqrcode-generator · Copyright (c) 2009 Kazuhiko Arase',
)
await buildSailingPreview(license)
