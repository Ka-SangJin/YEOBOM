
import { rankCandidates } from './embedding.mjs'

const menuItems = [
  '해물 모둠전',
  '김치전',
  '떡볶이',
  '순대',
  '야채김밥',
]

const testItems = [
  '모듬해물전',
  'Tteokbokki',
  '야채 김밥',
  '짜장면',
]

for (const name of testItems) {
  console.log(`\n[검색 상품: ${name}]`)

  const results = await rankCandidates(name, menuItems)

  console.table(
    results.map((item) => ({
      상품명: item.name,
      유사도: item.similarity.toFixed(4),
    }))
  )
}
