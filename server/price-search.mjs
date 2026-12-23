import express from 'express'
import { readFile } from 'node:fs/promises'
import {
  getEmbeddings,
  cosineSimilarity,
} from './embedding.mjs'

const router = express.Router()

router.use(express.json({ limit: '64kb' }))

let indexPromise = null

function normalizeName(name) {
  return name
    .normalize('NFKC')
    .replace(/\s+/g, '')
    .toLowerCase()
}
const aliases = {
  tteokbokki: ['떡볶이'],
  'tteok-bokki': ['떡볶이'],
  topokki: ['떡볶이'],
  gimbap: ['김밥'],
  kimbap: ['김밥'],
  jajangmyeon: ['자장면', '짜장면'],
  jjajangmyeon: ['짜장면', '자장면'],
  '짜장면': ['자장면'],
  '자장면': ['짜장면'],
  '오뎅': ['어묵'],
}

const genericGrams = new Set([
  '모둠', '일반', '특선', '기본',
  '추천', '세트', '수제', '특제',
])

const dishTypes = [
  '떡볶이', '김밥', '순대', '튀김',
  '어묵', '물회', '칼국수', '냉면',
  '비빔밥', '볶음밥', '자장면',
  '짬뽕', '찌개', '국밥', '국수',
  '전', '회',
].sort((a, b) => b.length - a.length)

function lexicalKey(name) {
  return normalizeName(name)
    .replace(/모듬/g, '모둠')
    .replace(/짜장/g, '자장')
}

function getGrams(name) {
  const text = lexicalKey(name)
  const grams = new Set()

  for (let i = 0; i < text.length - 1; i++) {
    const gram = text.slice(i, i + 2)

    if (!genericGrams.has(gram)) {
      grams.add(gram)
    }
  }

  return grams
}

function lexicalSimilarity(a, b) {
  const left = getGrams(a)
  const right = getGrams(b)

  let common = 0

  for (const gram of left) {
    if (right.has(gram)) common++
  }

  const total = left.size + right.size

  return total === 0 ? 0 : 2 * common / total
}

function getDishType(name) {
  const key = lexicalKey(name)
    .replace(/\([^)]*\)$/, '')

  return dishTypes.find(
    (type) => key.endsWith(type)
  ) ?? null
}

function loadIndex() {
  if (!indexPromise) {
    indexPromise = (async () => {
      const catalog = JSON.parse(
        await readFile(
          new URL('./.price-index/catalog.json', import.meta.url),
          'utf8'
        )
      )

      const bytes = await readFile(
        new URL('./.price-index/vectors.f32', import.meta.url)
      )

      if (
        catalog.model !== 'Xenova/multilingual-e5-small' ||
        catalog.dimension !== 384 ||
        catalog.items.length !== catalog.count ||
        bytes.length !== catalog.count * catalog.dimension * 4
      ) {
        throw new Error('Invalid price index.')
      }

      const buffer = bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength
      )

      return {
        ...catalog,
        vectors: new Float32Array(buffer),
      }
    })().catch((error) => {
      indexPromise = null
      throw error
    })
  }

  return indexPromise
}

async function searchPrices(region, itemNames) {
  const index = await loadIndex()

  const available = index.items
    .map((item, vectorIndex) => ({
      ...item,
      vectorIndex,
    }))
    .filter((item) => item.regions.includes(region))

  const results = []
  const unmatched = []

  for (let itemIndex = 0; itemIndex < itemNames.length; itemIndex++) {
    const name = itemNames[itemIndex]
    const key = normalizeName(name)

    const exact = available.find(
      (item) => item.key === key
    )

    if (exact) {
      results[itemIndex] = {
        itemIndex,
        name,
        status: 'exact',
        candidates: [{
          name: exact.name,
          key: exact.key,
          similarity: null,
        }],
      }
      continue
    }

    const aliasTargets = aliases[key] ?? []

    const aliasMatches = available.filter(
      (item) => aliasTargets.includes(item.key)
    )

    if (aliasMatches.length > 0) {
      results[itemIndex] = {
        itemIndex,
        name,
        status: 'alias',
        candidates: aliasMatches.map((item) => ({
          name: item.name,
          key: item.key,
          similarity: null,
        })),
      }
      continue
    }

    const dishType = getDishType(name)

    const pool = available
      .map((item) => ({
        ...item,
        lexical: lexicalSimilarity(name, item.name),
      }))
      .filter((item) => {
        if (item.lexical < 0.20) return false

        if (
          dishType &&
          getDishType(item.name) !== dishType
        ) {
          return false
        }

        return true
      })

    if (pool.length === 0) {
      results[itemIndex] = {
        itemIndex,
        name,
        status: 'no_match',
        candidates: [],
      }
      continue
    }

    unmatched.push({
      name,
      itemIndex,
      pool,
    })
  }

  const batchSize = 24

  for (let i = 0; i < unmatched.length; i += batchSize) {
    const batch = unmatched.slice(i, i + batchSize)

    const queries = await getEmbeddings(
      batch.map((item) => item.name)
    )

    batch.forEach((query, queryIndex) => {
      const ranked = query.pool
        .map((item) => {
          const start = item.vectorIndex * index.dimension

          const vector = index.vectors.subarray(
            start,
            start + index.dimension
          )

          const similarity = cosineSimilarity(
            queries[queryIndex],
            vector
          )

          const score =
            similarity * 0.7 +
            item.lexical * 0.3

          return {
            name: item.name,
            key: item.key,
            similarity,
            lexicalSimilarity: item.lexical,
            score,
          }
        })
        .filter((item) => item.similarity >= 0.80)
        .sort((a, b) => b.score - a.score)

      results[query.itemIndex] = {
        itemIndex: query.itemIndex,
        name: query.name,
        status: ranked.length > 0
          ? 'review'
          : 'no_match',
        candidates: ranked.slice(0, 3),
      }
    })
  }

  return results
}

router.post('/', async (req, res) => {
  try {
    const { region, itemNames } = req.body ?? {}

    if (
      typeof region !== 'string' ||
      !region.trim() ||
      region.length > 50 ||
      !Array.isArray(itemNames) ||
      itemNames.length === 0 ||
      itemNames.length > 60 ||
      itemNames.some(
        (name) =>
          typeof name !== 'string' ||
          !name.trim() ||
          name.length > 200
      )
    ) {
      return res.status(400).json({
        error: 'Invalid request.',
      })
    }

    const results = await searchPrices(
      region.trim(),
      itemNames
    )

    res.json({
      region: region.trim(),
      results,
    })
  } catch (error) {
    console.error('Price search error:', error.message)

    res.status(500).json({
      error: 'Failed to search prices.',
    })
  }
})

export default router