import i18n from './i18n'

i18n.addResourceBundle(
  'ko',
  'translation',
  {
    match: '가격 일치',
    higher: '더 높음',
    lower: '더 낮음',
    unknown: '확인 필요',
    receiptPrice: '영수증 가격',
    difference: '가격 차이',
    comparisonNotice:
      '표시된 단가와 수량을 기준으로 비교합니다. 판매 단위, 옵션, 할인, 추가 요금을 확인하세요. 가격 차이만으로 부당 청구를 단정하지 않습니다.',
    cmpSummary: '비교 결과 요약',
    cmpHeadlineHigher: '메뉴판보다 높은 가격이 있어요',
    cmpHeadlineReview: '확인할 품목이 있어요',
    cmpHeadlineClear: '더 높게 청구된 품목이 없어요',
    cmpHigher: '메뉴판보다 높음',
    cmpReview: '확인 필요',
    cmpOther: '가격 일치·낮음',
    cmpExtraTotal: '메뉴판 대비 추가 금액 (수량 반영)',
    cmpUnitDifference: '단가 차이',
    cmpConfirmSame: '실제로 동일한 품목일 때만 후보를 선택하세요.',
    cmpFindSame: 'AI로 같은 음식 찾기',
    cmpSameQuestion: '같은 음식인가요?',
    cmpSuggestedMenu: 'AI 추천 메뉴',
    cmpYesSame: '같은 음식이에요',
    cmpNoDifferent: '다른 음식이에요',
    cmpNoCandidates: '더 이상 추천할 메뉴가 없어요. 직접 선택하거나 비교하지 않아도 돼요.',
    cmpFindHint: '직접 메뉴를 선택해서 비교할 수도 있어요.',
    cmpManualSelect: '메뉴에서 직접 찾기',
    cmpNoMenuItem: '메뉴판에 없는 항목이에요',
    cmpConfirmed: '동일 품목 확인됨',
    cmpUndoMatch: '다시 확인',
    cmpAutoMatching: 'AI가 같은 음식을 찾고 있어요…',
    cmpMatchFailed: 'AI 검색에 실패했어요. 직접 선택하거나 다시 시도하세요.',
    cmpReviewSuggestions: 'AI 추천 메뉴를 확인해 주세요.',
    cmpRetry: '다시 시도',
    adviceTitle: 'AI 가격 차이 대응 안내',
    adviceLoading: 'AI가 가격 차이를 확인하고 안내를 작성하고 있어요…',
    adviceChecks: '먼저 확인해 보세요',
    adviceShowStaff: '가게 직원에게 보여주세요',
    adviceCopy: '한국어 문장 복사',
    adviceCopied: '복사했어요.',
    adviceCopyFailed: '복사할 수 없어요. 문장을 직접 선택해 주세요.',
    adviceNext: '설명이 충분하지 않다면',
    adviceUnavailable: 'AI 안내를 불러오지 못했어요.',
    adviceFallback:
      '판매 단위나 옵션, 추가 요금이 다른지 문의하고 메뉴판 사진과 영수증을 확인해 주세요.',
    adviceCaution:
      'AI는 가격 차이의 가능한 이유를 안내합니다. 실제 원인이나 부당 청구 여부를 확정하지 않습니다.',
    cmpNameEvidence: '메뉴판의 표기와 영수증의 표기가 일치하거나 알려진 다른 표기입니다.',
    cmpAdditionalFee:
      '음식이 아닌 별도 요금으로 보입니다. 메뉴판이나 주문 내역에 안내되어 있었는지 확인하세요.',
    cmpSafeNoMatch: '신뢰할 만한 동일 메뉴 후보를 찾지 못했어요. 억지로 가격을 비교하지 않습니다.',
    cmpFeeLabel: '추가 요금',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'en',
  'translation',
  {
    match: 'Same price',
    higher: 'Higher',
    lower: 'Lower',
    unknown: 'Review needed',
    receiptPrice: 'Receipt price',
    difference: 'Price difference',
    comparisonNotice:
      'Based on listed prices and quantities. Check serving sizes, options, discounts and extra fees. A price difference alone does not establish overcharging.',
    cmpSummary: 'Comparison summary',
    cmpHeadlineHigher: 'Some prices exceed the menu',
    cmpHeadlineReview: 'Some items need review',
    cmpHeadlineClear: 'No higher prices found',
    cmpHigher: 'Above menu price',
    cmpReview: 'Review needed',
    cmpOther: 'Same or lower',
    cmpExtraTotal: 'Extra amount vs. menu (with quantity)',
    cmpUnitDifference: 'Unit price difference',
    cmpConfirmSame: 'Select a suggestion only if it is the same item.',
    cmpFindSame: 'Find matching dishes with AI',
    cmpSameQuestion: 'Are these the same dish?',
    cmpSuggestedMenu: 'AI suggested menu item',
    cmpYesSame: 'Same dish',
    cmpNoDifferent: 'Different dish',
    cmpNoCandidates: 'No more suggestions. You can select manually or leave this item unconfirmed.',
    cmpFindHint: 'You can also select a menu item manually.',
    cmpManualSelect: 'Find manually on the menu',
    cmpNoMenuItem: 'Not listed on the menu',
    cmpConfirmed: 'Match confirmed',
    cmpUndoMatch: 'Review again',
    cmpAutoMatching: 'AI is finding matching dishes…',
    cmpMatchFailed: 'AI matching failed. Select manually or try again.',
    cmpReviewSuggestions: 'Please review the AI suggestions.',
    cmpRetry: 'Try again',
    adviceTitle: 'AI guidance for price differences',
    adviceLoading: 'AI is preparing guidance based on the price differences…',
    adviceChecks: 'Check these first',
    adviceShowStaff: 'Show this to the staff',
    adviceCopy: 'Copy Korean message',
    adviceCopied: 'Copied.',
    adviceCopyFailed: 'Copy unavailable. Please select the text manually.',
    adviceNext: 'If the explanation is unclear',
    adviceUnavailable: 'AI guidance is unavailable.',
    adviceFallback:
      'Ask about serving sizes, options and extra charges. Check the menu photo and receipt.',
    adviceCaution:
      'AI suggests possible explanations. It cannot establish the actual cause or determine overcharging.',
    cmpNameEvidence: 'The item names match after normalization or use a known alternate spelling.',
    cmpAdditionalFee:
      'This appears to be a separate fee, not a dish. Check whether it was disclosed on the menu or order.',
    cmpSafeNoMatch: 'No reliable menu match was found. No price comparison will be forced.',
    cmpFeeLabel: 'Extra fee',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'ja',
  'translation',
  {
    match: '価格一致',
    higher: '高い',
    lower: '安い',
    unknown: '要確認',
    receiptPrice: 'レシート価格',
    difference: '価格差',
    comparisonNotice:
      '表示された単価と数量を基準に比較します。販売単位、オプション、割引、追加料金をご確認ください。価格差だけで不当請求とは判断できません。',
    cmpSummary: '比較結果の概要',
    cmpHeadlineHigher: 'メニューより高い品目があります',
    cmpHeadlineReview: '確認が必要な品目があります',
    cmpHeadlineClear: 'メニューより高い品目はありません',
    cmpHigher: 'メニューより高い',
    cmpReview: '要確認',
    cmpOther: '同額・低価格',
    cmpExtraTotal: 'メニューとの差額（数量反映）',
    cmpUnitDifference: '単価の差',
    cmpConfirmSame: '実際に同じ品目の場合のみ候補を選択してください。',
    cmpFindSame: 'AIで同じ料理を探す',
    cmpSameQuestion: '同じ料理ですか？',
    cmpSuggestedMenu: 'AIが提案するメニュー',
    cmpYesSame: '同じ料理です',
    cmpNoDifferent: '違う料理です',
    cmpNoCandidates: '候補は以上です。手動で選ぶか、未確認のままにできます。',
    cmpFindHint: 'メニューから手動で選んで比較することもできます。',
    cmpManualSelect: 'メニューから手動で探す',
    cmpNoMenuItem: 'メニューにない品目です',
    cmpConfirmed: '同一品目を確認済み',
    cmpUndoMatch: '再確認',
    cmpAutoMatching: 'AIが同じ料理を探しています…',
    cmpMatchFailed: 'AI検索に失敗しました。手動で選ぶか、再試行してください。',
    cmpReviewSuggestions: 'AIの候補をご確認ください。',
    cmpRetry: '再試行',
    adviceTitle: '価格差に関するAI案内',
    adviceLoading: 'AIが価格差を確認し、案内を作成しています…',
    adviceChecks: 'まず確認すること',
    adviceShowStaff: 'お店のスタッフに見せてください',
    adviceCopy: '韓国語の文をコピー',
    adviceCopied: 'コピーしました。',
    adviceCopyFailed: 'コピーできません。文章を直接選択してください。',
    adviceNext: '説明が不十分な場合',
    adviceUnavailable: 'AI案内を取得できませんでした。',
    adviceFallback:
      '販売単位、オプション、追加料金を確認し、メニューの写真とレシートを見比べてください。',
    adviceCaution: 'AIは考えられる理由を案内します。実際の原因や不当請求の有無を断定できません。',
    cmpNameEvidence: '表記の正規化後、同じ名称または既知の別表記と一致しています。',
    cmpAdditionalFee:
      '料理ではなく別途料金と思われます。メニューや注文時に案内されていたか確認してください。',
    cmpSafeNoMatch: '信頼できる同一メニューの候補が見つかりません。無理に価格を比較しません。',
    cmpFeeLabel: '追加料金',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'zh',
  'translation',
  {
    match: '价格一致',
    higher: '价格较高',
    lower: '价格较低',
    unknown: '需要确认',
    receiptPrice: '收据价格',
    difference: '价格差',
    comparisonNotice:
      '根据显示的单价和数量进行比较。请确认销售单位、选项、折扣及附加费用。仅凭价格差不能认定为不当收费。',
    cmpSummary: '比较结果摘要',
    cmpHeadlineHigher: '部分价格高于菜单',
    cmpHeadlineReview: '部分菜品需要确认',
    cmpHeadlineClear: '未发现高于菜单的价格',
    cmpHigher: '高于菜单',
    cmpReview: '需要确认',
    cmpOther: '相同或较低',
    cmpExtraTotal: '相对于菜单的额外金额（含数量）',
    cmpUnitDifference: '单价差',
    cmpConfirmSame: '仅在确认是同一菜品时选择候选项。',
    cmpFindSame: '用 AI 查找相同菜品',
    cmpSameQuestion: '是同一道菜吗？',
    cmpSuggestedMenu: 'AI 推荐菜单菜品',
    cmpYesSame: '是同一道菜',
    cmpNoDifferent: '不是同一道菜',
    cmpNoCandidates: '没有更多候选菜品。您可以手动选择或保留未确认状态。',
    cmpFindHint: '您也可以手动选择菜单菜品进行比较。',
    cmpManualSelect: '在菜单中手动查找',
    cmpNoMenuItem: '菜单中没有此品项',
    cmpConfirmed: '已确认相同品项',
    cmpUndoMatch: '重新确认',
    cmpAutoMatching: 'AI 正在查找相同菜品…',
    cmpMatchFailed: 'AI 搜索失败。请手动选择或重试。',
    cmpReviewSuggestions: '请确认 AI 推荐的菜品。',
    cmpRetry: '重试',
    adviceTitle: 'AI 价格差异应对指南',
    adviceLoading: 'AI 正在根据价格差异生成建议…',
    adviceChecks: '请先确认以下事项',
    adviceShowStaff: '请向店员出示这段话',
    adviceCopy: '复制韩语句子',
    adviceCopied: '已复制。',
    adviceCopyFailed: '无法复制。请手动选择文字。',
    adviceNext: '如果解释仍不清楚',
    adviceUnavailable: '无法获取 AI 建议。',
    adviceFallback: '请确认销售单位、选项及附加费用，并核对菜单照片和收据。',
    adviceCaution: 'AI 仅提供可能的原因，无法确定实际原因或是否存在不当收费。',
    cmpNameEvidence: '规范化后的名称相同，或属于已知的不同写法。',
    cmpAdditionalFee: '这可能是单独收费项目，而不是菜品。请确认菜单或订单中是否事先说明。',
    cmpSafeNoMatch: '未找到可靠的相同菜品候选，不会强行比较价格。',
    cmpFeeLabel: '附加费用',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'ko',
  'translation',
  {
    requestRateLimit: '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.',
    requestUnavailable: 'AI 서비스에 일시적으로 연결할 수 없어요.',
    requestTimeout: '분석 시간이 초과됐어요. 다시 시도해 주세요.',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'en',
  'translation',
  {
    requestRateLimit: 'Too many requests. Please try again later.',
    requestUnavailable: 'AI service is temporarily unavailable.',
    requestTimeout: 'Analysis timed out. Please try again.',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'ja',
  'translation',
  {
    requestRateLimit: 'リクエストが多すぎます。しばらくしてからお試しください。',
    requestUnavailable: 'AIサービスに一時的に接続できません。',
    requestTimeout: '分析がタイムアウトしました。再試行してください。',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'zh',
  'translation',
  {
    requestRateLimit: '请求过多，请稍后重试。',
    requestUnavailable: '暂时无法连接AI服务。',
    requestTimeout: '分析超时，请重试。',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'ko',
  'translation',
  {
    demoStart: '예시로 체험하기',
    demoLabel: '데모 체험',
    demoNotice: '미리 준비한 가상의 메뉴판과 영수증 데이터입니다. 실제 사진 인식 결과가 아닙니다.',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'en',
  'translation',
  {
    demoStart: 'Try a demo',
    demoLabel: 'Demo',
    demoNotice: 'This uses fictional sample menu and receipt data, not actual photo scans.',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'ja',
  'translation',
  {
    demoStart: 'デモを体験',
    demoLabel: 'デモ体験',
    demoNotice: '架空のサンプルデータです。実際の写真認識結果ではありません。',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'zh',
  'translation',
  {
    demoStart: '体验示例',
    demoLabel: '演示模式',
    demoNotice: '这是虚构的菜单和收据示例数据，并非实际照片识别结果。',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'ko',
  'translation',
  {
    demoMenuSample: '예시 메뉴판',
    demoReceiptSample: '예시 영수증',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'en',
  'translation',
  {
    demoMenuSample: 'Sample menu',
    demoReceiptSample: 'Sample receipt',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'ja',
  'translation',
  {
    demoMenuSample: 'サンプルメニュー',
    demoReceiptSample: 'サンプルレシート',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'zh',
  'translation',
  {
    demoMenuSample: '示例菜单',
    demoReceiptSample: '示例收据',
  },
  true,
  true,
)
