import { supportedLanguage } from './language-preference'

// Display-only exact names. Never use this list to infer a matching food,
// serving unit, price or corresponding database key.
type Names = readonly [english: string, japanese: string, chinese: string]
const labels: Record<string, Names> = {
  냉면: ['Naengmyeon (cold noodles)', '冷麺', '冷面'],
  비빔밥: ['Bibimbap', 'ビビンバ', '拌饭'],
  김치찌개백반: ['Kimchi stew set meal', 'キムチチゲ定食', '泡菜汤套餐'],
  삼겹살: ['Pork belly', 'サムギョプサル', '五花肉'],
  자장면: ['Jajangmyeon (black bean noodles)', 'ジャージャー麺', '炸酱面'],
  짜장면: ['Jajangmyeon (black bean noodles)', 'ジャージャー麺', '炸酱面'],
  삼계탕: ['Ginseng chicken soup', 'サムゲタン', '参鸡汤'],
  칼국수: ['Kalguksu (knife-cut noodles)', 'カルグクス', '刀切面'],
  김밥: ['Gimbap (seaweed rice roll)', 'キンパ', '紫菜包饭'],
  떡볶이: ['Tteokbokki (rice cakes)', 'トッポッキ', '炒年糕'],
  순대: ['Sundae (Korean blood sausage)', 'スンデ', '韩式血肠'],
  어묵: ['Fish cake', 'オムク（魚の練り物）', '鱼糕'],
  튀김: ['Fritters', '天ぷら・揚げ物', '炸物'],
  야채김밥: ['Vegetable gimbap', '野菜キンパ', '蔬菜紫菜包饭'],
  참치김밥: ['Tuna gimbap', 'ツナキンパ', '金枪鱼紫菜包饭'],
  김치전: ['Kimchi pancake', 'キムチチヂミ', '泡菜煎饼'],
  해물파전: ['Seafood scallion pancake', '海鮮ネギチヂミ', '海鲜葱饼'],
  된장찌개: ['Soybean paste stew', 'テンジャンチゲ', '大酱汤'],
  국밥: ['Gukbap (rice soup)', 'クッパ', '汤饭'],
  아메리카노: ['Americano', 'アメリカーノ', '美式咖啡'],
  카페라떼: ['Caffè latte', 'カフェラテ', '拿铁'],
}

export function registeredFoodLabel(name: string, locale: string): string {
  const language = supportedLanguage(locale)
  if (!language || language === 'ko') return name
  const key = name.normalize('NFKC').replace(/\s+/g, '')
  if (!Object.prototype.hasOwnProperty.call(labels, key)) return name
  const translated = labels[key][language === 'en' ? 0 : language === 'ja' ? 1 : 2]
  return `${translated} (${name})`
}

export function isOfficialDiningSource(name: string): boolean {
  return name.normalize('NFKC').replace(/\s+/g, '') === '참가격-지역별외식비'
}
