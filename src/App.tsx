import { useEffect, useMemo, useState } from 'react'
import {
  type AdvanceRecord,
  createLedgerRepository,
  type AttendanceRecord,
  type HelperProfile,
  type LedgerRepository,
  type SalaryRateRecord,
} from './data/ledgerRepository'
import { message, type Language } from './i18n'
import { connectOfflineStatus } from './offline'
import AdvancesScreen from './screens/AdvancesScreen'
import BillScreen from './screens/BillScreen'

type Screen = 'maid' | 'attendance' | 'advances' | 'bill'
type AppProps = { today?: string; repositoryFactory?: () => Promise<LedgerRepository> }
type AttendanceUndo = { entries: AttendanceRecord[] }

const WEEKDAYS = [
  { value: 1, key: 'monday' }, { value: 2, key: 'tuesday' }, { value: 3, key: 'wednesday' },
  { value: 4, key: 'thursday' }, { value: 5, key: 'friday' }, { value: 6, key: 'saturday' },
  { value: 7, key: 'sunday' },
] as const

const openRepository = () => createLedgerRepository()
const UI_PREFERENCES_KEY = 'ghar-saathi-ui-preferences'
type UiPreferences = { language: Language; dark: boolean }

function readUiPreferences(): UiPreferences {
  try {
    const stored = window.localStorage.getItem(UI_PREFERENCES_KEY)
    if (!stored) return { language: 'en', dark: false }
    const value: unknown = JSON.parse(stored)
    if (typeof value !== 'object' || value === null) return { language: 'en', dark: false }
    const preferences = value as Record<string, unknown>
    return { language: preferences.language === 'hi' ? 'hi' : 'en', dark: preferences.dark === true }
  } catch {
    return { language: 'en', dark: false }
  }
}

function writeUiPreferences(preferences: UiPreferences): boolean {
  try {
    window.localStorage.setItem(UI_PREFERENCES_KEY, JSON.stringify(preferences))
    return true
  } catch {
    return false
  }
}

function localToday(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function monthDates(month: string): string[] {
  const [year, monthNumber] = month.split('-').map(Number)
  const count = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
  return Array.from({ length: count }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`)
}

function dateWeekday(date: string): number {
  return new Date(`${date}T00:00:00.000Z`).getUTCDay() || 7
}

function shiftMonth(month: string, offset: number): string {
  const [year, monthNumber] = month.split('-').map(Number)
  const moved = new Date(Date.UTC(year, monthNumber - 1 + offset, 1))
  return `${moved.getUTCFullYear()}-${String(moved.getUTCMonth() + 1).padStart(2, '0')}`
}

function formatDate(date: string, language: Language): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Intl.DateTimeFormat(language === 'hi' ? 'hi-IN' : 'en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
    .format(new Date(year, month - 1, day))
}

function money(value: string): number {
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? number : 0
}

function App({ today = localToday(), repositoryFactory = openRepository }: AppProps) {
  const [repository, setRepository] = useState<LedgerRepository | null>(null)
  const [helper, setHelper] = useState<HelperProfile | null>(null)
  const [rates, setRates] = useState<SalaryRateRecord[]>([])
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([])
  const [advances, setAdvances] = useState<AdvanceRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [notice, setNotice] = useState('')
  const [preferences, setPreferences] = useState<UiPreferences>(readUiPreferences)
  const [preferenceError, setPreferenceError] = useState(false)
  const [offlineReady, setOfflineReady] = useState(false)
  const { language, dark } = preferences
  const [screen, setScreen] = useState<Screen>('maid')
  const [firstName, setFirstName] = useState('')
  const [startDate, setStartDate] = useState(today)
  const [endDate, setEndDate] = useState('')
  const [serviceWeekdays, setServiceWeekdays] = useState<number[]>([1, 2, 3, 4, 5, 6])
  const [monthlySalary, setMonthlySalary] = useState('6000')
  const [effectiveFrom, setEffectiveFrom] = useState(today)
  const [paidLeave, setPaidLeave] = useState('2')
  const [selectedMonth, setSelectedMonth] = useState(today.slice(0, 7))
  const [selectedDate, setSelectedDate] = useState(today)
  const [attendanceUndo, setAttendanceUndo] = useState<AttendanceUndo | null>(null)
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false)

  const t = (key: Parameters<typeof message>[1]) => message(language, key)

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    return connectOfflineStatus(navigator.serviceWorker, setOfflineReady)
  }, [])

  function updatePreferences(next: UiPreferences) {
    if (!writeUiPreferences(next)) {
      setPreferenceError(true)
      return
    }
    setPreferences(next)
    setPreferenceError(false)
  }

  useEffect(() => {
    let live = true
    let activeRepository: LedgerRepository | null = null
    const load = async () => {
      try {
        const opened = await repositoryFactory()
        activeRepository = opened
        if (!live) { opened.close(); return }
        setRepository(opened)
        const profiles = await opened.listHelpers()
        const loadedHelper = profiles[0] ?? null
        if (loadedHelper) {
          const [loadedRates, loadedAttendance, loadedAdvances] = await Promise.all([
            opened.listSalaryRates(loadedHelper.id),
            opened.listAttendance(loadedHelper.id),
            opened.listAdvances(loadedHelper.id),
          ])
          if (!live) return
          setHelper(loadedHelper)
          setScreen('attendance')
          setRates(loadedRates)
          setAttendance(loadedAttendance)
          setAdvances(loadedAdvances)
          setFirstName(loadedHelper.name)
          setStartDate(loadedHelper.startDate)
          setEndDate(loadedHelper.endDate ?? '')
          setServiceWeekdays(loadedHelper.serviceWeekdays)
          setPaidLeave(String(loadedHelper.paidLeaveAllowanceDays))
          const currentRate = [...loadedRates].reverse().find((rate) => rate.effectiveFrom <= today) ?? loadedRates.at(-1)
          if (currentRate) {
            setMonthlySalary(currentRate.monthlySalary)
            setEffectiveFrom(currentRate.effectiveFrom)
          }
        }
        setLoading(false)
      } catch {
        if (live) {
          setLoadError(true)
          setLoading(false)
        }
      }
    }
    void load()
    return () => {
      live = false
      activeRepository?.close()
    }
  }, [repositoryFactory, today])

  const enabledNavigation = useMemo(() => [
    { id: 'maid' as const, key: 'maid' as const },
    { id: 'attendance' as const, key: 'attendance' as const },
    { id: 'advances' as const, key: 'advances' as const },
    { id: 'bill' as const, key: 'bill' as const },
  ], [])

  async function saveMaid(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaveError(false)
    setNotice('')
    const salaryNumber = money(monthlySalary)
    const leaveNumber = Number(paidLeave)
    if (!firstName.trim() || salaryNumber <= 0 || !Number.isFinite(leaveNumber) || leaveNumber < 0 || !Number.isInteger(leaveNumber * 2)) {
      setNotice(t('required'))
      return
    }
    if (serviceWeekdays.length === 0) {
      setNotice(t('chooseAtLeastOneDay'))
      return
    }
    if (endDate && endDate < startDate) {
      setNotice(t('endBeforeStart'))
      return
    }
    if (!repository) { setSaveError(true); return }

    setLoading(true)
    try {
      const now = new Date().toISOString()
      const profile: HelperProfile = {
        id: helper?.id ?? 'maid-main',
        name: firstName.trim(),
        type: 'attendance',
        startDate,
        ...(endDate ? { endDate } : {}),
        serviceWeekdays: [...serviceWeekdays].sort(),
        paidLeaveAllowanceDays: leaveNumber,
        createdAt: helper?.createdAt ?? now,
        updatedAt: now,
      }
      const rate: SalaryRateRecord = {
        id: `${profile.id}:${effectiveFrom}`,
        helperId: profile.id,
        effectiveFrom,
        monthlySalary: monthlySalary.trim(),
        createdAt: now,
      }
      const proposedRates = [...rates.filter((item) => item.id !== rate.id), rate]
      if (!proposedRates.some((item) => item.effectiveFrom <= startDate)) {
        setNotice(t('rateBeforeStart'))
        setLoading(false)
        return
      }
      await repository.putHelperWithRate(profile, rate)
      setHelper(profile)
      setRates((current) => [...current.filter((item) => item.id !== rate.id), rate].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom)))
      setNotice(t('saved'))
    } catch {
      setSaveError(true)
    } finally {
      setLoading(false)
    }
  }

  function toggleWeekday(value: number) {
    setServiceWeekdays((current) => current.includes(value)
      ? current.filter((day) => day !== value)
      : [...current, value])
  }

  function isActiveDate(date: string): boolean {
    return Boolean(helper && date >= helper.startDate && (!helper.endDate || date <= helper.endDate))
  }

  function isExpectedDate(date: string): boolean {
    return Boolean(helper && isActiveDate(date) && helper.serviceWeekdays.includes(dateWeekday(date)))
  }

  function attendanceFor(date: string): AttendanceRecord | undefined {
    return attendance.find((record) => record.helperId === helper?.id && record.date === date)
  }

  async function setDayStatus(date: string, status: AttendanceRecord['status']) {
    if (date > today) {
      setNotice(t('futureAttendanceDisabled'))
      return
    }
    if (!repository || !helper || !isExpectedDate(date)) return
    setSaveError(false)
    setNotice('')
    const record: AttendanceRecord = {
      id: `${helper.id}:${date}`,
      helperId: helper.id,
      date,
      status,
      updatedAt: new Date().toISOString(),
    }
    try {
      await repository.putAttendance(record)
      setAttendance((current) => [...current.filter((item) => item.id !== record.id), record].sort((a, b) => a.date.localeCompare(b.date)))
      setAttendanceUndo(null)
    } catch {
      setSaveError(true)
    }
  }

  async function markTodayAsUsual() {
    if (!repository || !helper || !isExpectedDate(today) || attendanceFor(today)) {
      setNotice(t('noUsual'))
      return
    }
    const record: AttendanceRecord = {
      id: `${helper.id}:${today}`,
      helperId: helper.id,
      date: today,
      status: 'present',
      updatedAt: new Date().toISOString(),
    }
    try {
      await repository.putAttendance(record)
      setAttendance((current) => [...current, record].sort((a, b) => a.date.localeCompare(b.date)))
      setAttendanceUndo({ entries: [record] })
      setNotice(t('markedToday'))
    } catch {
      setSaveError(true)
    }
  }

  async function undoMarkToday() {
    if (!repository || !attendanceUndo) return
    try {
      const deletedIds = await repository.deleteAttendanceBatchIfCurrent(attendanceUndo.entries, 'Undo attendance action')
      if (deletedIds.length) {
        const deleted = new Set(deletedIds)
        setAttendance((current) => current.filter((record) => !deleted.has(record.id)))
      }
      setAttendanceUndo(null)
      setNotice(deletedIds.length === attendanceUndo.entries.length ? t('undone') : deletedIds.length ? t('partlyUndone') : t('undoUnavailable'))
    } catch {
      setSaveError(true)
    }
  }

  function remainingPastDates(): string[] {
    if (!helper) return []
    return monthDates(selectedMonth).filter((date) => date < today && isExpectedDate(date) && !attendanceFor(date))
  }

  function requestMarkRemainingPresent() {
    setNotice('')
    if (remainingPastDates().length === 0) {
      setNotice(t('noRemainingDays'))
      return
    }
    setBulkConfirmOpen(true)
  }

  async function markRemainingPresent() {
    if (!repository || !helper) return
    const dates = remainingPastDates()
    if (dates.length === 0) {
      setBulkConfirmOpen(false)
      setNotice(t('noRemainingDays'))
      return
    }
    const updatedAt = new Date().toISOString()
    const records = dates.map((date): AttendanceRecord => ({
      id: `${helper.id}:${date}`,
      helperId: helper.id,
      date,
      status: 'present',
      updatedAt,
    }))
    setSaveError(false)
    try {
      await repository.putAttendanceBatch(records)
      setAttendance((current) => [...current, ...records].sort((a, b) => a.date.localeCompare(b.date)))
      setAttendanceUndo({ entries: records })
      setBulkConfirmOpen(false)
      setNotice(t('remainingMarked').replace('{count}', String(records.length)))
    } catch {
      setSaveError(true)
    }
  }

  async function addAdvance(amountValue: string, date: string, note: string): Promise<boolean> {
    if (!repository || !helper || money(amountValue) <= 0 || !date) { setNotice(t('required')); return false }
    if (date < helper.startDate || (helper.endDate && date > helper.endDate)) { setNotice(t('advanceDateOutsideRange')); return false }
    const record: AdvanceRecord = {
      id: `advance:${helper.id}:${crypto.randomUUID()}`,
      helperId: helper.id,
      date,
      amount: amountValue.trim(),
      ...(note.trim() ? { note: note.trim() } : {}),
      updatedAt: new Date().toISOString(),
    }
    setSaveError(false)
    setNotice('')
    try {
      await repository.putAdvance(record)
      setAdvances((current) => [...current, record].sort((a, b) => a.date.localeCompare(b.date)))
      setNotice(t('saved'))
      return true
    } catch {
      setSaveError(true)
      return false
    }
  }

  async function voidAdvance(record: AdvanceRecord, reason: string): Promise<boolean> {
    if (!repository || !helper || record.voidedAt || !reason.trim()) return false
    const updated: AdvanceRecord = { ...record, voidedAt: new Date().toISOString(), voidReason: reason.trim(), updatedAt: new Date().toISOString() }
    setSaveError(false)
    setNotice('')
    try {
      await repository.putAdvance(updated)
      setAdvances((current) => current.map((item) => item.id === record.id ? updated : item))
      setNotice(t('saved'))
      return true
    } catch {
      setSaveError(true)
      return false
    }
  }

  if (loading && !repository) {
    return <main className={`app-shell ${dark ? 'dark' : ''}`}><p className="status-card" role="status">{t('loading')}</p></main>
  }
  if (loadError) {
    return <main className={`app-shell ${dark ? 'dark' : ''}`}><p className="status-card error" role="alert">{t('loadingFailed')}</p></main>
  }

  return (
    <div className={`app-shell ${dark ? 'dark' : ''}`}>
      <div className="app-frame">
        <header className="topbar">
          <div className="brand"><span className="brand-mark" aria-hidden="true">G</span><span>{t('brand')}</span></div>
          <div className="top-actions">
            {offlineReady && <span className="offline-pill" aria-label={t('offline')}><span className="status-dot" aria-hidden="true" /><span className="offline-pill-label">{t('offline')}</span></span>}
            <div className="segmented" aria-label={t('language')}>
              <button type="button" aria-pressed={language === 'en'} onClick={() => updatePreferences({ ...preferences, language: 'en' })}>EN</button>
              <button type="button" aria-pressed={language === 'hi'} onClick={() => updatePreferences({ ...preferences, language: 'hi' })}>हि</button>
            </div>
            <button type="button" className="icon-button" aria-pressed={dark} aria-label={t('theme')} onClick={() => updatePreferences({ ...preferences, dark: !dark })}>
              {dark ? '☀' : '☾'}
            </button>
          </div>
        </header>

        {helper && (
          <nav className="main-nav" aria-label="Main navigation">
            {enabledNavigation.map((item) => (
              <button key={item.id} type="button" className={screen === item.id ? 'nav-item selected' : 'nav-item'}
                aria-current={screen === item.id ? 'page' : undefined} onClick={() => setScreen(item.id)}>
                {t(item.key)}
              </button>
            ))}
          </nav>
        )}

        <main className="main-content">
          {preferenceError && <p className="inline-notice error" role="alert">{t('settingsSaveFailed')}</p>}
          {screen === 'maid' && (
            <section aria-labelledby="maid-heading">
              <p className="eyebrow">{t('maid')}</p>
              <h1 id="maid-heading">{helper ? t('editTitle') : t('setupTitle')}</h1>
              {!helper && <p className="intro-copy">{t('emptyMaid')}</p>}
              {helper && <p className="intro-copy">{t('setupIntro')}</p>}
              <form className="form-card" onSubmit={(event) => void saveMaid(event)}>
                {!helper && <p className="form-intro">{t('setupIntro')}</p>}
                <label className="field-label" htmlFor="first-name">{t('firstName')}</label>
                <input id="first-name" className="field-control" autoComplete="given-name" value={firstName}
                  onChange={(event) => setFirstName(event.target.value)} required maxLength={40} />

                <div className="field-grid">
                  <div><label className="field-label" htmlFor="start-date">{t('startDate')}</label>
                    <input id="start-date" className="field-control" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required /></div>
                  <div><label className="field-label" htmlFor="end-date">{t('endDate')}</label>
                    <input id="end-date" className="field-control" type="date" value={endDate} min={startDate || undefined} onChange={(event) => setEndDate(event.target.value)} /></div>
                </div>

                <fieldset className="weekday-fieldset">
                  <legend className="field-label">{t('weekdays')}</legend>
                  <div className="weekday-grid">
                    {WEEKDAYS.map((day) => (
                      <label key={day.value} className={serviceWeekdays.includes(day.value) ? 'weekday-option chosen' : 'weekday-option'}>
                        <input type="checkbox" checked={serviceWeekdays.includes(day.value)} onChange={() => toggleWeekday(day.value)} />
                        <span>{t(day.key)}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="field-grid">
                  <div><label className="field-label" htmlFor="monthly-salary">{t('monthlySalary')}</label>
                    <input id="monthly-salary" className="field-control" inputMode="decimal" type="number" min="0.01" step="0.01" value={monthlySalary} onChange={(event) => setMonthlySalary(event.target.value)} required /></div>
                  <div><label className="field-label" htmlFor="effective-from">{t('rateDate')}</label>
                    <input id="effective-from" className="field-control" type="date" value={effectiveFrom} onChange={(event) => setEffectiveFrom(event.target.value)} required /></div>
                </div>
                <div className="field-narrow"><label className="field-label" htmlFor="paid-leave">{t('paidLeave')}</label>
                  <input id="paid-leave" className="field-control" inputMode="decimal" type="number" min="0" step="0.5" value={paidLeave} onChange={(event) => setPaidLeave(event.target.value)} /></div>

                {notice && <p className="inline-notice" role="status">{notice}</p>}
                {saveError && <p className="inline-notice error" role="alert">{t('saveFailed')}</p>}
                <button className="primary-button" type="submit" disabled={loading}>{loading ? t('saving') : t('save')}</button>
              </form>
              {helper && rates.length > 0 && <section className="rate-history" aria-label="Salary history">
                <h2>{language === 'hi' ? 'तनख़्वाह का इतिहास' : 'Salary history'}</h2>
                <ul>{rates.map((rate) => <li key={rate.id}><strong>₹{rate.monthlySalary}</strong><span>{formatDate(rate.effectiveFrom, language)}</span></li>)}</ul>
              </section>}
            </section>
          )}
          {screen === 'attendance' && helper && (
            <section aria-labelledby="attendance-heading">
              <p className="eyebrow">{t('attendance')}</p>
              <div className="section-heading-row"><h1 id="attendance-heading">{t('attendance')}</h1>
                <button className="secondary-button" type="button" onClick={() => void markTodayAsUsual()}>{t('usualToday')}</button></div>
              <div className="bulk-action-row">
                <button className="secondary-button" type="button" onClick={requestMarkRemainingPresent}>{t('markRemainingDays')}</button>
              </div>
              {bulkConfirmOpen && <div className="confirm-backdrop">
                <section className="confirm-card" role="alertdialog" aria-modal="true" aria-labelledby="bulk-confirm-title" aria-describedby="bulk-confirm-description">
                  <h2 id="bulk-confirm-title">{t('confirmRemainingTitle')}</h2>
                  <p id="bulk-confirm-description">{t('confirmRemainingDescription').replace('{count}', String(remainingPastDates().length))}</p>
                  <div className="confirm-actions">
                  <button autoFocus className="primary-button" type="button" onClick={() => void markRemainingPresent()}>{t('confirmRemainingButton').replace('{count}', String(remainingPastDates().length))}</button>
                    <button className="secondary-button" type="button" onClick={() => setBulkConfirmOpen(false)}>{t('cancel')}</button>
                  </div>
                </section>
              </div>}
              <div className="month-toolbar">
                <button className="icon-button" type="button" aria-label={t('previousMonth')} onClick={() => { const month = shiftMonth(selectedMonth, -1); setSelectedMonth(month); setSelectedDate(`${month}-01`) }}>‹</button>
                <strong>{new Intl.DateTimeFormat(language === 'hi' ? 'hi-IN' : 'en-GB', { month: 'long', year: 'numeric' }).format(new Date(Number(selectedMonth.slice(0, 4)), Number(selectedMonth.slice(5, 7)) - 1, 1))}</strong>
                <button className="icon-button" type="button" aria-label={t('nextMonth')} onClick={() => { const month = shiftMonth(selectedMonth, 1); setSelectedMonth(month); setSelectedDate(`${month}-01`) }}>›</button>
              </div>
              <div className="calendar-weekdays" aria-hidden="true">{WEEKDAYS.map((day) => <span key={day.value}>{t(day.key)}</span>)}</div>
              <div className="calendar-grid" role="grid" aria-label={t('attendance')}>
                {Array.from({ length: dateWeekday(`${selectedMonth}-01`) - 1 }, (_, index) => <span key={`blank-${index}`} aria-hidden="true" />)}
                {monthDates(selectedMonth).map((date) => {
                  const record = attendanceFor(date)
                  const expected = isExpectedDate(date)
                  const label = record ? t(record.status === 'present' ? 'present' : record.status === 'absent' ? 'absent' : 'halfDay') : expected ? t('unmarked') : ''
                  const mark = record ? (record.status === 'present' ? '✓' : record.status === 'absent' ? '−' : '½') : expected ? '·' : ''
                  return <button key={date} type="button" role="gridcell" aria-selected={selectedDate === date}
                    aria-label={`${formatDate(date, language)}${label ? `, ${label}` : ''}${expected ? '' : `, ${t('notExpected')}`}`}
                    className={`calendar-day ${record ? `marked ${record.status}` : ''} ${expected ? 'expected' : 'not-expected'} ${selectedDate === date ? 'selected' : ''}`}
                    onClick={() => setSelectedDate(date)}>
                    <span className="calendar-day-number">{Number(date.slice(-2))}</span>
                    {expected && <span className="calendar-day-status" aria-hidden="true">{mark}</span>}
                  </button>
                })}
              </div>
              <section className="selected-day-card" aria-labelledby="selected-day-heading">
                <h2 id="selected-day-heading">{formatDate(selectedDate, language)}</h2>
                {isExpectedDate(selectedDate) ? <div className="status-actions">
                  {(['present', 'absent', 'half-day'] as const).map((status) => <button key={status} type="button"
                    className={attendanceFor(selectedDate)?.status === status ? 'status-button active' : 'status-button'}
                    disabled={selectedDate > today} aria-pressed={attendanceFor(selectedDate)?.status === status}
                    onClick={() => void setDayStatus(selectedDate, status)}>{t(status === 'half-day' ? 'halfDay' : status)}</button>)}
                </div> : <p className="quiet-copy">{t('notExpected')}</p>}
                {isExpectedDate(selectedDate) && selectedDate > today && <p className="quiet-copy" role="status">{t('futureAttendanceDisabled')}</p>}
                {notice && <p className="inline-notice" role="status">{notice}</p>}
                {saveError && <p className="inline-notice error" role="alert">{t('saveFailed')}</p>}
                {attendanceUndo && <button className="text-button" type="button" onClick={() => void undoMarkToday()}>{t('undo')}</button>}
              </section>
            </section>
          )}
          {screen === 'advances' && helper && <AdvancesScreen helper={helper} advances={advances} today={today} onAdd={addAdvance} onVoid={voidAdvance} t={t} notice={notice} saveError={saveError} formatDate={(date) => formatDate(date, language)} />}
          {screen === 'bill' && helper && <BillScreen helper={helper} month={selectedMonth} today={today} onMonthChange={setSelectedMonth}
            rates={rates} attendance={attendance} advances={advances} language={language} t={t}
            formatDate={(date) => formatDate(date, language)}
            onMissingDay={(date) => { setSelectedMonth(date.slice(0, 7)); setSelectedDate(date); setScreen('attendance') }} />}
        </main>
        <footer className="app-footer"><span>One record both sides can check.</span><span>INR · DD/MM/YYYY</span></footer>
      </div>
    </div>
  )
}

export default App
