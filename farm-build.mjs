import { buildFarmPreview } from './web-build.mjs'
import { readFile } from 'node:fs/promises'

const license = (await readFile('node_modules/three/LICENSE', 'utf8')).replace(
  'three.js authors',
  'three.js authors\nqrcode-generator · Copyright (c) 2009 Kazuhiko Arase',
)
const farms = process.argv.includes('--gard')
const vinne = process.argv.includes('--vinne')
const plough = vinne || process.argv.includes('--plog')
const template = farms
  ? 'src/gard-preview.html'
  : plough
    ? 'src/plough-preview.html'
    : 'src/farm-preview.html'
await buildFarmPreview(await readFile(template, 'utf8'), license, plough, vinne, farms)
