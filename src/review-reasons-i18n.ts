import i18n from './i18n'

i18n.addResourceBundle(
  'ko',
  'translation',
  {
    reviewMathTitle: '영수증 계산이 일치하지 않아요',
    reviewCalculated: '수량 × 단가',
    reviewPrinted: '영수증에 적힌 항목 금액',
    reviewMathAction:
      '사진을 확인한 뒤 잘못 인식된 수량·가격이 있다면 인식 결과를 수정하세요. 실제 영수증의 계산이 다른 경우 직원에게 확인해 주세요.',
    reviewUnitsTitle: '판매 단위가 달라 비교할 수 없어요',
    reviewUnitsAction:
      '동일한 판매 단위의 메뉴만 비교할 수 있습니다. 표시 용량이나 주문 내역을 확인하세요.',
    reviewMenuMissing: '메뉴판 가격이 확인되지 않았어요.',
    reviewReceiptMissing: '영수증 단가가 확인되지 않았어요.',
    reviewPriceAction: '사진과 인식 결과에서 가격·수량·항목 금액을 확인해 주세요.',
    reviewCurrency: '통화가 다르거나 확인되지 않아 비교할 수 없어요.',
    reviewCurrencyAction: '인식 결과의 통화를 확인해 주세요.',
    reviewUnknown: '현재 인식된 정보만으로 가격 차이를 판단할 수 없어요.',
    reviewNameTitle: '음식명이 다르게 표시되어 있어요.',
    reviewNameAction: '추천 품목이 실제로 같은 음식인지 확인해 주세요.',
    reviewRemainingTitle: '확인할 항목의 이유를 살펴보세요.',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'en',
  'translation',
  {
    reviewMathTitle: 'The receipt calculation does not match',
    reviewCalculated: 'Quantity × unit price',
    reviewPrinted: 'Printed line amount',
    reviewMathAction:
      'Check the photo and edit any misread quantity or price. If the printed receipt itself does not add up, ask the staff.',
    reviewUnitsTitle: 'Serving units differ',
    reviewUnitsAction:
      'Only compare the same serving unit. Check the listed portion or order details.',
    reviewMenuMissing: 'The menu price could not be established.',
    reviewReceiptMissing: 'The receipt unit price could not be established.',
    reviewPriceAction:
      'Check the prices, quantities and line amounts in the photo and scan results.',
    reviewCurrency: 'Currencies differ or are unknown.',
    reviewCurrencyAction: 'Check the detected currency.',
    reviewUnknown: 'The recognized information is insufficient to compare prices.',
    reviewNameTitle: 'The item names are written differently.',
    reviewNameAction: 'Confirm whether the suggested item is actually the same dish.',
    reviewRemainingTitle: 'Review the reason for each item.',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'ja',
  'translation',
  {
    reviewMathTitle: 'レシートの計算が一致しません',
    reviewCalculated: '数量 × 単価',
    reviewPrinted: '記載された品目金額',
    reviewMathAction:
      '写真を確認し、数量や価格の読み取り間違いがあれば修正してください。レシートの計算自体が異なる場合は店員に確認してください。',
    reviewUnitsTitle: '販売単位が異なります',
    reviewUnitsAction:
      '同じ販売単位の料理だけを比較してください。表示量や注文内容を確認してください。',
    reviewMenuMissing: 'メニューの価格を確認できませんでした。',
    reviewReceiptMissing: 'レシートの単価を確認できませんでした。',
    reviewPriceAction: '写真と認識結果の価格・数量・品目金額を確認してください。',
    reviewCurrency: '通貨が異なるか不明なため比較できません。',
    reviewCurrencyAction: '認識された通貨を確認してください。',
    reviewUnknown: '認識結果だけでは価格差を判断できません。',
    reviewNameTitle: '料理名の表記が異なります。',
    reviewNameAction: '提案された品目が本当に同じ料理か確認してください。',
    reviewRemainingTitle: '各品目の確認理由をご覧ください。',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'zh',
  'translation',
  {
    reviewMathTitle: '收据中的计算不一致',
    reviewCalculated: '数量 × 单价',
    reviewPrinted: '收据上标注的品项金额',
    reviewMathAction:
      '请核对照片并修正识别错误的数量或价格。如果实际收据的计算不符，请向店员确认。',
    reviewUnitsTitle: '销售单位不同，无法比较',
    reviewUnitsAction: '仅比较销售单位相同的菜品，请核对标注份量或订单详情。',
    reviewMenuMissing: '无法确认菜单价格。',
    reviewReceiptMissing: '无法确认收据单价。',
    reviewPriceAction: '请核对照片和识别结果中的价格、数量及品项金额。',
    reviewCurrency: '货币不同或未确认，无法比较。',
    reviewCurrencyAction: '请确认识别结果中的货币。',
    reviewUnknown: '当前识别信息不足以判断价格差异。',
    reviewNameTitle: '菜品名称的写法不同。',
    reviewNameAction: '请确认推荐品项是否确实是同一道菜。',
    reviewRemainingTitle: '请查看每个待确认品项的原因。',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'ko',
  'translation',
  {
    weightReferenceTitle: '중량 환산 참고 가격',
    weightMenu: '메뉴판 100g당',
    weightReceipt: '영수증 100g당',
    weightDifference: '환산 가격 차이',
    weightNotice:
      '중량 기준 참고 가격입니다. 실제 판매 가격이 중량에 비례한다고 단정할 수 없습니다.',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'en',
  'translation',
  {
    weightReferenceTitle: 'Weight-based reference',
    weightMenu: 'Menu per 100g',
    weightReceipt: 'Receipt per 100g',
    weightDifference: 'Normalized price difference',
    weightNotice: 'Reference only. Actual prices may not scale proportionally with weight.',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'ja',
  'translation',
  {
    weightReferenceTitle: '重量換算の参考価格',
    weightMenu: 'メニュー100gあたり',
    weightReceipt: 'レシート100gあたり',
    weightDifference: '換算価格差',
    weightNotice: '参考価格です。実際の価格が重量に比例するとは限りません。',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'zh',
  'translation',
  {
    weightReferenceTitle: '重量换算参考价格',
    weightMenu: '菜单每100克',
    weightReceipt: '收据每100克',
    weightDifference: '换算价格差异',
    weightNotice: '仅供参考，实际售价不一定与重量成正比。',
  },
  true,
  true,
)
