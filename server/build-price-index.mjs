import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { parse } from 'csv-parse/sync'
import { getEmbeddings } from './embedding.mjs'

const inputPath = process.argv[2]

if (!inputPath) {
  console.error('CSV file path is required.')
  process.exit(1)
}

const BATCH_SIZE = 24

const outputDir = fileURLToPath(
  new URL('./.price-index/', import.meta.url)
)

function normalizeName(name) {
  return name
    .normalize('NFKC')
    .replace(/\s+/g, '')
    .toLowerCase()
}

async function main() {
  console.log('Loading price data...')

  const csv = await readFile(inputPath, 'utf8')

  const rows = parse(csv, {
    columns: true,
    bom: true,
    skip_empty_lines: true,
  })

  const menuMap = new Map()

  for (const row of rows) {
    const name = row.item_name?.trim()
    const region = row.region?.trim()

    if (!name || !region) continue

    const key = normalizeName(name)

    if (!menuMap.has(key)) {
      menuMap.set(key, {
        name,
        key,
        regions: new Set(),
      })
    }

    menuMap.get(key).regions.add(region)
  }

  const catalog = Array.from(menuMap.values())
    .map((item) => ({
      name: item.name,
      key: item.key,
      regions: Array.from(item.regions),
    }))

  console.log(`Original rows: ${rows.length}`)
  console.log(`Unique menu names: ${catalog.length}`)

  if (catalog.length === 0) {
    throw new Error('No menu names found.')
  }

  let dimension = 0
  let vectors

  console.log('Generating embeddings...')

  for (let i = 0; i < catalog.length; i += BATCH_SIZE) {
    const batch = catalog.slice(i, i + BATCH_SIZE)

    const embeddings = await getEmbeddings(
      batch.map((item) => item.name)
    )

    if (!vectors) {
      dimension = embeddings[0].length

      vectors = new Float32Array(
        catalog.length * dimension
      )
    }

    if (
      embeddings.length !== batch.length ||
      embeddings.some((vector) =>
        vector.length !== dimension
      )
    ) {
      throw new Error('Unexpected embedding dimensions.')
    }

    for (let j = 0; j < embeddings.length; j++) {
      vectors.set(
        embeddings[j],
        (i + j) * dimension
      )
    }

    const completed = Math.min(
      i + BATCH_SIZE,
      catalog.length
    )

    const progress =
      completed / catalog.length * 100

    console.log(
      `${completed}/${catalog.length} (${progress.toFixed(1)}%)`
    )
  }

  await mkdir(outputDir, { recursive: true })

  await writeFile(
    new URL('./.price-index/vectors.f32', import.meta.url),
    Buffer.from(vectors.buffer)
  )

  await writeFile(
    new URL('./.price-index/catalog.json', import.meta.url),
    JSON.stringify({
      model: 'Xenova/multilingual-e5-small',
      dimension,
      count: catalog.length,
      items: catalog,
    })
  )

  console.log('\nPrice index completed!')
  console.log(`Indexed menus: ${catalog.length}`)
  console.log(`Vector dimension: ${dimension}`)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})