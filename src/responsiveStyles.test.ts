/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const styles = readFileSync(resolve(process.cwd(), 'src', 'index.css'), 'utf8')

describe('phone touch targets and navigation layout', () => {
  it('keeps buttons at least 44px square and shows four navigation columns', () => {
    expect(styles).toMatch(/button\s*\{[^}]*min-width:\s*44px;[^}]*min-height:\s*44px;/s)
    expect(styles).toMatch(/\.main-nav\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/s)
    expect(styles).toMatch(/\.nav-item\s*\{[^}]*width:\s*100%;[^}]*min-height:\s*(?:44|46|50)px;/s)
    expect(styles).toMatch(/\.calendar-weekdays,\s*\.calendar-grid\s*\{[^}]*grid-template-columns:\s*repeat\(7,\s*minmax\(44px,\s*1fr\)\)/s)
  })

  it('keeps the selected day outline inside the scrollable calendar at every width', () => {
    expect(styles).toMatch(/\.calendar-day\.selected\s*\{[^}]*box-shadow:\s*inset 0 0 0 2px #237d56;/s)
    expect(styles).toMatch(/\.dark \.calendar-day\.selected\s*\{[^}]*box-shadow:\s*inset 0 0 0 2px #62c28a;/s)
    expect(styles).not.toMatch(/\.calendar-day\.selected\s*\{[^}]*outline:/s)
  })

  it('keeps a wider centered desktop canvas and tighter phone spacing', () => {
    expect(styles).toMatch(/\.app-frame\s*\{[^}]*width:\s*min\(100%,\s*1040px\)/s)
    expect(styles).toMatch(/\.main-content\s*\{[^}]*max-width:\s*920px;[^}]*margin:\s*0 auto;/s)
    expect(styles).toMatch(/@media\s*\(min-width:\s*900px\)/)
    expect(styles).toMatch(/@media\s*\(max-width:\s*420px\)/)
  })
})
