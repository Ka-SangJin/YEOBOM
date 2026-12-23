import { getEmbeddings, cosineSimilarity } from './embedding.mjs'
import { exactCandidates, isExplicitFee, rankMenuCandidates } from './menu-matching-rules.mjs'

export async function suggestMatches(menuNames, receiptNames) {
  const needsEmbedding = receiptNames
    .map((name, index) => ({ name, index }))
    .filter(({ name }) => !exactCandidates(name, menuNames).length && !isExplicitFee(name))

  const embeddingRows = new Map()
  if (needsEmbedding.length && menuNames.length) {
    const vectors = await getEmbeddings([...menuNames, ...needsEmbedding.map(({ name }) => name)])
    needsEmbedding.forEach(({ index }, offset) => {
      const query = vectors[menuNames.length + offset]
      embeddingRows.set(
        index,
        menuNames.map((_, i) => cosineSimilarity(query, vectors[i])),
      )
    })
  }

  return receiptNames.map((receiptName, receiptIndex) => ({
    receiptIndex,
    receiptName,
    ...rankMenuCandidates(receiptName, menuNames, embeddingRows.get(receiptIndex) ?? []),
  }))
}
