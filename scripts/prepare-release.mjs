import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'

const dist = new URL('../dist/', import.meta.url)
const filesUnder = async (dir = '') => (await Promise.all(
  (await readdir(new URL(dir, dist), { withFileTypes: true })).map(entry =>
    entry.isDirectory() ? filesUnder(dir + entry.name + '/') : [dir + entry.name]),
)).flat()
const files = (await filesUnder()).sort()
const hash = createHash('sha256')
for (const file of files) {
  hash.update(file + '\0')
  hash.update(await readFile(new URL(file, dist)))
}
const id = hash.digest('hex').slice(0, 20)
const indexPath = new URL('index.html', dist)
const html = await readFile(indexPath, 'utf8')
if (!html.includes('</head>')) throw new Error('Cannot mark EM Life release')
await writeFile(indexPath, html.replace('</head>', '<meta name="em-life-release" content="' + id + '">\n  </head>'))
const worker = new URL('sw.js', dist)
await writeFile(worker, 'self.EM_LIFE_RELEASE = ' + JSON.stringify({ id, files: files.filter(f => f !== 'sw.js') }) + ';\n' + await readFile(worker, 'utf8'))
await writeFile(new URL('version.json', dist), JSON.stringify({ id }) + '\n')
console.log('EM Life release', id)
