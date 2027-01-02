import { fireEvent, render, screen } from '@testing-library/react'
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { createLedgerRepository, type LedgerRepository } from './data/ledgerRepository'

let databaseNumber = 0
const originalServiceWorkerDescriptor = Object.getOwnPropertyDescriptor(navigator, 'serviceWorker')
function repositoryFactory() {
  databaseNumber += 1
  const factory = new IDBFactory()
  const databaseName = `ghar-saathi-app-test-${databaseNumber}`
  let eventNumber = 0
  return () => createLedgerRepository({ factory, databaseName, createId: () => `event-${databaseNumber}-${++eventNumber}` })
}

beforeEach(() => {
  databaseNumber = 0
  localStorage.clear()
})

afterEach(() => {
  vi.unstubAllEnvs()
  if (originalServiceWorkerDescriptor) {
    Object.defineProperty(navigator, 'serviceWorker', originalServiceWorkerDescriptor)
  } else {
    Reflect.deleteProperty(navigator, 'serviceWorker')
  }
})

describe('Ghar Saathi maid setup', () => {
  it('shows the empty state, saves the first maid, and reports committed local storage', async () => {
    render(<App today="2027-01-31" repositoryFactory={repositoryFactory()} />)

    expect(await screen.findByRole('heading', { name: 'Set up your maid' })).toBeInTheDocument()
    expect(screen.getByText('Add one maid to get started. Your records stay on this device.')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('First name'), { target: { value: 'Asha' } })
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2027-01-01' } })
    fireEvent.change(screen.getByLabelText('Salary effective from'), { target: { value: '2027-01-01' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save maid details' }))

    expect(await screen.findByText('Saved on this device')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument()
    expect(screen.getByLabelText('First name')).toHaveValue('Asha')
  })

  it('shows a loading failure instead of claiming the local ledger opened', async () => {
    render(<App today="2027-01-31" repositoryFactory={async () => { throw new Error('not available') }} />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not open local records.')
  })

  it('shows the offline badge only after a service worker controls the page', async () => {
    vi.stubEnv('PROD', true)
    let controller: ServiceWorker | null = null
    const listeners = new Map<string, EventListener>()
    const serviceWorkers = {
      get controller() { return controller },
      register: vi.fn().mockResolvedValue({}),
      addEventListener: vi.fn((type: string, listener: EventListener) => listeners.set(type, listener)),
      removeEventListener: vi.fn((type: string) => listeners.delete(type)),
    } as unknown as ServiceWorkerContainer
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: serviceWorkers })

    render(<App today="2027-01-31" repositoryFactory={repositoryFactory()} />)
    await screen.findByRole('heading', { name: 'Set up your maid' })
    expect(serviceWorkers.register).toHaveBeenCalledWith('/service-worker.js', { scope: '/' })
    expect(screen.queryByText('Works offline')).not.toBeInTheDocument()

    controller = {} as ServiceWorker
    listeners.get('controllerchange')?.(new Event('controllerchange'))
    expect(await screen.findByText('Works offline')).toBeInTheDocument()
  })

  it('persists the selected language and theme when the app reloads', async () => {
    const openRepository = repositoryFactory()
    const firstRender = render(<App today="2027-01-31" repositoryFactory={openRepository} />)
    await screen.findByRole('heading', { name: 'Set up your maid' })
    fireEvent.click(screen.getByRole('button', { name: 'हि' }))
    fireEvent.click(screen.getByRole('button', { name: 'डार्क थीम' }))
    expect(firstRender.container.querySelector('.app-shell')).toHaveClass('dark')
    firstRender.unmount()

    const secondRender = render(<App today="2027-01-31" repositoryFactory={openRepository} />)
    expect(await screen.findByRole('heading', { name: 'मददगार की जानकारी' })).toBeInTheDocument()
    expect(secondRender.container.querySelector('.app-shell')).toHaveClass('dark')
    expect(screen.getByRole('button', { name: 'डार्क थीम' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('opens Attendance after loading an existing maid', async () => {
    const openRepository = repositoryFactory()
    const firstRender = render(<App today="2027-01-31" repositoryFactory={openRepository} />)
    await screen.findByRole('heading', { name: 'Set up your maid' })
    fireEvent.change(screen.getByLabelText('First name'), { target: { value: 'Asha' } })
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2027-01-01' } })
    fireEvent.change(screen.getByLabelText('Salary effective from'), { target: { value: '2027-01-01' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save maid details' }))
    await screen.findByText('Saved on this device')
    firstRender.unmount()

    render(<App today="2027-01-31" repositoryFactory={openRepository} />)
    expect(await screen.findByRole('heading', { name: 'Attendance' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Attendance' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('navigation', { name: 'Main navigation' }).querySelectorAll('button')).toHaveLength(4)
  })

  it('shows a save failure when an IndexedDB write rejects', async () => {
    const failingRepository = {
      listHelpers: async () => [],
      putHelperWithRate: async () => { throw new Error('quota exceeded') },
      close: () => undefined,
    } as unknown as LedgerRepository
    render(<App today="2027-01-31" repositoryFactory={async () => failingRepository} />)
    await screen.findByRole('heading', { name: 'Set up your maid' })
    fireEvent.change(screen.getByLabelText('First name'), { target: { value: 'Asha' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save maid details' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save.')
  })

  it('marks one calendar day in one tap and supports undo for mark today as usual', async () => {
    render(<App today="2027-01-05" repositoryFactory={repositoryFactory()} />)
    await screen.findByRole('heading', { name: 'Set up your maid' })
    fireEvent.change(screen.getByLabelText('First name'), { target: { value: 'Asha' } })
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2027-01-01' } })
    fireEvent.change(screen.getByLabelText('Salary effective from'), { target: { value: '2027-01-01' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save maid details' }))
    await screen.findByText('Saved on this device')
    fireEvent.click(screen.getByRole('button', { name: 'Attendance' }))

    fireEvent.click(await screen.findByRole('gridcell', { name: '04/01/2027, Unmarked' }))
    fireEvent.click(screen.getByRole('button', { name: 'Absent' }))
    expect(await screen.findByRole('gridcell', { name: '04/01/2027, Absent' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('button', { name: 'Absent' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Mark today as usual' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Today marked present.')
    expect(screen.getByRole('gridcell', { name: '05/01/2027, Present' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(await screen.findByRole('gridcell', { name: '05/01/2027, Unmarked' })).toBeInTheDocument()
  })

  it('confirms and undoes Present marks for only past unmarked workdays', async () => {
    render(<App today="2027-01-20" repositoryFactory={repositoryFactory()} />)
    await screen.findByRole('heading', { name: 'Set up your maid' })
    fireEvent.change(screen.getByLabelText('First name'), { target: { value: 'Asha' } })
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2027-01-01' } })
    fireEvent.change(screen.getByLabelText('Salary effective from'), { target: { value: '2027-01-01' } })
    for (const weekday of ['Mon', 'Wed', 'Thu', 'Fri', 'Sat']) fireEvent.click(screen.getByLabelText(weekday))
    fireEvent.click(screen.getByRole('button', { name: 'Save maid details' }))
    await screen.findByText('Saved on this device')
    fireEvent.click(screen.getByRole('button', { name: 'Attendance' }))

    fireEvent.click(screen.getByRole('button', { name: 'Mark remaining days Present' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent('3 past unmarked workdays')
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByRole('gridcell', { name: '05/01/2027, Unmarked' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Mark remaining days Present' }))
    fireEvent.click(screen.getByRole('button', { name: 'Mark 3 days Present' }))
    expect(await screen.findByRole('gridcell', { name: '05/01/2027, Present' })).toBeInTheDocument()
    expect(screen.getByRole('gridcell', { name: '12/01/2027, Present' })).toBeInTheDocument()
    expect(screen.getByRole('gridcell', { name: '19/01/2027, Present' })).toBeInTheDocument()
    expect(screen.getByRole('gridcell', { name: '26/01/2027, Unmarked' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(await screen.findByRole('gridcell', { name: '05/01/2027, Unmarked' })).toBeInTheDocument()
    expect(screen.getByRole('gridcell', { name: '12/01/2027, Unmarked' })).toBeInTheDocument()
    expect(screen.getByRole('gridcell', { name: '19/01/2027, Unmarked' })).toBeInTheDocument()
  })

  it('allows attendance through today but blocks future dates without saving them', async () => {
    const openRepository = repositoryFactory()
    render(<App today="2027-01-05" repositoryFactory={openRepository} />)
    await screen.findByRole('heading', { name: 'Set up your maid' })
    fireEvent.change(screen.getByLabelText('First name'), { target: { value: 'Asha' } })
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2027-01-01' } })
    fireEvent.change(screen.getByLabelText('Salary effective from'), { target: { value: '2027-01-01' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save maid details' }))
    await screen.findByText('Saved on this device')
    fireEvent.click(screen.getByRole('button', { name: 'Attendance' }))

    fireEvent.click(await screen.findByRole('gridcell', { name: '05/01/2027, Unmarked' }))
    expect(screen.getByRole('button', { name: 'Present' })).toBeEnabled()
    fireEvent.click(await screen.findByRole('gridcell', { name: '06/01/2027, Unmarked' }))
    expect(screen.getByRole('button', { name: 'Present' })).toBeDisabled()
    expect(screen.getByText('Attendance can be marked only through today.')).toBeInTheDocument()

    const verificationRepository = await openRepository()
    const savedHelper = (await verificationRepository.listHelpers())[0]
    expect(await verificationRepository.listAttendance(savedHelper.id)).toHaveLength(0)
    verificationRepository.close()
  })

  it('completes the maid flow, voids an advance, and shows the ₹5,306 bill breakdown', async () => {
    render(<App today="2027-02-01" repositoryFactory={repositoryFactory()} />)
    await screen.findByRole('heading', { name: 'Set up your maid' })
    fireEvent.change(screen.getByLabelText('First name'), { target: { value: 'Asha' } })
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2027-01-01' } })
    fireEvent.change(screen.getByLabelText('Salary effective from'), { target: { value: '2027-01-01' } })
    for (const weekday of ['Mon', 'Wed', 'Thu', 'Fri', 'Sat']) fireEvent.click(screen.getByLabelText(weekday))
    fireEvent.click(screen.getByRole('button', { name: 'Save maid details' }))
    await screen.findByText('Saved on this device')

    fireEvent.click(screen.getByRole('button', { name: 'Attendance' }))
    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }))
    for (const [date, status] of [
      ['05/01/2027', 'Absent'], ['12/01/2027', 'Absent'], ['19/01/2027', 'Absent'], ['26/01/2027', 'Present'],
    ]) {
      fireEvent.click(await screen.findByRole('gridcell', { name: `${date}, Unmarked` }))
      fireEvent.click(screen.getByRole('button', { name: status }))
      await screen.findByRole('gridcell', { name: `${date}, ${status}` })
    }

    fireEvent.click(screen.getByRole('button', { name: 'Advances' }))
    fireEvent.change(screen.getByLabelText('Advance amount (₹)'), { target: { value: '500' } })
    fireEvent.change(screen.getByLabelText('Advance date'), { target: { value: '2027-01-25' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add advance' }))
    expect(await screen.findByText('₹500')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Advance amount (₹)'), { target: { value: '100' } })
    fireEvent.change(screen.getByLabelText('Advance date'), { target: { value: '2027-01-25' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add advance' }))
    expect(await screen.findByText('₹100')).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'Void advance' })[1])
    fireEvent.change(screen.getByLabelText('Why is this advance being voided?'), { target: { value: 'Duplicate entry' } })
    fireEvent.click(screen.getByRole('button', { name: 'Confirm void' }))
    expect(await screen.findByText('Voided')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Month bill' }))
    expect(await screen.findAllByText('₹5,306')).toHaveLength(2)
    fireEvent.click(screen.getByText('Why this amount?'))
    expect(screen.getByText('Base salary for active dates')).toBeInTheDocument()
    expect(screen.getByText('Unpaid deductions')).toBeInTheDocument()
    expect(screen.getByText('Credit carried forward')).toBeInTheDocument()
  })
})
