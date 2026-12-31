import type { AdvanceRecord, AttendanceRecord, HelperProfile, SalaryRateRecord } from '../data/ledgerRepository'
import { calculateAttendanceBill, type AttendanceBillingResult, type ExactAmount } from './attendanceBilling'

export type SelectedMonthBilling =
  | { kind: 'inactive' }
  | { kind: 'earlier-draft'; month: string; missingDates: string[] }
  | { kind: 'result'; result: AttendanceBillingResult }

function shiftMonth(month: string, offset: number): string {
  const [year, monthNumber] = month.split('-').map(Number)
  const moved = new Date(Date.UTC(year, monthNumber - 1 + offset, 1))
  return `${moved.getUTCFullYear()}-${String(moved.getUTCMonth() + 1).padStart(2, '0')}`
}

/** Calculate from the helper's start month so excess advances are carried automatically. */
export function calculateSelectedMonth(
  helper: HelperProfile,
  month: string,
  rates: SalaryRateRecord[],
  attendance: AttendanceRecord[],
  advances: AdvanceRecord[],
): SelectedMonthBilling {
  const firstMonth = helper.startDate.slice(0, 7)
  if (month < firstMonth) return { kind: 'inactive' }

  let cursor = firstMonth
  let openingCredit: ExactAmount = { numerator: '0', denominator: '1' }
  while (cursor <= month) {
    const result = calculateAttendanceBill({
      month: cursor,
      startDate: helper.startDate,
      ...(helper.endDate ? { endDate: helper.endDate } : {}),
      serviceWeekdays: helper.serviceWeekdays,
      salaryRates: rates.map((rate) => ({ effectiveFrom: rate.effectiveFrom, monthlySalary: rate.monthlySalary })),
      paidLeaveAllowance: helper.paidLeaveAllowanceDays,
      entries: attendance.filter((record) => record.helperId === helper.id && record.date.startsWith(cursor))
        .map((record) => ({ date: record.date, status: record.status, ...(record.paidLeaveOverride === undefined ? {} : { paidLeaveOverride: record.paidLeaveOverride }) })),
      advances: advances.filter((advance) => advance.helperId === helper.id && advance.date.startsWith(cursor))
        .map((advance) => ({ date: advance.date, amount: advance.amount, voided: Boolean(advance.voidedAt) })),
      openingCredit,
    })

    if (cursor === month) return { kind: 'result', result }
    if (result.status === 'draft') return { kind: 'earlier-draft', month: cursor, missingDates: result.missingDates }
    openingCredit = result.closingCredit
    cursor = shiftMonth(cursor, 1)
  }
  return { kind: 'inactive' }
}
