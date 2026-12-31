import { fireEvent, render, screen } from '@testing-library/react'
import { IDBFactory } from 'fake-indexeddb'
import { beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { createLedgerRepository, type LedgerRepository } from './data/ledgerRepository'

let databaseNumber = 0
function repositoryFactory() {
  databaseNumber += 1
  const factory = new IDBFactory()
  const databaseName = `ghar-saathi-app-test-${databaseNumber}`
  let eventNumber = 0
  return () => createLedgerRepository({ factory, databaseName, createId: () => `event-${databaseNumber}-${++eventNumber}` })
}

beforeEach(() => { databaseNumber = 0 })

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
})
