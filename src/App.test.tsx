import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('Ghar Saathi shell', () => {
  it('renders the product heading and offline-first message', () => {
    render(<App />)

    expect(screen.getByRole('heading', { level: 1, name: 'Ghar Saathi' })).toBeInTheDocument()
    expect(screen.getByText('Designed for one household, on one phone')).toBeInTheDocument()
  })
})
