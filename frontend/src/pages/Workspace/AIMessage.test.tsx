import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { AIMessage } from './AIMessage'

it('shows numbered verbatim passages without rendering source markup', () => {
  render(<AIMessage content="FIFO [1]" sources={[{ source: 3, start: 750, text: '**Queue**' }]} />)
  fireEvent.click(screen.getByText('Retrieved passages (1)'))
  expect(screen.getByText(/Input 3 .* Character 751/)).toBeVisible()
  expect(screen.getByText('**Queue**')).toBeVisible()
})

it('distinguishes a retrieval miss from a message without retrieval', () => {
  const { rerender } = render(<AIMessage content="Hello" />)
  expect(screen.queryByText(/No matching passage/)).toBeNull()
  rerender(<AIMessage content="Hello" sources={[]} />)
  expect(screen.getByText(/No matching passage/)).toBeVisible()
})
