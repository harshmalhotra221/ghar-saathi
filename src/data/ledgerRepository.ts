export const LEDGER_DATABASE_NAME = 'ghar-saathi-ledger'
export const LEDGER_DATABASE_VERSION = 1

export interface HelperProfile {
  id: string
  name: string
  type: 'attendance'
  startDate: string
  endDate?: string
  serviceWeekdays: number[]
  paidLeaveAllowanceDays: number
  createdAt: string
  updatedAt: string
}

export interface SalaryRateRecord {
  id: string
  helperId: string
  effectiveFrom: string
  monthlySalary: string
  createdAt: string
}

export interface AttendanceRecord {
  id: string
  helperId: string
  date: string
  status: 'present' | 'absent' | 'half-day'
  note?: string
  paidLeaveOverride?: number
  updatedAt: string
}

export interface AdvanceRecord {
  id: string
  helperId: string
  date: string
  amount: string
  note?: string
  voidedAt?: string
  voidReason?: string
  updatedAt: string
}

export interface AuditEvent {
  id: string
  helperId: string
  entityType: 'helper' | 'salary-rate' | 'attendance' | 'advance'
  entityId: string
  operation: 'created' | 'updated' | 'deleted'
  occurredAt: string
  before?: unknown
  after?: unknown
}

export interface LedgerRepositoryOptions {
  factory?: IDBFactory
  databaseName?: string
  createId?: () => string
  now?: () => string
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'))
  })
}

function transactionResult(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB transaction aborted'))
    transaction.onerror = () => reject(transaction.error ?? new Error('IndexedDB transaction failed'))
  })
}

function hasStore(database: IDBDatabase, name: string): boolean {
  return Array.from(database.objectStoreNames).includes(name)
}

function createSchema(database: IDBDatabase, transaction: IDBTransaction): void {
  if (!hasStore(database, 'helpers')) database.createObjectStore('helpers', { keyPath: 'id' })

  if (!hasStore(database, 'salaryRates')) {
    const store = database.createObjectStore('salaryRates', { keyPath: 'id' })
    store.createIndex('by-helper', 'helperId', { unique: false })
    store.createIndex('by-helper-effective', ['helperId', 'effectiveFrom'], { unique: true })
  }

  if (!hasStore(database, 'attendance')) {
    const store = database.createObjectStore('attendance', { keyPath: 'id' })
    store.createIndex('by-helper', 'helperId', { unique: false })
    store.createIndex('by-helper-date', ['helperId', 'date'], { unique: true })
  }

  if (!hasStore(database, 'advances')) {
    const store = database.createObjectStore('advances', { keyPath: 'id' })
    store.createIndex('by-helper', 'helperId', { unique: false })
    store.createIndex('by-helper-date', ['helperId', 'date'], { unique: false })
  }

  if (!hasStore(database, 'auditEvents')) {
    const store = database.createObjectStore('auditEvents', { keyPath: 'id' })
    store.createIndex('by-helper', 'helperId', { unique: false })
    store.createIndex('by-entity', ['entityType', 'entityId'], { unique: false })
  }

  // Keep the upgrade transaction referenced so future versioned migrations can
  // update existing stores without changing the repository's public interface.
  void transaction
}

export function openLedgerDatabase(
  factory: IDBFactory = globalThis.indexedDB,
  databaseName = LEDGER_DATABASE_NAME,
): Promise<IDBDatabase> {
  if (!factory) return Promise.reject(new Error('IndexedDB is not available in this browser'))

  return new Promise((resolve, reject) => {
    const request = factory.open(databaseName, LEDGER_DATABASE_VERSION)
    request.onupgradeneeded = () => {
      if (!request.result || !request.transaction) return
      createSchema(request.result, request.transaction)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open the local ledger'))
    request.onblocked = () => reject(new Error('Ledger database upgrade is blocked by another open tab'))
  })
}

function validDate(value: string, field: string): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error(`${field} must use YYYY-MM-DD`)
  const date = new Date(`${value}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new Error(`${field} must be a real calendar date`)
}

function validateHelper(helper: HelperProfile): void {
  if (!helper.id.trim()) throw new Error('Helper ID is required')
  if (!helper.name.trim()) throw new Error('Helper name is required')
  validDate(helper.startDate, 'startDate')
  if (helper.endDate) {
    validDate(helper.endDate, 'endDate')
    if (helper.endDate < helper.startDate) throw new Error('endDate cannot be before startDate')
  }
  if (new Set(helper.serviceWeekdays).size !== helper.serviceWeekdays.length ||
      helper.serviceWeekdays.some((day) => !Number.isInteger(day) || day < 1 || day > 7)) {
    throw new Error('serviceWeekdays must be unique values from 1 through 7')
  }
  if (!Number.isFinite(helper.paidLeaveAllowanceDays) || helper.paidLeaveAllowanceDays < 0 ||
      !Number.isInteger(helper.paidLeaveAllowanceDays * 2)) {
    throw new Error('paidLeaveAllowanceDays must use non-negative half-day increments')
  }
}

function validateAttendance(record: AttendanceRecord): void {
  validDate(record.date, 'attendance date')
  if (record.paidLeaveOverride !== undefined &&
      (!Number.isFinite(record.paidLeaveOverride) || record.paidLeaveOverride < 0 || !Number.isInteger(record.paidLeaveOverride * 2))) {
    throw new Error('paidLeaveOverride must use non-negative half-day increments')
  }
  if (record.status === 'present' && record.paidLeaveOverride !== undefined) {
    throw new Error('paidLeaveOverride is only valid on an absence')
  }
}

export class LedgerRepository {
  private readonly database: IDBDatabase
  private readonly createId: () => string
  private readonly now: () => string

  constructor(
    database: IDBDatabase,
    options: Pick<LedgerRepositoryOptions, 'createId' | 'now'> = {},
  ) {
    this.database = database
    this.createId = options.createId ?? (() => crypto.randomUUID())
    this.now = options.now ?? (() => new Date().toISOString())
  }

  close(): void {
    this.database.close()
  }

  async putHelper(helper: HelperProfile): Promise<void> {
    validateHelper(helper)
    await this.writeAudited('helpers', helper, helper.id, helper.id, 'helper')
  }

  async putHelperWithRate(helper: HelperProfile, rate: SalaryRateRecord): Promise<void> {
    validateHelper(helper)
    validDate(rate.effectiveFrom, 'effectiveFrom')
    if (!/^(?:\d+)(?:\.\d+)?$/.test(rate.monthlySalary)) throw new Error('monthlySalary must be a non-negative decimal')
    if (rate.helperId !== helper.id) throw new Error('Salary rate must belong to this helper')

    const transaction = this.database.transaction(['helpers', 'salaryRates', 'auditEvents'], 'readwrite')
    const completed = transactionResult(transaction)
    const helperStore = transaction.objectStore('helpers')
    const rateStore = transaction.objectStore('salaryRates')
    const audit = transaction.objectStore('auditEvents')
    const helperRequest = helperStore.get(helper.id)
    const rateRequest = rateStore.get(rate.id)
    let helperReady = false
    let rateReady = false

    const writeWhenReady = () => {
      if (!helperReady || !rateReady) return
      const existingHelper = helperRequest.result as HelperProfile | undefined
      const existingRate = rateRequest.result as SalaryRateRecord | undefined
      helperStore.put(helper)
      rateStore.put(rate)
      audit.add({
        id: this.createId(), helperId: helper.id, entityType: 'helper', entityId: helper.id,
        operation: existingHelper ? 'updated' : 'created', occurredAt: this.now(),
        ...(existingHelper ? { before: existingHelper } : {}), after: helper,
      } satisfies AuditEvent)
      audit.add({
        id: this.createId(), helperId: helper.id, entityType: 'salary-rate', entityId: rate.id,
        operation: existingRate ? 'updated' : 'created', occurredAt: this.now(),
        ...(existingRate ? { before: existingRate } : {}), after: rate,
      } satisfies AuditEvent)
    }

    helperRequest.onsuccess = () => { helperReady = true; writeWhenReady() }
    rateRequest.onsuccess = () => { rateReady = true; writeWhenReady() }
    await completed
  }

  async getHelper(id: string): Promise<HelperProfile | undefined> {
    const transaction = this.database.transaction('helpers', 'readonly')
    const completed = transactionResult(transaction)
    const result = await requestResult<HelperProfile | undefined>(transaction.objectStore('helpers').get(id))
    await completed
    return result
  }

  async listHelpers(): Promise<HelperProfile[]> {
    const transaction = this.database.transaction('helpers', 'readonly')
    const completed = transactionResult(transaction)
    const result = await requestResult<HelperProfile[]>(transaction.objectStore('helpers').getAll())
    await completed
    return result.sort((a, b) => a.name.localeCompare(b.name))
  }

  async putSalaryRate(rate: SalaryRateRecord): Promise<void> {
    validDate(rate.effectiveFrom, 'effectiveFrom')
    if (!/^(?:\d+)(?:\.\d+)?$/.test(rate.monthlySalary)) throw new Error('monthlySalary must be a non-negative decimal')
    await this.writeAudited('salaryRates', rate, rate.helperId, rate.id, 'salary-rate')
  }

  async listSalaryRates(helperId: string): Promise<SalaryRateRecord[]> {
    const transaction = this.database.transaction('salaryRates', 'readonly')
    const completed = transactionResult(transaction)
    const result = await requestResult<SalaryRateRecord[]>(transaction.objectStore('salaryRates').index('by-helper').getAll(helperId))
    await completed
    return result.sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom))
  }

  async putAttendance(record: AttendanceRecord): Promise<void> {
    validateAttendance(record)
    await this.writeAudited('attendance', record, record.helperId, record.id, 'attendance')
  }

  async putAttendanceBatch(records: AttendanceRecord[]): Promise<void> {
    if (records.length === 0) return
    if (new Set(records.map((record) => record.id)).size !== records.length) {
      throw new Error('Attendance batch cannot contain duplicate IDs')
    }
    records.forEach(validateAttendance)

    const transaction = this.database.transaction(['attendance', 'auditEvents'], 'readwrite')
    const completed = transactionResult(transaction)
    const attendance = transaction.objectStore('attendance')
    const audit = transaction.objectStore('auditEvents')
    for (const record of records) {
      attendance.add(record)
      audit.add({
        id: this.createId(),
        helperId: record.helperId,
        entityType: 'attendance',
        entityId: record.id,
        operation: 'created',
        occurredAt: this.now(),
        after: record,
      } satisfies AuditEvent)
    }
    await completed
  }

  async deleteAttendanceBatchIfCurrent(
    entries: AttendanceRecord[],
    reason: string,
  ): Promise<string[]> {
    if (!reason.trim()) throw new Error('A reason is required to undo attendance')
    const uniqueEntries = [...new Map(entries.map((entry) => [entry.id, entry])).values()]
    if (uniqueEntries.length === 0) return []

    const transaction = this.database.transaction(['attendance', 'auditEvents'], 'readwrite')
    const completed = transactionResult(transaction)
    const attendance = transaction.objectStore('attendance')
    const audit = transaction.objectStore('auditEvents')
    const deletedIds: string[] = []
    for (const entry of uniqueEntries) {
      const request = attendance.get(entry.id)
      request.onsuccess = () => {
        const current = request.result as AttendanceRecord | undefined
        if (!current || current.updatedAt !== entry.updatedAt || current.helperId !== entry.helperId ||
            current.date !== entry.date || current.status !== entry.status || current.note !== entry.note ||
            current.paidLeaveOverride !== entry.paidLeaveOverride) return
        attendance.delete(entry.id)
        audit.add({
          id: this.createId(),
          helperId: current.helperId,
          entityType: 'attendance',
          entityId: current.id,
          operation: 'deleted',
          occurredAt: this.now(),
          before: current,
          after: { reason: reason.trim() },
        } satisfies AuditEvent)
        deletedIds.push(entry.id)
      }
    }
    await completed
    return deletedIds
  }

  async deleteAttendanceIfCurrent(id: string, expectedUpdatedAt: string, reason: string): Promise<boolean> {
    if (!reason.trim()) throw new Error('A reason is required to undo attendance')
    const transaction = this.database.transaction(['attendance', 'auditEvents'], 'readwrite')
    const completed = transactionResult(transaction)
    const attendance = transaction.objectStore('attendance')
    const audit = transaction.objectStore('auditEvents')
    const request = attendance.get(id)
    let deleted = false
    request.onsuccess = () => {
      const current = request.result as AttendanceRecord | undefined
      if (!current || current.updatedAt !== expectedUpdatedAt) return
      attendance.delete(id)
      audit.add({
        id: this.createId(),
        helperId: current.helperId,
        entityType: 'attendance',
        entityId: current.id,
        operation: 'deleted',
        occurredAt: this.now(),
        before: current,
        after: { reason: reason.trim() },
      } satisfies AuditEvent)
      deleted = true
    }
    await completed
    return deleted
  }

  async listAttendance(helperId: string, fromDate?: string, throughDate?: string): Promise<AttendanceRecord[]> {
    if (fromDate) validDate(fromDate, 'fromDate')
    if (throughDate) validDate(throughDate, 'throughDate')
    const transaction = this.database.transaction('attendance', 'readonly')
    const completed = transactionResult(transaction)
    const records = await requestResult<AttendanceRecord[]>(transaction.objectStore('attendance').index('by-helper').getAll(helperId))
    await completed
    return records
      .filter((record) => (!fromDate || record.date >= fromDate) && (!throughDate || record.date <= throughDate))
      .sort((a, b) => a.date.localeCompare(b.date))
  }

  async putAdvance(advance: AdvanceRecord): Promise<void> {
    validDate(advance.date, 'advance date')
    if (!/^(?:\d+)(?:\.\d+)?$/.test(advance.amount)) throw new Error('advance amount must be a non-negative decimal')
    await this.writeAudited('advances', advance, advance.helperId, advance.id, 'advance')
  }

  async listAdvances(helperId: string): Promise<AdvanceRecord[]> {
    const transaction = this.database.transaction('advances', 'readonly')
    const completed = transactionResult(transaction)
    const result = await requestResult<AdvanceRecord[]>(transaction.objectStore('advances').index('by-helper').getAll(helperId))
    await completed
    return result.sort((a, b) => a.date.localeCompare(b.date))
  }

  async listAuditEvents(helperId: string): Promise<AuditEvent[]> {
    const transaction = this.database.transaction('auditEvents', 'readonly')
    const completed = transactionResult(transaction)
    const result = await requestResult<AuditEvent[]>(transaction.objectStore('auditEvents').index('by-helper').getAll(helperId))
    await completed
    return result.sort((a, b) => a.occurredAt.localeCompare(b.occurredAt))
  }

  private async writeAudited<T>(
    storeName: 'helpers' | 'salaryRates' | 'attendance' | 'advances',
    value: T,
    helperId: string,
    entityId: string,
    entityType: AuditEvent['entityType'],
  ): Promise<void> {
    const transaction = this.database.transaction([storeName, 'auditEvents'], 'readwrite')
    const completed = transactionResult(transaction)
    const store = transaction.objectStore(storeName)
    const audit = transaction.objectStore('auditEvents')
    const existingRequest = store.get(entityId)

    existingRequest.onsuccess = () => {
      const before = existingRequest.result as T | undefined
      store.put(value)
      audit.add({
        id: this.createId(),
        helperId,
        entityType,
        entityId,
        operation: before === undefined ? 'created' : 'updated',
        occurredAt: this.now(),
        ...(before === undefined ? {} : { before }),
        after: value,
      } satisfies AuditEvent)
    }

    await completed
  }
}

export async function createLedgerRepository(options: LedgerRepositoryOptions = {}): Promise<LedgerRepository> {
  const database = await openLedgerDatabase(options.factory, options.databaseName)
  return new LedgerRepository(database, options)
}
