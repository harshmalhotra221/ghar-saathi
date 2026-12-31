import { IDBFactory } from 'fake-indexeddb'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  createLedgerRepository,
  LEDGER_DATABASE_VERSION,
  openLedgerDatabase,
  type HelperProfile,
} from './ledgerRepository'

let factory: IDBFactory
let databaseName: string
let databaseNumber = 0
let auditNumber = 0

function repository(options: { createId?: () => string } = {}) {
  return createLedgerRepository({
    factory,
    databaseName,
    now: () => '2026-12-31T12:00:00.000Z',
    createId: options.createId ?? (() => `audit-${++auditNumber}`),
  })
}

function helper(overrides: Partial<HelperProfile> = {}): HelperProfile {
  return {
    id: 'helper-ada',
    name: 'Ada',
    type: 'attendance',
    startDate: '2026-12-01',
    serviceWeekdays: [1, 2, 3, 4, 5, 6],
    paidLeaveAllowanceDays: 2,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  }
}

beforeEach(() => {
  databaseNumber += 1
  factory = new IDBFactory()
  databaseName = `ghar-saathi-test-${databaseNumber}`
  auditNumber = 0
})

describe('LedgerRepository', () => {
  it('creates the versioned schema and indexes on first open', async () => {
    const ledger = await repository()
    try {
      const database = await openLedgerDatabase(factory, databaseName)
      expect(database.version).toBe(LEDGER_DATABASE_VERSION)
      expect(Array.from(database.objectStoreNames).sort()).toEqual([
        'advances', 'attendance', 'auditEvents', 'helpers', 'salaryRates',
      ])
      const attendanceIndexes = Array.from(database.transaction('attendance').objectStore('attendance').indexNames)
      expect(attendanceIndexes).toEqual(['by-helper', 'by-helper-date'])
      database.close()
    } finally {
      ledger.close()
    }
  })

  it('persists a helper and ledger entries across repository reopen', async () => {
    const first = await repository()
    await first.putHelper(helper())
    await first.putSalaryRate({
      id: 'rate-ada-2026-12', helperId: 'helper-ada', effectiveFrom: '2026-12-01',
      monthlySalary: '6000', createdAt: '2026-12-01T00:00:00.000Z',
    })
    await first.putAttendance({
      id: 'helper-ada:2026-12-31', helperId: 'helper-ada', date: '2026-12-31',
      status: 'half-day', note: 'Made-up fixture', updatedAt: '2026-12-31T12:00:00.000Z',
    })
    await first.putAdvance({
      id: 'advance-ada-1', helperId: 'helper-ada', date: '2026-12-15', amount: '500',
      updatedAt: '2026-12-31T12:00:00.000Z',
    })
    first.close()

    const reopened = await repository()
    try {
      await expect(reopened.getHelper('helper-ada')).resolves.toEqual(helper())
      await expect(reopened.listSalaryRates('helper-ada')).resolves.toMatchObject([{ monthlySalary: '6000' }])
      await expect(reopened.listAttendance('helper-ada', '2026-12-01', '2026-12-31')).resolves.toMatchObject([
        { date: '2026-12-31', status: 'half-day', note: 'Made-up fixture' },
      ])
      await expect(reopened.listAdvances('helper-ada')).resolves.toMatchObject([{ amount: '500' }])
    } finally {
      reopened.close()
    }
  })

  it('keeps audit changes with the corresponding record update', async () => {
    let sequence = 0
    const ledger = await repository({ createId: () => `event-${++sequence}` })
    try {
      await ledger.putHelper(helper())
      await ledger.putAttendance({
        id: 'helper-ada:2026-12-31', helperId: 'helper-ada', date: '2026-12-31',
        status: 'present', updatedAt: '2026-12-31T12:00:00.000Z',
      })
      await ledger.putAttendance({
        id: 'helper-ada:2026-12-31', helperId: 'helper-ada', date: '2026-12-31',
        status: 'absent', note: 'Correction', updatedAt: '2026-12-31T13:00:00.000Z',
      })

      const history = await ledger.listAuditEvents('helper-ada')
      expect(history).toHaveLength(3)
      expect(history[2]).toMatchObject({ operation: 'updated', entityType: 'attendance' })
      expect(history[2].before).toMatchObject({ status: 'present' })
      expect(history[2].after).toMatchObject({ status: 'absent', note: 'Correction' })
    } finally {
      ledger.close()
    }
  })

  it('writes a batch together and undo removes only generated marks that were not edited', async () => {
    const ledger = await repository()
    const records = ['2026-12-29', '2026-12-30', '2026-12-31'].map((date): import('./ledgerRepository').AttendanceRecord => ({
      id: `helper-ada:${date}`, helperId: 'helper-ada', date, status: 'present', updatedAt: '2026-12-31T12:00:00.000Z',
    }))
    try {
      await ledger.putAttendanceBatch(records)
      await ledger.putAttendance({ ...records[0], status: 'absent', updatedAt: '2026-12-31T13:00:00.000Z' })
      const deleted = await ledger.deleteAttendanceBatchIfCurrent(
        records.map(({ id, updatedAt }) => ({ id, updatedAt })), 'Undo bulk attendance fixture',
      )

      expect(deleted.sort()).toEqual([records[1].id, records[2].id].sort())
      expect(await ledger.listAttendance('helper-ada')).toEqual([
        { ...records[0], status: 'absent', updatedAt: '2026-12-31T13:00:00.000Z' },
      ])
      const history = await ledger.listAuditEvents('helper-ada')
      expect(history.filter((event) => event.operation === 'deleted')).toHaveLength(2)
    } finally {
      ledger.close()
    }
  })

  it('aborts the entire batch if an expected day already has a record', async () => {
    const ledger = await repository()
    const existing = {
      id: 'helper-ada:2026-12-15', helperId: 'helper-ada', date: '2026-12-15',
      status: 'absent' as const, updatedAt: '2026-12-31T12:00:00.000Z',
    }
    try {
      await ledger.putAttendance(existing)
      await expect(ledger.putAttendanceBatch([
        { ...existing, status: 'present' },
        { id: 'helper-ada:2026-12-16', helperId: 'helper-ada', date: '2026-12-16', status: 'present', updatedAt: '2026-12-31T12:00:00.000Z' },
      ])).rejects.toThrow()
      expect(await ledger.listAttendance('helper-ada')).toEqual([existing])
      expect(await ledger.listAuditEvents('helper-ada')).toHaveLength(1)
    } finally {
      ledger.close()
    }
  })

  it('rejects a write promise when the transaction aborts and preserves the previous value', async () => {
    const eventIds = ['helper-event', 'attendance-event', 'attendance-event']
    let eventIndex = 0
    const ledger = await repository({ createId: () => eventIds[eventIndex++] })
    try {
      await ledger.putHelper(helper())
      const original = {
        id: 'helper-ada:2026-12-31', helperId: 'helper-ada', date: '2026-12-31',
        status: 'present' as const, updatedAt: '2026-12-31T12:00:00.000Z',
      }
      await ledger.putAttendance(original)

      await expect(ledger.putAttendance({ ...original, status: 'absent', updatedAt: '2026-12-31T13:00:00.000Z' }))
        .rejects.toThrow()
      await expect(ledger.listAttendance('helper-ada')).resolves.toEqual([original])
      await expect(ledger.listAuditEvents('helper-ada')).resolves.toHaveLength(2)
    } finally {
      ledger.close()
    }
  })

  it('rejects invalid profile dates and paid leave on a present entry before writing', async () => {
    const ledger = await repository()
    try {
      await expect(ledger.putHelper(helper({ endDate: '2026-11-30' }))).rejects.toThrow('endDate cannot be before startDate')
      await expect(ledger.putAttendance({
        id: 'helper-ada:2026-12-31', helperId: 'helper-ada', date: '2026-12-31', status: 'present',
        paidLeaveOverride: 0.5, updatedAt: '2026-12-31T12:00:00.000Z',
      })).rejects.toThrow('paidLeaveOverride is only valid on an absence')
      await expect(ledger.listHelpers()).resolves.toEqual([])
    } finally {
      ledger.close()
    }
  })
})
