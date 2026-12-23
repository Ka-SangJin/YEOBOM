import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import ComparisonPanel from './ComparisonPanel'
import ReferencePricePanel from './ReferencePricePanel'
import type { ScanResult, ScanItem } from './comparison'

function item(name: string, price: number, quantity: number | null = null): ScanItem {
  return {
    name,
    unitPrice: price,
    quantity,
    lineTotal: quantity === null ? null : price * quantity,
  }
}

const demoMenu: ScanResult = {
  documentType: 'menu',
  currency: 'KRW',
  total: null,
  items: [
    item('김밥', 3800),
    item('칼국수', 9000),
    item('모듬해물전', 20000),
    item('삼겹살 200g', 18000),
  ],
}

const demoReceipt: ScanResult = {
  documentType: 'receipt',
  currency: 'KRW',
  total: 47900,
  items: [
    item('김밥', 4200, 2),
    item('칼국수', 9000, 1),
    item('해물 모둠전', 20000, 1),
    item('삼겹살 100g', 9500, 1),
    item('포장비', 1000, 1),
  ],
}

export default function DemoExperience({ onExit }: { onExit: () => void }) {
  const { t } = useTranslation()
  const [tab, setTab] = useState<'comparison' | 'region'>('comparison')

  return (
    <section className="fp-demo">
      <button type="button" className="fp-back-home" onClick={onExit}>
        {t('homeBack')}
      </button>

      <div className="fp-demo-banner">
        <h2>{t('demoLabel')}</h2>
        <p>{t('demoNotice')}</p>
      </div>
      <div className="fp-demo-documents">
        <div className="fp-demo-menu-paper">
          <h3>{t('demoMenuSample')}</h3>

          {demoMenu.items.map((item, index) => (
            <div className="fp-demo-menu-row" key={index}>
              <span>{item.name}</span>
              <strong>{item.unitPrice?.toLocaleString()}원</strong>
            </div>
          ))}
        </div>

        <div className="fp-demo-receipt-paper">
          <h3>{t('demoReceiptSample')}</h3>

          <table>
            <thead>
              <tr>
                <th>품목</th>
                <th>수량</th>
                <th>단가</th>
                <th>금액</th>
              </tr>
            </thead>
            <tbody>
              {demoReceipt.items.map((item, index) => (
                <tr key={index}>
                  <td>{item.name}</td>
                  <td>{item.quantity}</td>
                  <td>{item.unitPrice?.toLocaleString()}</td>
                  <td>{item.lineTotal?.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="fp-demo-receipt-total">
            <strong>총 결제 금액</strong>
            <strong>{demoReceipt.total?.toLocaleString()}원</strong>
          </div>
        </div>
      </div>
      <div className="fp-mode-switch fp-result-tabs">
        <button
          type="button"
          aria-pressed={tab === 'comparison'}
          className={tab === 'comparison' ? 'fp-mode-selected' : ''}
          onClick={() => setTab('comparison')}
        >
          {t('comparisonTitle')}
        </button>

        <button
          type="button"
          aria-pressed={tab === 'region'}
          className={tab === 'region' ? 'fp-mode-selected' : ''}
          onClick={() => setTab('region')}
        >
          {t('referenceTitle')}
        </button>
      </div>

      <div className="fp-panel-slot" hidden={tab !== 'comparison'}>
        <ComparisonPanel menu={demoMenu} receipt={demoReceipt} demo />
      </div>

      <div className="fp-panel-slot" hidden={tab !== 'region'}>
        <ReferencePricePanel result={demoMenu} kind="menu" />
      </div>
    </section>
  )
}
