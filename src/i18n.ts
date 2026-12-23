import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

const resources = {
  ko: {
    translation: {
      hero: '안심하고 여행하세요',
      description: '메뉴판과 영수증의 가격을 확인하세요.',
      menu: '메뉴판 분석',
      menuDesc: '결제 전 가격을 확인하세요.',
      receipt: '영수증 분석',
      receiptDesc: '결제 내역을 확인하세요.',
      upload: '사진 선택',
      change: '사진 변경',
      remove: '삭제',
      selected: '사진이 선택되었습니다.',
      privacy: '이미지는 AI 분석을 위해 Gemini API로 전송됩니다. 개인정보와 결제정보는 가려주세요.',
    },
  },
  en: {
    translation: {
      hero: 'Travel with confidence',
      description: 'Check menu prices and verify your receipt.',
      menu: 'Scan Menu',
      menuDesc: 'Check prices before paying.',
      receipt: 'Scan Receipt',
      receiptDesc: 'Verify your payment details.',
      upload: 'Select photo',
      change: 'Change photo',
      remove: 'Remove',
      selected: 'Photo selected.',
      privacy:
        'Images are sent to the Gemini API for analysis. Cover personal and payment information before uploading.',
    },
  },
  ja: {
    translation: {
      hero: '安心して旅行しよう',
      description: 'メニューとレシートの価格を確認しましょう。',
      menu: 'メニュー分析',
      menuDesc: '支払い前に価格を確認します。',
      receipt: 'レシート分析',
      receiptDesc: '支払い内容を確認します。',
      upload: '写真を選択',
      change: '写真を変更',
      remove: '削除',
      selected: '写真が選択されました。',
      privacy: '画像はAI分析のためGemini APIに送信されます。個人情報や決済情報を隠してください。',
    },
  },
  zh: {
    translation: {
      hero: '安心旅行',
      description: '检查菜单价格并核对收据。',
      menu: '菜单分析',
      menuDesc: '付款前确认价格。',
      receipt: '收据分析',
      receiptDesc: '核对付款明细。',
      upload: '选择照片',
      change: '更换照片',
      remove: '删除',
      selected: '已选择照片。',
      privacy: '图片将发送至 Gemini API 进行分析。请遮盖个人信息和支付信息。',
    },
  },
}

const savedLanguage = localStorage.getItem('fairprice-language') || 'ko'

i18n.use(initReactI18next).init({
  resources,
  lng: savedLanguage,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
})

document.documentElement.lang = savedLanguage

i18n.on('languageChanged', (language) => {
  localStorage.setItem('fairprice-language', language)
  document.documentElement.lang = language
})

const analysisTranslations = {
  ko: {
    analyze: 'AI 분석하기',
    analyzing: '분석 중...',
    result: 'AI 분석 결과',
    quantity: '수량',
    unitPrice: '단가',
    lineTotal: '항목 금액',
    total: '총 결제 금액',
    failed: '분석에 실패했습니다. 다시 시도해 주세요.',
    noItems: '인식된 상품이 없습니다.',
    mismatch: '선택한 유형과 인식된 이미지가 다를 수 있습니다.',
    verify: '인식된 정보를 확인해 주세요.',
  },
  en: {
    analyze: 'Analyze with AI',
    analyzing: 'Analyzing...',
    result: 'AI Analysis Result',
    quantity: 'Quantity',
    unitPrice: 'Unit price',
    lineTotal: 'Item total',
    total: 'Total payment',
    failed: 'Analysis failed. Please try again.',
    noItems: 'No items detected.',
    mismatch: 'The detected document type may not match.',
    verify: 'Please verify the extracted information.',
  },
  ja: {
    analyze: 'AIで分析する',
    analyzing: '分析中...',
    result: 'AI分析結果',
    quantity: '数量',
    unitPrice: '単価',
    lineTotal: '項目合計',
    total: '支払い合計',
    failed: '分析に失敗しました。再試行してください。',
    noItems: '商品が認識されませんでした。',
    mismatch: '選択した種類と画像が異なる可能性があります。',
    verify: '認識された情報を確認してください。',
  },
  zh: {
    analyze: 'AI分析',
    analyzing: '正在分析...',
    result: 'AI分析结果',
    quantity: '数量',
    unitPrice: '单价',
    lineTotal: '商品金额',
    total: '支付总额',
    failed: '分析失败，请重试。',
    noItems: '未识别到商品。',
    mismatch: '识别的图片类型可能与选择不符。',
    verify: '请确认识别的信息。',
  },
}

Object.entries(analysisTranslations).forEach(([language, translations]) => {
  i18n.addResourceBundle(language, 'translation', translations, true, true)
})

const matchingTranslations = {
  ko: {
    aiMatching: 'AI 유사 상품 검색',
    matching: '상품 검색 중...',
    aiCandidate: 'AI 추천 후보 · 유사도',
    aiReview: '확인 필요 · 유사도',
    chooseMatch: '동일 상품 선택',
    notOnMenu: '메뉴판에 없는 상품',
    selectedMenu: '비교 대상',
  },
  en: {
    aiMatching: 'Find matching items with AI',
    matching: 'Finding matches...',
    aiCandidate: 'AI candidates · Similarity',
    aiReview: 'Review needed · Similarity',
    chooseMatch: 'Select the same item',
    notOnMenu: 'Item not on menu',
    selectedMenu: 'Compared with',
  },
  ja: {
    aiMatching: 'AI商品検索',
    matching: '検索中...',
    aiCandidate: 'AI候補・類似度',
    aiReview: '要確認・類似度',
    chooseMatch: '同じ商品を選択',
    notOnMenu: 'メニューにない商品',
    selectedMenu: '比較対象',
  },
  zh: {
    aiMatching: 'AI商品匹配',
    matching: '正在查找...',
    aiCandidate: 'AI推荐 · 相似度',
    aiReview: '需要核实 · 相似度',
    chooseMatch: '选择相同商品',
    notOnMenu: '菜单上没有该商品',
    selectedMenu: '对比商品',
  },
}

Object.entries(matchingTranslations).forEach(([language, translations]) => {
  i18n.addResourceBundle(language, 'translation', translations, true, true)
})

const referenceTranslations = {
  ko: {
    referenceTitle: '지역별 가격 비교',
    referenceWaiting: '메뉴판을 먼저 분석해 주세요.',
    chooseRegion: '지역 선택',
    seoul: '서울',
    compareReference: '참고 가격 비교',
    loadingPrices: '가격 조회 중...',
    averagePrice: '지역 평균 가격',
    noReference: '참고 데이터 없음',
    confirmUnit: '동일한 판매 단위임을 확인했습니다.',
    averageDifference: '평균 대비 가격 차이',
    referenceNotice: '참고 가격은 조사 시점의 지역 평균이며 현재 판매 가격과 다를 수 있습니다.',
  },
  en: {
    referenceTitle: 'Regional Price Comparison',
    referenceWaiting: 'Analyze your menu first.',
    chooseRegion: 'Select region',
    seoul: 'Seoul',
    compareReference: 'Compare reference prices',
    loadingPrices: 'Loading prices...',
    averagePrice: 'Regional average',
    noReference: 'No reference data',
    confirmUnit: 'I confirm the serving units are equivalent.',
    averageDifference: 'Difference from average',
    referenceNotice:
      'Reference prices are regional averages from the survey period and may differ from current prices.',
  },
  ja: {
    referenceTitle: '地域別価格比較',
    referenceWaiting: '先にメニューを分析してください。',
    chooseRegion: '地域を選択',
    seoul: 'ソウル',
    compareReference: '参考価格を比較',
    loadingPrices: '価格を取得中...',
    averagePrice: '地域平均価格',
    noReference: '参考データなし',
    confirmUnit: '販売単位が同じことを確認しました。',
    averageDifference: '平均価格との差',
    referenceNotice: '参考価格は調査時点の地域平均であり、現在の価格とは異なる場合があります。',
  },
  zh: {
    referenceTitle: '地区价格比较',
    referenceWaiting: '请先分析菜单。',
    chooseRegion: '选择地区',
    seoul: '首尔',
    compareReference: '比较参考价格',
    loadingPrices: '正在查询价格...',
    averagePrice: '地区平均价格',
    noReference: '暂无参考数据',
    confirmUnit: '我确认销售单位相同。',
    averageDifference: '与平均价格的差异',
    referenceNotice: '参考价格为调查期间的地区平均价格，可能与当前价格不同。',
  },
}

Object.entries(referenceTranslations).forEach(([language, translations]) => {
  i18n.addResourceBundle(language, 'translation', translations, true, true)
})
i18n.addResourceBundle(
  'ko',
  'translation',
  {
    comparisonTitle: '메뉴판·영수증 가격 비교',
    comparisonWaiting: '메뉴판과 영수증을 모두 분석해 주세요.',
    menuPrice: '메뉴판 가격',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'en',
  'translation',
  {
    comparisonTitle: 'Menu and Receipt Comparison',
    comparisonWaiting: 'Please scan both the menu and receipt.',
    menuPrice: 'Menu Price',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'ja',
  'translation',
  {
    comparisonTitle: 'メニューとレシートの価格比較',
    comparisonWaiting: 'メニューとレシートを読み取ってください。',
    menuPrice: 'メニュー価格',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'zh',
  'translation',
  {
    comparisonTitle: '菜单与收据价格对比',
    comparisonWaiting: '请扫描菜单和收据。',
    menuPrice: '菜单价格',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'ko',
  'translation',
  {
    obsTitle: '착한가격업소 등록 가격',
    obsSample: '{{n}}개 업소',
    obsUnknownUnit: '판매 단위 미확인',
    obsPieces: '{{n}}개',
    obsRolls: '{{n}}줄',
    obsServings: '{{n}}인분',
    obsMin: '최저 가격',
    obsMax: '최고 가격',
    obsMedian: '중앙값',
    obsMiddle: '중간 50% 가격',
    obsSource: '행정안전부 착한가격업소 현황',
    obsUnknownNotice: '판매 단위가 불명확하므로 참고용입니다.',
    obsSmallSample: '표본이 적어 대표성이 제한적입니다.',
    obsNotice: '착한가격업소 가격은 일반 음식점의 평균 가격이나 적정가격을 의미하지 않습니다.',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'en',
  'translation',
  {
    obsTitle: 'Good Price Stores',
    obsSample: '{{n}} stores',
    obsUnknownUnit: 'Unverified serving size',
    obsPieces: '{{n}} piece(s)',
    obsRolls: '{{n}} roll(s)',
    obsServings: '{{n}} serving(s)',
    obsMin: 'Lowest price',
    obsMax: 'Highest price',
    obsMedian: 'Median price',
    obsMiddle: 'Middle 50% of prices',
    obsSource: 'MOIS Good Price Stores',
    obsUnknownNotice: 'Serving sizes are unverified. For reference only.',
    obsSmallSample: 'Limited sample size.',
    obsNotice: 'Good Price Store prices do not represent the general market average or fair price.',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'ja',
  'translation',
  {
    obsTitle: '低価格認定店舗の登録価格',
    obsSample: '{{n}}店舗',
    obsUnknownUnit: '販売単位未確認',
    obsPieces: '{{n}}個',
    obsRolls: '{{n}}本',
    obsServings: '{{n}}人前',
    obsMin: '最低価格',
    obsMax: '最高価格',
    obsMedian: '中央値',
    obsMiddle: '中央50%の価格',
    obsSource: '韓国行政安全部',
    obsUnknownNotice: '販売単位が不明なため参考情報です。',
    obsSmallSample: 'サンプル数が限られています。',
    obsNotice: '低価格認定店舗の価格は一般的な市場平均や適正価格を示すものではありません。',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'zh',
  'translation',
  {
    obsTitle: '实惠认证商家登记价格',
    obsSample: '{{n}}家商户',
    obsUnknownUnit: '销售单位未确认',
    obsPieces: '{{n}}个',
    obsRolls: '{{n}}卷',
    obsServings: '{{n}}份',
    obsMin: '最低价格',
    obsMax: '最高价格',
    obsMedian: '中位数',
    obsMiddle: '中间50%的价格',
    obsSource: '韩国行政安全部',
    obsUnknownNotice: '销售单位不明确，仅供参考。',
    obsSmallSample: '样本数量有限。',
    obsNotice: '实惠认证商家的价格不代表一般市场均价或合理价格。',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'ko',
  'translation',
  {
    aiPriceSearch: 'AI 유사 품목 검색',
    aiPriceCandidates: '유사 메뉴 후보',
    aiPriceChoose: '메뉴 선택',
    aiPriceAlias: '별칭 일치',
    aiPriceNoMatch: '일치하는 메뉴 없음',
    aiPriceConfirm: '동일한 음식인지 확인해 주세요.',
    aiPriceLoad: '선택 품목 가격 조회',
    aiPriceSelected: '선택한 비교 품목',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'en',
  'translation',
  {
    aiPriceSearch: 'AI Similar Menu Search',
    aiPriceCandidates: 'Suggested Items',
    aiPriceChoose: 'Select an item',
    aiPriceAlias: 'Alias match',
    aiPriceNoMatch: 'No matching item',
    aiPriceConfirm: 'Please verify that this is the same dish.',
    aiPriceLoad: 'Check selected item prices',
    aiPriceSelected: 'Selected comparison item',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'ja',
  'translation',
  {
    aiPriceSearch: 'AI類似メニュー検索',
    aiPriceCandidates: 'メニュー候補',
    aiPriceChoose: 'メニューを選択',
    aiPriceAlias: '別名一致',
    aiPriceNoMatch: '該当メニューなし',
    aiPriceConfirm: '同じ料理であることを確認してください。',
    aiPriceLoad: '選択した商品の価格を確認',
    aiPriceSelected: '選択した比較対象',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'zh',
  'translation',
  {
    aiPriceSearch: 'AI相似菜品搜索',
    aiPriceCandidates: '相似菜品候选',
    aiPriceChoose: '选择菜品',
    aiPriceAlias: '别名匹配',
    aiPriceNoMatch: '没有匹配菜品',
    aiPriceConfirm: '请确认是否为同一道菜。',
    aiPriceLoad: '查询所选菜品价格',
    aiPriceSelected: '所选比较菜品',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'ko',
  'translation',
  {
    takePhoto: '카메라 촬영',
    retakePhoto: '다시 촬영',
    chooseGallery: '갤러리에서 선택',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'en',
  'translation',
  {
    takePhoto: 'Take a Photo',
    retakePhoto: 'Retake Photo',
    chooseGallery: 'Choose from Gallery',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'ja',
  'translation',
  {
    takePhoto: 'カメラで撮影',
    retakePhoto: '撮り直す',
    chooseGallery: '写真を選択',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'zh',
  'translation',
  {
    takePhoto: '拍照',
    retakePhoto: '重新拍照',
    chooseGallery: '从相册选择',
  },
  true,
  true,
)

export default i18n
