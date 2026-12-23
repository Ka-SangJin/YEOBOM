// Conservative hybrid matching rules. No result here automatically confirms
// an item; even a strong alias is a candidate requiring user review.
export function normalizeMenuName(name) {
  return String(name ?? '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/모듬/g, '모둠')
}

const equivalences = new Map([
  ['짜장면', '자장면'],
  ['tteokbokki', '떡볶이'],
  ['tteok-bokki', '떡볶이'],
  ['gimbap', '김밥'],
  ['kimbap', '김밥'],
  ['bibimbap', '비빔밥'],
  ['모둠해물전', '해물모둠전'],
])

export function canonicalName(name) {
  const normalized = normalizeMenuName(name)
  return equivalences.get(normalized) ?? normalized
}

const fees = new Set([
  '포장비',
  '포장요금',
  '포장용기비',
  '봉투값',
  '봉투비',
  '배달비',
  '배송비',
  '서비스료',
  '서비스요금',
  '부가세',
  '부가가치세',
  'vat',
  'tax',
  'servicetax',
  'servicecharge',
  'packagingfee',
  'bagfee',
  'deliveryfee',
])
export function isExplicitFee(name) {
  return fees.has(normalizeMenuName(name))
}

function grams(text, n) {
  const chars = [...text]
  const result = new Set()
  for (let i = 0; i + n <= chars.length; i++) result.add(chars.slice(i, i + n).join(''))
  return result
}

function dice(a, b) {
  if (!a.size || !b.size) return 0
  let overlap = 0
  for (const value of a) if (b.has(value)) overlap++
  return (2 * overlap) / (a.size + b.size)
}

function lexical(query, candidate) {
  return {
    bigram: dice(grams(query, 2), grams(candidate, 2)),
    character: dice(grams(query, 1), grams(candidate, 1)),
  }
}

function script(text) {
  const hangul = /[가-힣]/.test(text)
  const latin = /[a-z]/i.test(text)
  const cjk = /[\u3040-\u30ff\u3400-\u9fff]/.test(text)
  if (Number(hangul) + Number(latin) + Number(cjk) !== 1) return 'mixed'
  return hangul ? 'ko' : latin ? 'latin' : 'cjk'
}

function explicitSize(name) {
  // Do not interpret the 마지막 글자 대 in 순대 as a size.
  const match = String(name)
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .match(/(?:\((소|중|대)\)|\s+(소|중|대)|\b(small|medium|large))$/)
  const size = match?.[1] ?? match?.[2] ?? match?.[3]
  return { 소: 'small', 중: 'medium', 대: 'large' }[size] ?? size ?? null
}

function explicitWeight(name) {
  const match = String(name)
    .normalize('NFKC')
    .toLowerCase()
    .match(/(\d+(?:\.\d+)?)\s*(kg|g)(?=$|[\s),/])/)
  return match ? Number(match[1]) * (match[2] === 'kg' ? 1000 : 1) : null
}

function variantConflict(a, b) {
  const sa = explicitSize(a)
  const sb = explicitSize(b)
  if (sa && sb && sa !== sb) return true
  const wa = explicitWeight(a)
  const wb = explicitWeight(b)
  return wa !== null && wb !== null && wa !== wb
}

export function exactCandidates(query, menuNames) {
  const key = canonicalName(query)
  if (!key) return []
  return menuNames
    .flatMap((name, menuIndex) =>
      canonicalName(name) === key && !variantConflict(query, name)
        ? [
            {
              menuIndex,
              name,
              similarity: null,
              lexicalSimilarity: 1,
              score: 1,
              reason: normalizeMenuName(query) === normalizeMenuName(name) ? 'normalized' : 'alias',
            },
          ]
        : [],
    )
    .slice(0, 3)
}

export function rankMenuCandidates(query, menuNames, similarities = []) {
  const exact = exactCandidates(query, menuNames)
  if (exact.length) {
    return {
      candidates: exact,
      margin: exact.length > 1 ? 0 : null,
      status: exact.length > 1 ? 'review' : 'candidate',
    }
  }

  // A fee must never be turned into a suggested dish solely by embeddings.
  if (isExplicitFee(query)) return { candidates: [], margin: null, status: 'fee' }

  const key = canonicalName(query)
  if (!key) return { candidates: [], margin: null, status: 'no_match' }

  const ranked = menuNames
    .flatMap((name, menuIndex) => {
      const similarity = similarities[menuIndex]
      if (!Number.isFinite(similarity) || variantConflict(query, name) || isExplicitFee(name))
        return []
      const candidateKey = canonicalName(name)
      if (!candidateKey) return []
      const { bigram, character } = lexical(key, candidateKey)
      const lexicalSimilarity = Math.max(bigram, character * 0.5)
      const score = 0.65 * similarity + 0.35 * lexicalSimilarity
      const scriptA = script(key),
        scriptB = script(candidateKey)
      return [
        {
          menuIndex,
          name,
          similarity,
          lexicalSimilarity,
          score,
          reason: 'hybrid',
          sameScript: scriptA === scriptB || scriptA === 'mixed' || scriptB === 'mixed',
          lexicalGate: bigram >= 0.2 || character >= 0.75,
        },
      ]
    })
    .sort((a, b) => b.score - a.score)

  // Same-script names: require both semantic and textual evidence.
  let candidates = ranked.filter(
    (candidate) => candidate.similarity >= 0.86 && candidate.lexicalGate,
  )

  // With different scripts, spelling overlap is not expected. Only keep
  // a uniquely strong semantic candidate; otherwise ask for manual review.
  if (!candidates.length) {
    const semantic = [...ranked].sort((a, b) => b.similarity - a.similarity)
    const best = semantic[0],
      second = semantic[1]
    if (
      best &&
      !best.sameScript &&
      best.similarity >= 0.94 &&
      (!second || best.similarity - second.similarity >= 0.05)
    ) {
      candidates = [{ ...best, reason: 'cross_script' }]
    }
  }

  const best = candidates[0],
    second = candidates[1]
  const margin = best && second ? best.score - second.score : null
  const output = candidates
    .slice(0, 3)
    .map(({ sameScript, lexicalGate, ...candidate }) => candidate)
  return {
    candidates: output,
    margin,
    status: best
      ? best.similarity >= 0.93 &&
        best.lexicalSimilarity >= 0.45 &&
        (margin === null || margin >= 0.04)
        ? 'candidate'
        : 'review'
      : 'no_match',
  }
}
