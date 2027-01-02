import type { AttendanceRecord, AdvanceRecord, HelperProfile, SalaryRateRecord } from '../data/ledgerRepository'
import { calculateSelectedMonth } from '../domain/selectedMonthBilling'
import type { Language, MessageKey } from '../i18n'

type Translate = (key: MessageKey) => string

type BillScreenProps = {
  helper: HelperProfile
  month: string
  today: string
  onMonthChange: (month: string) => void
  rates: SalaryRateRecord[]
  attendance: AttendanceRecord[]
  advances: AdvanceRecord[]
  language: Language
  t: Translate
  onMissingDay: (date: string) => void
  formatDate: (date: string) => string
}

function shiftMonth(month: string, offset: number): string {
  const [year, monthNumber] = month.split('-').map(Number)
  const moved = new Date(Date.UTC(year, monthNumber - 1 + offset, 1))
  return `${moved.getUTCFullYear()}-${String(moved.getUTCMonth() + 1).padStart(2, '0')}`
}

function monthEnd(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number)
  return `${month}-${String(new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()).padStart(2, '0')}`
}

function formatExact(amount: { numerator: string; denominator: string }, language: Language): string {
  const numerator = BigInt(amount.numerator)
  const denominator = BigInt(amount.denominator)
  const formatted = new Intl.NumberFormat(language === 'hi' ? 'hi-IN' : 'en-IN').format(numerator)
  return denominator === 1n ? `₹${formatted}` : `₹${formatted} / ${denominator}`
}

function formatRupees(amount: number, language: Language): string {
  return new Intl.NumberFormat(language === 'hi' ? 'hi-IN' : 'en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(amount)
}

function dayAmount(amount: number): string {
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(1)
}

export default function BillScreen({ helper, month, today, onMonthChange, rates, attendance, advances, language, t, onMissingDay, formatDate }: BillScreenProps) {
  const state = calculateSelectedMonth(helper, month, rates, attendance, advances)
  const activeStart = month < helper.startDate.slice(0, 7) ? '' : month === helper.startDate.slice(0, 7) ? helper.startDate : `${month}-01`
  const activeEnd = helper.endDate && helper.endDate.slice(0, 7) === month ? helper.endDate : monthEnd(month)
  const relevantRates = rates.filter((rate) => rate.effectiveFrom <= activeEnd)
  const precedingRates = relevantRates.filter((rate) => rate.effectiveFrom < activeStart)
  const appliedRates = [...(precedingRates.length ? [precedingRates.at(-1)!] : []), ...relevantRates.filter((rate) => rate.effectiveFrom >= activeStart)]
  const monthTitle = new Intl.DateTimeFormat(language === 'hi' ? 'hi-IN' : 'en-GB', { month: 'long', year: 'numeric' })
    .format(new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 1))
  const monthOpen = month >= today.slice(0, 7)

  return (
    <section aria-labelledby="bill-heading">
      <p className="eyebrow">{t('bill')}</p>
      <h1 id="bill-heading">{t('billTitle')}</h1>
      <div className="bill-month-picker">
        <button className="icon-button" type="button" aria-label={t('previousMonth')} onClick={() => onMonthChange(shiftMonth(month, -1))}>‹</button>
        <label className="bill-month-label" htmlFor="bill-month">{monthTitle}</label>
        <button className="icon-button" type="button" aria-label={t('nextMonth')} onClick={() => onMonthChange(shiftMonth(month, 1))}>›</button>
      </div>
      <label className="field-label" htmlFor="bill-month">{t('selectMonth')}</label>
      <input id="bill-month" className="field-control" type="month" value={month} onChange={(event) => { if (event.target.value) onMonthChange(event.target.value) }} />

      {state.kind === 'inactive' && <p className="content-card" role="status">{t('inactiveMonth')}</p>}
      {state.kind === 'earlier-draft' && <section className="content-card" aria-live="polite">
        <p className="bill-status draft-status">{t('earlierMonthDraft')}</p>
        <h2>{new Intl.DateTimeFormat(language === 'hi' ? 'hi-IN' : 'en-GB', { month: 'long', year: 'numeric' })
          .format(new Date(Number(state.month.slice(0, 4)), Number(state.month.slice(5, 7)) - 1, 1))}</h2>
        <p className="quiet-copy">{t('missingDays')}</p>
        <ul className="missing-date-list">{state.missingDates.map((date) => <li key={date}>
          <button className="missing-date-button" type="button" onClick={() => onMissingDay(date)}>{formatDate(date)}</button>
        </li>)}</ul>
      </section>}
      {state.kind === 'result' && state.result.status === 'inactive' && <section className="content-card" role="status">
        <p>{t('inactiveMonth')}</p>
        <div className="bill-line"><span>{t('closingCredit')}</span><strong>{formatExact(state.result.closingCredit, language)}</strong></div>
      </section>}
      {state.kind === 'result' && state.result.status === 'draft' && <section className="content-card">
        <p className="bill-status draft-status">{t('draft')}</p>
        <p className="quiet-copy">{t('missingDays')}</p>
        <ul className="missing-date-list">{state.result.missingDates.map((date) => <li key={date}>
          <button className="missing-date-button" type="button" onClick={() => onMissingDay(date)}>{formatDate(date)}</button>
        </li>)}</ul>
      </section>}
      {state.kind === 'result' && state.result.status === 'complete' && <>
        <section className="bill-card bill-total" aria-live="polite">
          <p className={monthOpen ? 'bill-status draft-status' : 'bill-status complete-status'}>{monthOpen ? t('monthStillOpen') : t('billComplete')}</p>
          <span>{monthOpen ? t('currentDraftAmount') : t('finalAmount')}</span>
          <strong>{formatRupees(state.result.finalPayableRupees, language)}</strong>
        </section>
        <details className="bill-card breakdown-card">
          <summary>{t('whyAmount')}</summary>
          <div className="breakdown-content">
            <div className="bill-line"><span>{t('activeDays')}</span><strong>{state.result.activeDays} {t('days')}</strong></div>
            <div className="bill-line"><span>{t('activeRange')}</span><strong>{formatDate(activeStart)} – {formatDate(activeEnd)}</strong></div>
            <div className="breakdown-section">
              <h2>{t('ratesApplied')}</h2>
              <ul className="rate-period-list">{appliedRates.map((rate) => <li key={rate.id}>
                <span>{formatDate(rate.effectiveFrom)}</span><strong>₹{rate.monthlySalary} / {t('month')}</strong>
              </li>)}</ul>
            </div>
            <div className="bill-line"><span>{t('baseSalary')}</span><strong>{formatExact(state.result.baseSalary, language)}</strong></div>
            <div className="breakdown-section">
              <h2>{t('leaveBreakdown')}</h2>
              {state.result.leaveAllocations.length === 0 ? <p className="quiet-copy">{t('noAbsences')}</p> : <ul className="leave-list">
                {state.result.leaveAllocations.map((allocation) => <li key={allocation.date}>
                  <strong>{formatDate(allocation.date)}</strong>
                  <span>{t('absenceDays')}: {dayAmount(allocation.absenceDays)}</span>
                  <span>{t('paidLeaveUsed')}: {dayAmount(allocation.paidLeaveDays)}</span>
                  <span>{t('unpaidDays')}: {dayAmount(allocation.unpaidDays)}</span>
                </li>)}
              </ul>}
            </div>
            <div className="bill-line"><span>{t('paidLeaveUsed')}</span><strong>{dayAmount(state.result.paidLeaveUsed)} {t('days')}</strong></div>
            <div className="bill-line"><span>{t('unpaidDays')}</span><strong>{dayAmount(state.result.unpaidAbsenceDays)} {t('days')}</strong></div>
            <div className="bill-line"><span>{t('deductions')}</span><strong>− {formatExact(state.result.unpaidDeductions, language)}</strong></div>
            <div className="bill-line"><span>{t('serviceAmount')}</span><strong>{formatExact(state.result.serviceAmount, language)}</strong></div>
            <div className="bill-line"><span>{t('advancesTotal')}</span><strong>− {formatExact(state.result.advances, language)}</strong></div>
            <div className="bill-line"><span>{t('openingCredit')}</span><strong>− {formatExact(state.result.openingCredit, language)}</strong></div>
            <div className="bill-line"><span>{t('rawPayable')}</span><strong>{formatExact(state.result.rawPayable, language)}</strong></div>
            <div className="bill-line bill-line-final"><span>{monthOpen ? t('currentDraftAmount') : t('finalAmount')}</span><strong>{formatRupees(state.result.finalPayableRupees, language)}</strong></div>
            <div className="bill-line"><span>{t('closingCredit')}</span><strong>{formatExact(state.result.closingCredit, language)}</strong></div>
            <p className="rounding-note">{t('roundedAtEnd')}</p>
          </div>
        </details>
      </>}
    </section>
  )
}
