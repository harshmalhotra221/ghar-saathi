import { useState, type FormEvent } from 'react'
import type { AdvanceRecord, HelperProfile } from '../data/ledgerRepository'
import type { MessageKey } from '../i18n'

type Translate = (key: MessageKey) => string

type AdvancesScreenProps = {
  helper: HelperProfile
  advances: AdvanceRecord[]
  today: string
  onAdd: (amount: string, date: string, note: string) => Promise<boolean>
  onVoid: (record: AdvanceRecord, reason: string) => Promise<boolean>
  t: Translate
  notice: string
  saveError: boolean
  formatDate: (date: string) => string
}

export default function AdvancesScreen({ helper, advances, today, onAdd, onVoid, t, notice, saveError, formatDate }: AdvancesScreenProps) {
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(today < helper.startDate ? helper.startDate : helper.endDate && today > helper.endDate ? helper.endDate : today)
  const [note, setNote] = useState('')
  const [voidingId, setVoidingId] = useState<string | null>(null)
  const [voidReason, setVoidReason] = useState('')
  const [saving, setSaving] = useState(false)
  const rows = [...advances].filter((advance) => advance.helperId === helper.id).sort((a, b) => b.date.localeCompare(a.date))

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    try {
      const saved = await onAdd(amount, date, note)
      if (saved) {
        setAmount('')
        setNote('')
      }
    } finally {
      setSaving(false)
    }
  }

  async function confirmVoid(record: AdvanceRecord) {
    if (!voidReason.trim()) return
    setSaving(true)
    try {
      const saved = await onVoid(record, voidReason)
      if (saved) {
        setVoidingId(null)
        setVoidReason('')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <section aria-labelledby="advances-heading">
      <p className="eyebrow">{t('advances')}</p>
      <h1 id="advances-heading">{t('advancesTitle')}</h1>
      <form className="form-card advance-form" onSubmit={(event) => void submit(event)}>
        <label className="field-label" htmlFor="advance-amount">{t('advanceAmount')}</label>
        <input id="advance-amount" className="field-control" type="number" inputMode="decimal" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} required />
        <div className="field-grid">
          <div><label className="field-label" htmlFor="advance-date">{t('advanceDate')}</label>
            <input id="advance-date" className="field-control" type="date" min={helper.startDate} max={helper.endDate} value={date} onChange={(event) => setDate(event.target.value)} required /></div>
          <div><label className="field-label" htmlFor="advance-note">{t('noteOptional')}</label>
            <input id="advance-note" className="field-control" value={note} onChange={(event) => setNote(event.target.value)} maxLength={120} /></div>
        </div>
        <button className="primary-button" type="submit" disabled={saving}>{saving ? t('saving') : t('addAdvance')}</button>
      </form>

      {notice && <p className="inline-notice" role="status">{notice}</p>}
      {saveError && <p className="inline-notice error" role="alert">{t('saveFailed')}</p>}

      <section className="advance-history" aria-labelledby="advance-history-heading">
        <h2 id="advance-history-heading">{t('advanceHistory')}</h2>
        {rows.length === 0 ? <p className="quiet-copy">{t('noAdvances')}</p> : <ul className="advance-list">
          {rows.map((record) => <li key={record.id} className={record.voidedAt ? 'advance-row voided' : 'advance-row'}>
            <div className="advance-row-main">
              <strong>₹{record.amount}</strong>
              <span>{formatDate(record.date)}</span>
              {record.note && <span className="advance-note">{record.note}</span>}
              {record.voidedAt && <span className="advance-state">{t('voided')}</span>}
            </div>
            {!record.voidedAt && (voidingId === record.id ? <div className="void-panel">
              <label className="field-label" htmlFor={`void-reason-${record.id}`}>{t('voidReason')}</label>
              <input id={`void-reason-${record.id}`} className="field-control" value={voidReason} onChange={(event) => setVoidReason(event.target.value)} maxLength={120} required />
              <div className="void-actions">
                <button className="secondary-button" type="button" disabled={saving || !voidReason.trim()} onClick={() => void confirmVoid(record)}>{t('confirmVoid')}</button>
                <button className="text-button" type="button" disabled={saving} onClick={() => { setVoidingId(null); setVoidReason('') }}>{t('cancel')}</button>
              </div>
            </div> : <button className="text-button void-trigger" type="button" onClick={() => { setVoidingId(record.id); setVoidReason('') }}>{t('voidAdvance')}</button>)}
          </li>)}
        </ul>}
      </section>
    </section>
  )
}
