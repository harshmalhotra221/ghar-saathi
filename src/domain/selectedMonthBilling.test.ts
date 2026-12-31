import { describe, expect, it } from 'vitest'
import type { AttendanceRecord, HelperProfile, SalaryRateRecord } from '../data/ledgerRepository'
import { calculateSelectedMonth } from './selectedMonthBilling'

const helper: HelperProfile = {
  id: 'maid-main', name: 'Asha', type: 'attendance', startDate: '2027-01-01',
  serviceWeekdays: [2], paidLeaveAllowanceDays: 2,
  createdAt: '2027-01-01T00:00:00.000Z', updatedAt: '2027-01-01T00:00:00.000Z',
}
const rates: SalaryRateRecord[] = [{
  id: 'maid-main:2027-01-01', helperId: helper.id, effectiveFrom: '2027-01-01', monthlySalary: '6000', createdAt: helper.createdAt,
}]
function attendanceFor(dates: string[]): AttendanceRecord[] {
  return dates.map((date) => ({ id: `${helper.id}:${date}`, helperId: helper.id, date, status: 'present', updatedAt: helper.updatedAt }))
}

describe('automatic month-to-month credit', () => {
  it('carries excess January advances into February without owner input', () => {
    const january = attendanceFor(['2027-01-05', '2027-01-12', '2027-01-19', '2027-01-26'])
    const february = attendanceFor(['2027-02-02', '2027-02-09', '2027-02-16', '2027-02-23'])
    const advances = [{ id: 'advance-1', helperId: helper.id, date: '2027-01-25', amount: '7000', updatedAt: helper.updatedAt }]
    const result = calculateSelectedMonth(helper, '2027-02', rates, [...january, ...february], advances)

    expect(result.kind).toBe('result')
    if (result.kind !== 'result' || result.result.status !== 'complete') throw new Error('Expected a complete February bill')
    expect(result.result.openingCredit).toEqual({ numerator: '1000', denominator: '1' })
    expect(result.result.finalPayableRupees).toBe(5000)
  })

  it('blocks a later month when the start month still has missing workdays', () => {
    const result = calculateSelectedMonth(helper, '2027-02', rates, [], [])
    expect(result).toEqual({
      kind: 'earlier-draft', month: '2027-01',
      missingDates: ['2027-01-05', '2027-01-12', '2027-01-19', '2027-01-26'],
    })
  })
})
