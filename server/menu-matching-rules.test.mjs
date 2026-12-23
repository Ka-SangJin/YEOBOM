import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeMenuName,
  canonicalName,
  exactCandidates,
  rankMenuCandidates,
  possibleHangulTypo,
  dishConflict,
} from './menu-matching-rules.mjs'

test('spacing and unicode normalization', () => {
  assert.equal(normalizeMenuName('야채 김밥'), '야채김밥')
  assert.equal(normalizeMenuName('Ｔｔｅｏｋｂｏｋｋｉ'), 'tteokbokki')
})
test('known aliases', () => {
  assert.equal(canonicalName('모듬해물전'), canonicalName('해물 모둠전'))
  assert.equal(canonicalName('짜장면'), canonicalName('자장면'))
  assert.equal(canonicalName('Tteokbokki'), '떡볶이')
})
test('alias is selected before embedding ranking, but only as candidate', () => {
  const result = rankMenuCandidates('Tteokbokki', ['제육뚝배기', '떡볶이'], [0.99, 0.81])
  assert.equal(result.status, 'candidate')
  assert.equal(result.candidates[0].menuIndex, 1)
  assert.equal(result.candidates[0].reason, 'alias')
})
test('two exact candidates remain ambiguous', () => {
  const result = rankMenuCandidates('김밥', ['김밥', '김 밥'], [0.9, 0.99])
  assert.equal(result.candidates.length, 2)
  assert.equal(result.status, 'review')
})
test('fee never suggested as a dish with high simulated cosine', () => {
  const result = rankMenuCandidates('포장비', ['떡볶이', '김밥'], [0.99, 0.98])
  assert.equal(result.status, 'fee')
  assert.deepEqual(result.candidates, [])
})
test('exact matching fee can be checked against a fee on the menu', () => {
  assert.equal(exactCandidates('포장 비', ['포장비', '순대'])[0].menuIndex, 0)
})
test('unrelated same-script names rejected', () => {
  const result = rankMenuCandidates('우주 광물', ['광어', '광어+우럭'], [0.95, 0.93])
  assert.equal(result.status, 'no_match')
})
test('different explicit ingredients rejected despite high semantic evidence', () => {
  const result = rankMenuCandidates('해물부추전', ['김밥', '해물파전'], [0.87, 0.97])
  assert.equal(result.status, 'no_match')
  assert.deepEqual(result.candidates, [])
})
test('strong spelling with weak semantic evidence rejected', () => {
  assert.equal(rankMenuCandidates('참치김밥', ['야채김밥'], [0.7]).status, 'no_match')
})
test('conflicting explicit sizes rejected', () => {
  assert.equal(rankMenuCandidates('냉면 (대)', ['냉면 (소)'], [0.99]).status, 'no_match')
})
test('conflicting explicit weights rejected', () => {
  assert.equal(rankMenuCandidates('삼겹살 200g', ['삼겹살 100g'], [0.99]).status, 'no_match')
})
test('translated-script suggestion requires strong confidence margin', () => {
  assert.equal(rankMenuCandidates('未知英語', ['김밥', '순대'], [0.91, 0.9]).status, 'no_match')
  const possible = rankMenuCandidates('noodles', ['국수', '순대'], [0.96, 0.88])
  assert.equal(possible.candidates[0].reason, 'cross_script')
})

test('one Hangul syllable typo with same vowel is detected', () => {
  assert.equal(possibleHangulTypo('떡복이', '떡볶이'), true)
  assert.equal(possibleHangulTypo('참치김빱', '참치김밥'), true)
  assert.equal(possibleHangulTypo('김치전', '김치탕'), false)
  assert.equal(possibleHangulTypo('치즈김밥', '김밥'), false)
})
test('typo candidate with sufficient semantic score requires review', () => {
  const result = rankMenuCandidates('떡복이', ['떡볶이', '순대'], [0.96, 0.87])
  assert.equal(result.candidates[0].menuIndex, 0)
  assert.equal(result.candidates[0].possibleTypo, true)
  assert.equal(result.status, 'review')
})
test('typo without sufficient semantic evidence abstains', () => {
  assert.equal(rankMenuCandidates('떡복이', ['떡볶이'], [0.82]).status, 'no_match')
})
test('different protein modifiers rejected', () => {
  assert.equal(dishConflict('낙지볶음', '제육볶음'), true)
  assert.equal(dishConflict('돼지고기덮밥', '소고기덮밥'), true)
})
test('specific variant and generic base item do not imply identity', () => {
  assert.equal(rankMenuCandidates('치즈김밥', ['김밥'], [0.99]).status, 'no_match')
  assert.equal(rankMenuCandidates('아이스아메리카노', ['아메리카노'], [0.99]).status, 'no_match')
})
test('same explicit family but conflicting cafe flavors are rejected', () => {
  assert.equal(rankMenuCandidates('딸기라떼', ['바닐라라떼'], [0.99]).status, 'no_match')
  assert.equal(rankMenuCandidates('초코케이크', ['치즈케이크'], [0.99]).status, 'no_match')
})
test('different dish family rejected with shared ingredient', () => {
  assert.equal(rankMenuCandidates('새우피자', ['새우파스타'], [0.99]).status, 'no_match')
})
test('known modifier spelling is not treated as conflicting ingredient', () => {
  assert.equal(dishConflict('채소김밥', '야채김밥'), false)
  assert.equal(dishConflict('쇠고기국밥', '소고기국밥'), false)
})
test('western menu typo remains a review candidate', () => {
  const result = rankMenuCandidates('크림파스따', ['크림파스타', '토마토파스타'], [0.94, 0.87])
  assert.equal(result.candidates[0].menuIndex, 0)
  assert.equal(result.status, 'review')
})
test('exact known alternate spelling is not overruled by family analysis', () => {
  assert.equal(rankMenuCandidates('모듬해물전', ['해물 모둠전'], []).status, 'candidate')
})
