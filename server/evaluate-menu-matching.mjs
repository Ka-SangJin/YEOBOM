// Small, manually labeled smoke benchmark, NOT a representative accuracy claim.
// Use an independent set of real receipts for final hackathon metrics.
import { getEmbeddings, cosineSimilarity } from './embedding.mjs'
import { rankMenuCandidates } from './menu-matching-rules.mjs'
import { rankMenuCandidates as rankV1 } from './menu-matching-rules-v1.mjs'

const developmentMenu = [
  '떡볶이',
  '순대',
  '김밥',
  '야채김밥',
  '참치김밥',
  '해물 모둠전',
  '김치전',
  '자장면',
  '짬뽕',
  '비빔밥',
  '냉면 (소)',
  '삼겹살 200g',
  '어묵',
  '튀김',
  '칼국수',
  '된장찌개',
  '해물파전',
  '제육볶음',
  '갈비탕',
  '삼계탕',
]
const developmentExamples = [
  ['Tteokbokki', '떡볶이'],
  ['모듬해물전', '해물 모둠전'],
  ['야채 김밥', '야채김밥'],
  ['참치 김밥', '참치김밥'],
  ['짜장면', '자장면'],
  ['Gimbap', '김밥'],
  ['bibimbap', '비빔밥'],
  ['해물모듬전', '해물 모둠전'],
  ['칼 국수', '칼국수'],
  ['김치 전', '김치전'],
  ['냉면(소)', '냉면 (소)'],
  ['삼겹살200g', '삼겹살 200g'],
  ['된장 찌개', '된장찌개'],
  ['삼계탕', '삼계탕'],
  ['떡복이', '떡볶이'],
  ['참치김빱', '참치김밥'],
  ['포장비', null],
  ['배달비', null],
  ['봉투값', null],
  ['서비스료', null],
  ['우주 광물', null],
  ['칫솔', null],
  ['냉면(대)', null],
  ['삼겹살100g', null],
  ['낙지볶음', null],
  ['해물부추전', null],
  ['치즈김밥', null],
  ['바닐라 아이스크림', null],
]

// Additional manually authored examples cover broader cafe and restaurant
// menus, not only Korean-market dishes. This is still synthetic data.
const additionalMenu = [
  '아메리카노',
  '바닐라라떼',
  '카페라떼',
  '초코케이크',
  '크림파스타',
  '토마토파스타',
  '치즈피자',
  '새우피자',
  '불고기버거',
  '양념치킨',
  '새우볶음밥',
  '소고기국밥',
  '닭고기덮밥',
  '야채김밥',
  '연어샐러드',
  '갈릭스테이크 200g',
  '고기만두',
  '소금빵',
]
const additionalExamples = [
  ['카페 라떼', '카페라떼'],
  ['새우 피자', '새우피자'],
  ['불고기 버거', '불고기버거'],
  ['갈릭스테이크200g', '갈릭스테이크 200g'],
  ['크림파스따', '크림파스타'],
  ['새우볶음빱', '새우볶음밥'],
  ['고기만두', '고기만두'],
  ['소금팡', '소금빵'],
  ['연어 샐러드', '연어샐러드'],
  ['쇠고기국밥', '소고기국밥'],
  ['채소김밥', '야채김밥'],
  ['바닐라 라떼', '바닐라라떼'],
  ['딸기라떼', null],
  ['치즈케이크', null],
  ['오징어볶음밥', null],
  ['후라이드치킨', null],
  ['치킨버거', null],
  ['아이스아메리카노', null],
  ['참치김밥', null],
  ['돼지고기덮밥', null],
  ['새우파스타', null],
  ['갈릭스테이크 100g', null],
  ['봉투비', null],
  ['세탁비', null],
]

async function evaluate(label, menu, examples) {
  console.log('\n' + label)
  const vectors = await getEmbeddings([...menu, ...examples.map(([query]) => query)])
  const records = examples.map(([query, expected], index) => {
    const scores = menu.map((_, i) => cosineSimilarity(vectors[menu.length + index], vectors[i]))
    const baseline = menu
      .map((name, i) => ({ name, score: scores[i] }))
      .sort((a, b) => b.score - a.score)
    const v1 = rankV1(query, menu, scores)
    const v2 = rankMenuCandidates(query, menu, scores)
    const expectedIndex = expected === null ? -1 : menu.indexOf(expected)
    return {
      query,
      expected,
      baseline: baseline.slice(0, 3).map(({ name }) => name),
      v1: v1.candidates.map(({ name }) => name),
      v2: v2.candidates.map(({ name }) => name),
      status: v2.status,
      expectedCosine: expectedIndex < 0 ? '-' : scores[expectedIndex].toFixed(3),
    }
  })
  console.table(
    records.map((r) => ({
      query: r.query,
      expected: r.expected ?? '(no match)',
      E5: r.baseline[0] ?? '-',
      V1: r.v1[0] ?? '-',
      V2: r.v2[0] ?? '-',
      status: r.status,
      expectedCosine: r.expectedCosine,
    })),
  )

  function summarize(field) {
    const positives = records.filter((r) => r.expected !== null)
    const negatives = records.filter((r) => r.expected === null)
    const offered = records.filter((r) => r[field].length > 0)
    const correctTop1 = positives.filter((r) => r[field][0] === r.expected).length
    const correctTop3 = positives.filter((r) => r[field].includes(r.expected)).length
    const abstained = negatives.filter((r) => r[field].length === 0).length
    return {
      positiveTop1: `${correctTop1}/${positives.length}`,
      positiveTop3: `${correctTop3}/${positives.length}`,
      noMatchAbstention: `${abstained}/${negatives.length}`,
      correctDecision: `${correctTop1 + abstained}/${records.length}`,
      wrongTop1AmongSuggestions: `${offered.filter((r) => r[field][0] !== r.expected).length}/${offered.length}`,
    }
  }
  console.table([
    { method: 'E5 only', ...summarize('baseline') },
    { method: 'Hybrid V1', ...summarize('v1') },
    { method: 'Hybrid V2', ...summarize('v2') },
  ])
}
console.log('Loading multilingual E5 model...')
await evaluate('Development cases (28)', developmentMenu, developmentExamples)
await evaluate('Additional restaurant/cafe cases (24)', additionalMenu, additionalExamples)
console.log(
  'These are suggestion metrics from manually authored examples; not actual price-warning accuracy.',
)
console.log('Use an independent set of real menu and receipt pairs for final hackathon metrics.')
