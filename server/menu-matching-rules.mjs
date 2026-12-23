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

// The edit distance is computed on Unicode Hangul jamo, not arbitrary
// substitutions between unrelated Korean dish names.
function editDistance(a, b) {
  const left = [...a],
    right = [...b]
  let row = Array.from({ length: right.length + 1 }, (_, i) => i)
  for (let i = 0; i < left.length; i++) {
    const next = [i + 1]
    for (let j = 0; j < right.length; j++) {
      next.push(Math.min(row[j + 1] + 1, next[j] + 1, row[j] + (left[i] === right[j] ? 0 : 1)))
    }
    row = next
  }
  return row[right.length]
}

// Accept only one changed syllable, with at most two jamo edits.
// A high embedding score is still required and the result is review-only.
export function possibleHangulTypo(a, b) {
  if (!/^[가-힣]{2,}$/.test(a) || !/^[가-힣]{2,}$/.test(b)) return false
  const left = [...a],
    right = [...b]
  if (left.length !== right.length) return false
  const differences = left.flatMap((char, i) => (char === right[i] ? [] : [i]))
  if (differences.length !== 1) return false
  const i = differences[0]
  const x = left[i].normalize('NFD'),
    y = right[i].normalize('NFD')
  // Keep the vowel unchanged. The common OCR/typing confusions here
  // involve initial or final consonants (e.g. 복 vs 볶).
  if (x[1] !== y[1]) return false
  const distance = editDistance(x, y)
  return distance > 0 && distance <= (left.length === 2 ? 1 : 2)
}

// These are dish families, not an exhaustive food dictionary. When two
// structured names have conflicting type/modifier evidence, abstain.
// Include families beyond traditional Korean markets.
const families = [
  '아이스크림',
  '스파게티',
  '아메리카노',
  '스테이크',
  '샌드위치',
  '샐러드',
  '볶음밥',
  '칼국수',
  '국밥',
  '김밥',
  '비빔밥',
  '덮밥',
  '떡볶이',
  '볶음',
  '찌개',
  '전골',
  '만두',
  '냉면',
  '국수',
  '라면',
  '갈비',
  '파스타',
  '피자',
  '버거',
  '치킨',
  '라떼',
  '에이드',
  '스무디',
  '케이크',
  '튀김',
  '구이',
  '조림',
  '탕',
  '국',
  '전',
  '죽',
].sort((a, b) => b.length - a.length)

function stripExplicitVariant(name) {
  return String(name)
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/(?:\((소|중|대)\)|\s+(소|중|대)|\b(small|medium|large))$/, '')
    .replace(/\s*\d+(?:\.\d+)?\s*(?:kg|g)(?=$|[\s),/])/g, '')
    .replace(/\s+/g, '')
    .replace(/모듬/g, '모둠')
}

function dishParts(name) {
  const key = stripExplicitVariant(name)
  // Do not infer a Korean dish family from mixed-script/unknown annotations.
  if (!/^[가-힣]+$/.test(key)) return null
  const family = families.find((suffix) => key.endsWith(suffix))
  if (!family) return null
  return { family, modifier: key.slice(0, -family.length) }
}

// Independent explicit ingredient markers help distinguish near-spelling
// items. Missing evidence is handled as uncertainty, not as proof of fraud.
const distinctModifiers = [
  '소고기',
  '쇠고기',
  '돼지고기',
  '닭고기',
  '삼겹살',
  '제육',
  '낙지',
  '오징어',
  '문어',
  '새우',
  '참치',
  '연어',
  '부추',
  '치즈',
  '김치',
  '야채',
  '채소',
  '고구마',
  '감자',
  '딸기',
  '바나나',
  '초코',
  '녹차',
  '말차',
  '바닐라',
  '카페',
  '카라멜',
  '불고기',
  '고기',
  '해물',
  '크림',
]
function ingredientMarkers(modifier) {
  // Longest matches first; remove them to avoid counting 고기 inside 닭고기.
  let remainder = modifier
  const found = []
  for (const value of [...distinctModifiers].sort((a, b) => b.length - a.length)) {
    if (remainder.includes(value)) {
      const normalized = value === '쇠고기' ? '소고기' : value === '채소' ? '야채' : value
      found.push(normalized)
      remainder = remainder.replaceAll(value, '')
    }
  }
  return new Set(found)
}

export function dishConflict(a, b) {
  const left = dishParts(a),
    right = dishParts(b)
  if (!left || !right) return false
  if (left.family !== right.family) return true
  const normalizeModifier = (text) => text.replace(/쇠고기/g, '소고기').replace(/채소/g, '야채')
  if (normalizeModifier(left.modifier) === normalizeModifier(right.modifier)) return false

  // Generic vs explicitly modified dish: it may be the same in practice,
  // but this cannot be established from these two names alone.
  if (!left.modifier || !right.modifier) return true

  const leftIngredients = ingredientMarkers(left.modifier)
  const rightIngredients = ingredientMarkers(right.modifier)
  if (
    leftIngredients.size &&
    rightIngredients.size &&
    (leftIngredients.size !== rightIngredients.size ||
      [...leftIngredients].some((item) => !rightIngredients.has(item)))
  )
    return true

  // Different modifiers are not interchangeable solely because the suffix
  // is the same. Allow a narrow one-syllable typo for further AI review.
  return !possibleHangulTypo(left.modifier, right.modifier)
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
      if (
        !Number.isFinite(similarity) ||
        variantConflict(query, name) ||
        dishConflict(query, name) ||
        isExplicitFee(name)
      )
        return []
      const candidateKey = canonicalName(name)
      if (!candidateKey) return []
      const { bigram, character } = lexical(key, candidateKey)
      const typo = possibleHangulTypo(key, candidateKey)
      const typoSimilarity = typo
        ? 1 -
          editDistance(key.normalize('NFD'), candidateKey.normalize('NFD')) /
            Math.max([...key.normalize('NFD')].length, [...candidateKey.normalize('NFD')].length)
        : 0
      const lexicalSimilarity = Math.max(bigram, character * 0.5, typoSimilarity)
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
          typo,
          sameScript: scriptA === scriptB || scriptA === 'mixed' || scriptB === 'mixed',
          lexicalGate: bigram >= 0.2 || character >= 0.75,
        },
      ]
    })
    .sort((a, b) => b.score - a.score)

  // Same-script names: require both semantic and textual evidence.
  let candidates = ranked.filter(
    (candidate) =>
      candidate.similarity >= 0.86 &&
      (candidate.lexicalGate || (candidate.typo && candidate.similarity >= 0.88)),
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
    .map(({ sameScript, lexicalGate, typo, ...candidate }) => ({
      ...candidate,
      possibleTypo: typo,
    }))
  return {
    candidates: output,
    margin,
    status: best
      ? !best.typo &&
        best.similarity >= 0.93 &&
        best.lexicalSimilarity >= 0.45 &&
        (margin === null || margin >= 0.04)
        ? 'candidate'
        : 'review'
      : 'no_match',
  }
}
