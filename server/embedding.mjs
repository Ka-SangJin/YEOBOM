
import { pipeline, env } from '@huggingface/transformers'
import { fileURLToPath } from 'node:url'

env.cacheDir = fileURLToPath(
  new URL('./.model-cache/', import.meta.url)
)

let extractorPromise = null

function getExtractor() {
  if (!extractorPromise) {
    extractorPromise = pipeline(
      'feature-extraction',
      'Xenova/multilingual-e5-small',
      {
        dtype: 'q8',
        device: 'cpu',
      }
    ).catch((error) => {
      extractorPromise = null
      throw error
    })
  }

  return extractorPromise
}

export async function getEmbeddings(texts) {
  const extractor = await getExtractor()

  const output = await extractor(
    texts.map(
      (text) => `query: ${text.normalize('NFKC').trim()}`
    ),
    {
      pooling: 'mean',
      normalize: true,
    }
  )

  return output.tolist()
}

export function cosineSimilarity(a, b) {
  let dot = 0
  let normA = 0
  let normB = 0

  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    normA += a[i] ** 2
    normB += b[i] ** 2
  }

  if (normA === 0 || normB === 0) return 0

  return dot / (Math.sqrt(normA) * Math.sqrt(normB))
}

export async function rankCandidates(query, candidates) {
  if (candidates.length === 0) return []

  const vectors = await getEmbeddings([
    query,
    ...candidates,
  ])

  return candidates
    .map((name, index) => ({
      name,
      similarity: cosineSimilarity(
        vectors[0],
        vectors[index + 1]
      ),
    }))
    .sort((a, b) => b.similarity - a.similarity)
}

export async function suggestMatches(menuNames, receiptNames) {
  const vectors = await getEmbeddings([
    ...menuNames,
    ...receiptNames,
  ])

  return receiptNames.map((receiptName, receiptIndex) => {
    const receiptVector = vectors[
      menuNames.length + receiptIndex
    ]

    const ranked = menuNames
      .map((name, menuIndex) => ({
        menuIndex,
        name,
        similarity: cosineSimilarity(
          receiptVector,
          vectors[menuIndex]
        ),
      }))
      .sort((a, b) => b.similarity - a.similarity)

    const best = ranked[0]
    const second = ranked[1]

    const margin = best && second
      ? best.similarity - second.similarity
      : null

    const strongCandidate =
      best &&
      margin !== null &&
      best.similarity >= 0.90 &&
      margin >= 0.05

    return {
      receiptIndex,
      receiptName,
      candidates: ranked.slice(0, 3),
      margin,
      status: strongCandidate
        ? 'candidate'
        : 'review',
    }
  })
}
