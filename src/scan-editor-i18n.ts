import i18n from './i18n'

i18n.addResourceBundle(
  'ko',
  'translation',
  {
    editScan: '인식 결과 수정',
    editRestore: 'AI 원본 복원',
    editChanged: '사용자 수정됨',
    editHint:
      '실제 사진과 비교해서 틀린 값을 수정하세요. 모르는 값은 비워두세요. 품목명을 수정하면 기존 번역이 제거됩니다.',
    editDocumentType: '문서 유형',
    editCurrency: '통화 코드',
    editUnknown: '미확인',
    editOriginalName: '원본 품목명',
    editItem: '품목 {{n}}',
    editAddItem: '품목 추가',
    editDeleteItem: '품목 삭제',
    editLineWarning: '수량 × 단가와 항목 금액이 다릅니다. 할인 또는 인식 오류인지 확인하세요.',
    editTotalWarning: '항목 금액 합계와 총 결제 금액이 다릅니다. 할인이나 추가 요금을 확인하세요.',
    editInvalid: '품목명, 숫자, 통화 코드 또는 품목 수를 확인해 주세요.',
    editSave: '수정 내용 저장',
    editCancel: '취소',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'en',
  'translation',
  {
    editScan: 'Edit scan results',
    editRestore: 'Restore AI result',
    editChanged: 'Edited by user',
    editHint:
      'Correct values using the photo. Leave unknown values blank. Editing an item name clears its previous translations.',
    editDocumentType: 'Document type',
    editCurrency: 'Currency code',
    editUnknown: 'Unknown',
    editOriginalName: 'Original item name',
    editItem: 'Item {{n}}',
    editAddItem: 'Add item',
    editDeleteItem: 'Delete item',
    editLineWarning:
      'Quantity × unit price differs from the line total. Check discounts or recognition errors.',
    editTotalWarning: 'Line totals do not equal the payment total. Check discounts or added fees.',
    editInvalid: 'Check item names, numbers, currency code or item count.',
    editSave: 'Save changes',
    editCancel: 'Cancel',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'ja',
  'translation',
  {
    editScan: '認識結果を修正',
    editRestore: 'AI認識結果に戻す',
    editChanged: 'ユーザーが修正済み',
    editHint:
      '写真を確認して誤りを修正してください。不明な値は空欄にしてください。品目名を変更すると以前の翻訳は削除されます。',
    editDocumentType: '書類の種類',
    editCurrency: '通貨コード',
    editUnknown: '不明',
    editOriginalName: '元の品目名',
    editItem: '品目 {{n}}',
    editAddItem: '品目を追加',
    editDeleteItem: '品目を削除',
    editLineWarning: '数量×単価と品目金額が一致しません。割引や認識エラーをご確認ください。',
    editTotalWarning: '品目の合計と支払総額が一致しません。割引や追加料金をご確認ください。',
    editInvalid: '品目名、数値、通貨コード、品目数をご確認ください。',
    editSave: '変更を保存',
    editCancel: 'キャンセル',
  },
  true,
  true,
)

i18n.addResourceBundle(
  'zh',
  'translation',
  {
    editScan: '修改识别结果',
    editRestore: '恢复AI识别结果',
    editChanged: '用户已修改',
    editHint: '请根据照片修改错误值。未知值留空。修改品名会清除以前的翻译。',
    editDocumentType: '文档类型',
    editCurrency: '货币代码',
    editUnknown: '未知',
    editOriginalName: '原始品名',
    editItem: '品项 {{n}}',
    editAddItem: '添加品项',
    editDeleteItem: '删除品项',
    editLineWarning: '数量×单价与品项金额不同。请确认折扣或识别错误。',
    editTotalWarning: '品项金额合计与付款总额不符。请确认折扣或附加费用。',
    editInvalid: '请确认品名、数值、货币代码或品项数量。',
    editSave: '保存修改',
    editCancel: '取消',
  },
  true,
  true,
)
