import { describe, expect, it } from 'vitest'
import { calculateAttendanceBill, type AttendanceBillingInput, type AttendanceEntry } from './attendanceBilling'

const weekdays = [1, 2, 3, 4, 5, 6, 7]

function daysBetween(start: string, end: string): string[] {
  const dates: string[] = []
  const cursor = new Date(`${start}T00:00:00.000Z`)
  const last = new Date(`${end}T00:00:00.000Z`)
  while (cursor <= last) {
    dates.push(cursor.toISOString().slice(0, 10))
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return dates
}

function fullMonthEntries(
  month: string,
  absences: Array<{ date: string; status?: 'absent' | 'half-day'; paidLeaveOverride?: number }> = [],
): AttendanceEntry[] {
  const [year, monthNumber] = month.split('-').map(Number)
  const start = `${month}-01`
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
  const absenceByDate = new Map(absences.map((absence) => [absence.date, absence]))
  return daysBetween(start, `${month}-${String(lastDay).padStart(2, '0')}`).map((date) => {
    const absence = absenceByDate.get(date)
    return {
      date,
      status: absence?.status ?? (absence ? 'absent' : 'present'),
      ...(absence?.paidLeaveOverride === undefined ? {} : { paidLeaveOverride: absence.paidLeaveOverride }),
    }
  })
}

function input(overrides: Partial<AttendanceBillingInput> = {}): AttendanceBillingInput {
  return {
    month: '2027-01',
    startDate: '2027-01-01',
    serviceWeekdays: weekdays,
    salaryRates: [{ effectiveFrom: '2026-01-01', monthlySalary: '6000' }],
    paidLeaveAllowance: 2,
    entries: fullMonthEntries('2027-01'),
    advances: [],
    openingCredit: '0',
    ...overrides,
  }
}

describe('calculateAttendanceBill', () => {
  it('calculates the requested January example and rounds only the final payable', () => {
    const result = calculateAttendanceBill(input({
      entries: fullMonthEntries('2027-01', [
        { date: '2027-01-05' },
        { date: '2027-01-12' },
        { date: '2027-01-19' },
      ]),
      advances: [{ date: '2027-01-25', amount: '500' }],
    }))

    expect(result.status).toBe('complete')
    if (result.status !== 'complete') return
    expect(result.paidLeaveUsed).toBe(2)
    expect(result.unpaidAbsenceDays).toBe(1)
    expect(result.finalPayableRupees).toBe(5306)
  })

  it('prorates inclusive joining and leaving dates by January calendar days', () => {
    const result = calculateAttendanceBill(input({
      startDate: '2027-01-16',
      endDate: '2027-01-30',
      entries: daysBetween('2027-01-16', '2027-01-30').map((date) => ({ date, status: 'present' as const })),
    }))

    expect(result.status).toBe('complete')
    if (result.status !== 'complete') return
    expect(result.activeDays).toBe(15)
    expect(result.baseSalary).toEqual({ numerator: '90000', denominator: '31' })
  })

  it('uses the salary effective on each service date', () => {
    const result = calculateAttendanceBill(input({
      salaryRates: [
        { effectiveFrom: '2026-01-01', monthlySalary: '6000' },
        { effectiveFrom: '2027-01-16', monthlySalary: '6200' },
      ],
    }))

    expect(result.status).toBe('complete')
    if (result.status !== 'complete') return
    expect(result.baseSalary).toEqual({ numerator: '189200', denominator: '31' })
  })

  it('allocates paid leave in date order and deducts an uncovered half day', () => {
    const result = calculateAttendanceBill(input({
      paidLeaveAllowance: 1,
      entries: fullMonthEntries('2027-01', [
        { date: '2027-01-03' },
        { date: '2027-01-04', status: 'half-day' },
      ]),
    }))

    expect(result.status).toBe('complete')
    if (result.status !== 'complete') return
    expect(result.leaveAllocations).toEqual([
      { date: '2027-01-03', absenceDays: 1, paidLeaveDays: 1, unpaidDays: 0 },
      { date: '2027-01-04', absenceDays: 0.5, paidLeaveDays: 0, unpaidDays: 0.5 },
    ])
  })

  it('reserves an owner override and allocates the remaining leave chronologically', () => {
    const result = calculateAttendanceBill(input({
      paidLeaveAllowance: 1.5,
      entries: fullMonthEntries('2027-01', [
        { date: '2027-01-03' },
        { date: '2027-01-04' },
        { date: '2027-01-05', paidLeaveOverride: 1 },
      ]),
    }))

    expect(result.status).toBe('complete')
    if (result.status !== 'complete') return
    expect(result.leaveAllocations).toEqual([
      { date: '2027-01-03', absenceDays: 1, paidLeaveDays: 0.5, unpaidDays: 0.5 },
      { date: '2027-01-04', absenceDays: 1, paidLeaveDays: 0, unpaidDays: 1 },
      { date: '2027-01-05', absenceDays: 1, paidLeaveDays: 1, unpaidDays: 0 },
    ])
  })

  it('partially covers a full absence when only half a paid-leave day remains', () => {
    const result = calculateAttendanceBill(input({
      paidLeaveAllowance: 0.5,
      entries: fullMonthEntries('2027-01', [{ date: '2027-01-03' }]),
    }))

    expect(result.status).toBe('complete')
    if (result.status !== 'complete') return
    expect(result.leaveAllocations[0]).toEqual({
      date: '2027-01-03',
      absenceDays: 1,
      paidLeaveDays: 0.5,
      unpaidDays: 0.5,
    })
  })

  it('rejects paid-leave overrides beyond the allowance', () => {
    expect(() => calculateAttendanceBill(input({
      paidLeaveAllowance: 0.5,
      entries: fullMonthEntries('2027-01', [{ date: '2027-01-03', paidLeaveOverride: 1 }]),
    }))).toThrow('Paid leave overrides exceed the monthly allowance')
  })

  it('carries excess advances forward and applies opening credit to a later bill', () => {
    const first = calculateAttendanceBill(input({ advances: [{ date: '2027-01-25', amount: '7000' }] }))
    expect(first.status).toBe('complete')
    if (first.status !== 'complete') return
    expect(first.finalPayableRupees).toBe(0)
    expect(first.closingCredit).toEqual({ numerator: '1000', denominator: '1' })

    const second = calculateAttendanceBill(input({
      month: '2027-02',
      startDate: '2027-02-01',
      salaryRates: [{ effectiveFrom: '2026-01-01', monthlySalary: '6000' }],
      entries: fullMonthEntries('2027-02'),
      openingCredit: '1000',
    }))
    expect(second.status).toBe('complete')
    if (second.status !== 'complete') return
    expect(second.finalPayableRupees).toBe(5000)
    expect(second.closingCredit).toEqual({ numerator: '0', denominator: '1' })
  })

  it('uses half-up rounding at an exact half-rupee final payable', () => {
    const result = calculateAttendanceBill(input({
      salaryRates: [{ effectiveFrom: '2026-01-01', monthlySalary: '93' }],
      entries: fullMonthEntries('2027-01', [{ date: '2027-01-03', status: 'half-day' }]),
      paidLeaveAllowance: 0,
    }))

    expect(result.status).toBe('complete')
    if (result.status !== 'complete') return
    expect(result.finalPayableRupees).toBe(92)
  })

  it('keeps incomplete expected entries as a draft instead of treating them as absence', () => {
    const result = calculateAttendanceBill(input({ entries: [{ date: '2027-01-01', status: 'present' }] }))
    expect(result).toEqual({ status: 'draft', missingDates: daysBetween('2027-01-02', '2027-01-31') })
  })

  it('returns no bill for a month with no active helper dates', () => {
    const result = calculateAttendanceBill(input({ startDate: '2027-02-01', endDate: '2027-02-01' }))
    expect(result.status).toBe('inactive')
  })

  it('preserves opening credit and current advances through an inactive month', () => {
    const result = calculateAttendanceBill(input({
      startDate: '2027-02-01',
      endDate: '2027-02-01',
      openingCredit: { numerator: '1323', denominator: '31' },
      advances: [{ date: '2027-01-25', amount: '50' }],
    }))

    expect(result.status).toBe('inactive')
    if (result.status !== 'inactive') return
    expect(result.openingCredit).toEqual({ numerator: '1323', denominator: '31' })
    expect(result.advances).toEqual({ numerator: '50', denominator: '1' })
    expect(result.closingCredit).toEqual({ numerator: '2873', denominator: '31' })
  })

  it('rejects a paid-leave override on a present day', () => {
    const entries = fullMonthEntries('2027-01')
    entries[0] = { date: '2027-01-01', status: 'present', paidLeaveOverride: 0.5 }
    expect(() => calculateAttendanceBill(input({ entries }))).toThrow('Paid leave override is only valid on an absence')
  })
})
