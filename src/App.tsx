import { useEffect, useMemo, useState } from 'react'
import { createLedgerRepository, type HelperProfile, type LedgerRepository, type SalaryRateRecord } from './data/ledgerRepository'
import { message, type Language } from './i18n'

type Screen = 'maid' | 'attendance' | 'advances' | 'bill'
type AppProps = { today?: string; repositoryFactory?: () => Promise<LedgerRepository> }

const WEEKDAYS = [
  { value: 1, key: 'monday' }, { value: 2, key: 'tuesday' }, { value: 3, key: 'wednesday' },
  { value: 4, key: 'thursday' }, { value: 5, key: 'friday' }, { value: 6, key: 'saturday' },
  { value: 7, key: 'sunday' },
] as const

const openRepository = () => createLedgerRepository()

function localToday(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function money(value: string): number {
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? number : 0
}

function App({ today = localToday(), repositoryFactory = openRepository }: AppProps) {
  const [repository, setRepository] = useState<LedgerRepository | null>(null)
  const [helper, setHelper] = useState<HelperProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [notice, setNotice] = useState('')
  const [language, setLanguage] = useState<Language>('en')
  const [dark, setDark] = useState(false)
  const [screen, setScreen] = useState<Screen>('maid')
  const [firstName, setFirstName] = useState('')
  const [startDate, setStartDate] = useState(today)
  const [endDate, setEndDate] = useState('')
  const [serviceWeekdays, setServiceWeekdays] = useState<number[]>([1, 2, 3, 4, 5, 6])
  const [monthlySalary, setMonthlySalary] = useState('6000')
  const [effectiveFrom, setEffectiveFrom] = useState(today)
  const [paidLeave, setPaidLeave] = useState('2')

  const t = (key: Parameters<typeof message>[1]) => message(language, key)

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
          const [loadedRates] = await Promise.all([opened.listSalaryRates(loadedHelper.id)])
          if (!live) return
          setHelper(loadedHelper)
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
      await repository.putHelperWithRate(profile, rate)
      setHelper(profile)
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
            <span className="offline-pill"><span className="status-dot" />{t('offline')}</span>
            <div className="segmented" aria-label={t('language')}>
              <button type="button" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>EN</button>
              <button type="button" aria-pressed={language === 'hi'} onClick={() => setLanguage('hi')}>हि</button>
            </div>
            <button type="button" className="icon-button" aria-pressed={dark} aria-label={t('theme')} onClick={() => setDark((value) => !value)}>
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
            </section>
          )}
          {screen !== 'maid' && helper && (
            <section aria-live="polite"><p className="eyebrow">{t(screen)}</p><h1>{t(screen)}</h1>
              <p className="intro-copy">{t('setupIntro')}</p></section>
          )}
        </main>
        <footer className="app-footer"><span>One record both sides can check.</span><span>INR · DD/MM/YYYY</span></footer>
      </div>
    </div>
  )
}

export default App
