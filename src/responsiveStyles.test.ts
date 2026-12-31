/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const styles = readFileSync(resolve(process.cwd(), 'src', 'index.css'), 'utf8')

describe('phone touch targets and navigation layout', () => {
  it('keeps buttons at least 44px square and shows four navigation columns', () => {
    expect(styles).toMatch(/button\s*\{[^}]*min-width:\s*44px;[^}]*min-height:\s*44px;/s)
    expect(styles).toMatch(/\.main-nav\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/s)
    expect(styles).toMatch(/\.nav-item\s*\{[^}]*width:\s*100%;[^}]*min-height:\s*44px;/s)
    expect(styles).toMatch(/\.calendar-weekdays,\s*\.calendar-grid\s*\{[^}]*grid-template-columns:\s*repeat\(7,\s*minmax\(44px,\s*1fr\)\)/s)
  })
})
