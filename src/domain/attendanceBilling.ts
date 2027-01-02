export type DecimalInput = string | number | ExactAmount

export interface ExactAmount {
  numerator: string
  denominator: string
}

export interface AttendanceEntry {
  date: string
  status: 'present' | 'absent' | 'half-day'
  /** Paid leave days (0, 0.5, or 1 for an absence); overrides auto-allocation. */
  paidLeaveOverride?: number
}

export interface AttendanceBillingInput {
  month: string
  startDate: string
  endDate?: string
  serviceWeekdays: number[]
  salaryRates: Array<{ effectiveFrom: string; monthlySalary: DecimalInput }>
  paidLeaveAllowance?: number
  entries: AttendanceEntry[]
  advances: Array<{ date: string; amount: DecimalInput; voided?: boolean }>
  openingCredit?: DecimalInput
}

export interface LeaveAllocation {
  date: string
  absenceDays: number
  paidLeaveDays: number
  unpaidDays: number
}

export type AttendanceBillingResult =
  | { status: 'inactive'; openingCredit: ExactAmount; advances: ExactAmount; closingCredit: ExactAmount }
  | { status: 'draft'; missingDates: string[] }
  | {
      status: 'complete'
      activeDays: number
      baseSalary: ExactAmount
      leaveAllocations: LeaveAllocation[]
      paidLeaveUsed: number
      unpaidAbsenceDays: number
      unpaidDeductions: ExactAmount
      serviceAmount: ExactAmount
      advances: ExactAmount
      openingCredit: ExactAmount
      rawPayable: ExactAmount
      finalPayableRupees: number
      closingCredit: ExactAmount
    }

type Fraction = { n: bigint; d: bigint }
const ZERO: Fraction = { n: 0n, d: 1n }

function gcd(a: bigint, b: bigint): bigint {
  let left = a < 0n ? -a : a
  let right = b < 0n ? -b : b
  while (right !== 0n) [left, right] = [right, left % right]
  return left
}

function fraction(n: bigint, d = 1n): Fraction {
  if (d === 0n) throw new Error('A monetary denominator cannot be zero')
  const sign = d < 0n ? -1n : 1n
  const divisor = gcd(n, d)
  return { n: (n / divisor) * sign, d: (d / divisor) * sign }
}

function add(a: Fraction, b: Fraction): Fraction {
  return fraction(a.n * b.d + b.n * a.d, a.d * b.d)
}

function subtract(a: Fraction, b: Fraction): Fraction {
  return fraction(a.n * b.d - b.n * a.d, a.d * b.d)
}

function multiply(a: Fraction, b: Fraction): Fraction {
  return fraction(a.n * b.n, a.d * b.d)
}

function divide(a: Fraction, b: Fraction): Fraction {
  if (b.n === 0n) throw new Error('Cannot divide by zero')
  return fraction(a.n * b.d, a.d * b.n)
}

function exact(value: Fraction): ExactAmount {
  return { numerator: value.n.toString(), denominator: value.d.toString() }
}

function amount(value: DecimalInput, label: string): Fraction {
  if (typeof value === 'object') {
    if (!/^\d+$/.test(value.numerator) || !/^\d+$/.test(value.denominator) || BigInt(value.denominator) === 0n) {
      throw new Error(`${label} must be a valid non-negative exact amount`)
    }
    return fraction(BigInt(value.numerator), BigInt(value.denominator))
  }

  const source = typeof value === 'number' ? String(value) : value
  if (!/^(?:\d+)(?:\.\d+)?$/.test(source)) throw new Error(`${label} must be a finite non-negative decimal`)
  const [whole, decimal = ''] = source.split('.')
  const scale = 10n ** BigInt(decimal.length)
  return fraction(BigInt(whole) * scale + BigInt(decimal || '0'), scale)
}

function positiveIntegerDayCount(days: number): Fraction {
  return fraction(BigInt(days))
}

function toDate(value: string, label: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error(`${label} must be YYYY-MM-DD`)
  const date = new Date(`${value}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new Error(`${label} is not a calendar date`)
  return date
}

function monthDates(month: string): string[] {
  if (!/^\d{4}-\d{2}$/.test(month)) throw new Error('month must be YYYY-MM')
  const [year, monthNumber] = month.split('-').map(Number)
  if (monthNumber < 1 || monthNumber > 12) throw new Error('month must be a valid calendar month')
  const count = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
  return Array.from({ length: count }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`)
}

function weekday(date: string): number {
  return new Date(`${date}T00:00:00.000Z`).getUTCDay() || 7
}

function amountOnDate(rates: Array<{ effectiveFrom: string; monthlySalary: Fraction }>, date: string): Fraction {
  let selected: (typeof rates)[number] | undefined
  for (const rate of rates) {
    if (rate.effectiveFrom <= date) selected = rate
    else break
  }
  if (!selected) throw new Error(`No salary rate is effective on ${date}`)
  return selected.monthlySalary
}

function roundHalfUp(value: Fraction): number {
  if (value.n < 0n) throw new Error('Payable amount cannot be negative')
  const whole = value.n / value.d
  const remainder = value.n % value.d
  const rounded = whole + (remainder * 2n >= value.d ? 1n : 0n)
  const result = Number(rounded)
  if (!Number.isSafeInteger(result)) throw new Error('Payable amount exceeds the safe integer range')
  return result
}

function halfDayUnits(value: number, label: string): number {
  if (!Number.isFinite(value) || value < 0 || !Number.isInteger(value * 2)) {
    throw new Error(`${label} must be a non-negative amount in 0.5-day increments`)
  }
  return value * 2
}

export function calculateAttendanceBill(input: AttendanceBillingInput): AttendanceBillingResult {
  const calendarDates = monthDates(input.month)
  toDate(input.startDate, 'startDate')
  if (input.endDate) {
    toDate(input.endDate, 'endDate')
    if (input.endDate < input.startDate) throw new Error('endDate cannot be before startDate')
  }
  if (!Array.isArray(input.serviceWeekdays) || input.serviceWeekdays.some((day) => !Number.isInteger(day) || day < 1 || day > 7)) {
    throw new Error('serviceWeekdays must contain weekdays from 1 through 7')
  }
  if (new Set(input.serviceWeekdays).size !== input.serviceWeekdays.length) throw new Error('serviceWeekdays cannot contain duplicates')

  const monthStart = calendarDates[0]
  const monthEnd = calendarDates[calendarDates.length - 1]
  const openingCredit = amount(input.openingCredit ?? '0', 'openingCredit')
  let advances = ZERO
  for (const advance of input.advances) {
    toDate(advance.date, 'advance date')
    const value = amount(advance.amount, 'advance amount')
    if (!advance.voided && advance.date >= monthStart && advance.date <= monthEnd) advances = add(advances, value)
  }

  const activeDates = calendarDates.filter((date) => date >= input.startDate && (!input.endDate || date <= input.endDate))
  if (activeDates.length === 0) {
    return {
      status: 'inactive',
      openingCredit: exact(openingCredit),
      advances: exact(advances),
      closingCredit: exact(add(openingCredit, advances)),
    }
  }

  const rates = input.salaryRates
    .map((rate) => ({ effectiveFrom: rate.effectiveFrom, monthlySalary: amount(rate.monthlySalary, 'monthlySalary') }))
    .sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom))
  if (rates.length === 0) throw new Error('At least one salary rate is required')
  for (const rate of rates) toDate(rate.effectiveFrom, 'effectiveFrom')
  for (let index = 1; index < rates.length; index += 1) {
    if (rates[index - 1].effectiveFrom === rates[index].effectiveFrom) throw new Error('Salary rate effective dates must be unique')
  }
  const ratedDates = activeDates.map((date) => ({ date, salary: amountOnDate(rates, date) }))

  const expectedDates = activeDates.filter((date) => input.serviceWeekdays.includes(weekday(date)))
  const entriesByDate = new Map<string, AttendanceEntry>()
  for (const entry of input.entries) {
    toDate(entry.date, 'entry date')
    if (entriesByDate.has(entry.date)) throw new Error(`Duplicate attendance entry for ${entry.date}`)
    if (!expectedDates.includes(entry.date)) throw new Error(`Attendance entry on unexpected date ${entry.date}`)
    if (entry.status === 'present' && entry.paidLeaveOverride !== undefined) {
      throw new Error('Paid leave override is only valid on an absence')
    }
    entriesByDate.set(entry.date, entry)
  }
  const missingDates = expectedDates.filter((date) => !entriesByDate.has(date))
  if (missingDates.length) return { status: 'draft', missingDates }

  const allowance = input.paidLeaveAllowance ?? 2
  const allowanceUnits = halfDayUnits(allowance, 'paidLeaveAllowance')
  const absences = [...entriesByDate.values()]
    .filter((entry) => entry.status !== 'present')
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((entry) => ({
      entry,
      absenceUnits: entry.status === 'absent' ? 2 : 1,
      overrideUnits: entry.paidLeaveOverride === undefined ? undefined : halfDayUnits(entry.paidLeaveOverride, 'paidLeaveOverride'),
    }))

  let reservedOverrideUnits = 0
  for (const absence of absences) {
    if (absence.overrideUnits === undefined) continue
    if (absence.overrideUnits > absence.absenceUnits) throw new Error(`Paid leave override exceeds absence on ${absence.entry.date}`)
    reservedOverrideUnits += absence.overrideUnits
  }
  if (reservedOverrideUnits > allowanceUnits) throw new Error('Paid leave overrides exceed the monthly allowance')

  let remainingUnits = allowanceUnits - reservedOverrideUnits
  const leaveAllocations: LeaveAllocation[] = absences.map(({ entry, absenceUnits, overrideUnits }) => {
    const paidUnits = overrideUnits ?? Math.min(absenceUnits, remainingUnits)
    if (overrideUnits === undefined) remainingUnits -= paidUnits
    return {
      date: entry.date,
      absenceDays: absenceUnits / 2,
      paidLeaveDays: paidUnits / 2,
      unpaidDays: (absenceUnits - paidUnits) / 2,
    }
  })

  let baseSalary = ZERO
  for (const { salary } of ratedDates) {
    baseSalary = add(baseSalary, divide(salary, positiveIntegerDayCount(calendarDates.length)))
  }

  let unpaidDeductions = ZERO
  let paidLeaveUsed = 0
  let unpaidAbsenceDays = 0
  for (const allocation of leaveAllocations) {
    const salary = amountOnDate(rates, allocation.date)
    const dailySalary = divide(salary, positiveIntegerDayCount(calendarDates.length))
    unpaidDeductions = add(unpaidDeductions, multiply(dailySalary, fraction(BigInt(Math.round(allocation.unpaidDays * 2)), 2n)))
    paidLeaveUsed += allocation.paidLeaveDays
    unpaidAbsenceDays += allocation.unpaidDays
  }

  const serviceAmount = subtract(baseSalary, unpaidDeductions)
  const preCreditDue = subtract(serviceAmount, advances)
  const dueAfterCredit = subtract(preCreditDue, openingCredit)
  const rawPayable = dueAfterCredit.n > 0n ? dueAfterCredit : ZERO
  const excessCredit = dueAfterCredit.n < 0n ? fraction(-dueAfterCredit.n, dueAfterCredit.d) : ZERO

  return {
    status: 'complete',
    activeDays: activeDates.length,
    baseSalary: exact(baseSalary),
    leaveAllocations,
    paidLeaveUsed,
    unpaidAbsenceDays,
    unpaidDeductions: exact(unpaidDeductions),
    serviceAmount: exact(serviceAmount),
    advances: exact(advances),
    openingCredit: exact(openingCredit),
    rawPayable: exact(rawPayable),
    finalPayableRupees: roundHalfUp(rawPayable),
    closingCredit: exact(excessCredit),
  }
}
