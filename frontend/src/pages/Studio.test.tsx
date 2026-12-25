import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import api from '../api/client'
import { Studio } from './Studio'

vi.mock('../api/client', () => ({ default: { post: vi.fn() } }))

it('lets the learner finish with feedback on the last response', async () => {
  vi.mocked(api.post).mockResolvedValueOnce({ data: { question: 'Why?', feedback: 'Design' } })
    .mockResolvedValueOnce({ data: { feedback: 'Explain costs.', question: '' } })
  render(<Studio />)
  fireEvent.change(screen.getByPlaceholderText(/Paste at least/), { target: { value: 'Notes '.repeat(10) } })
  fireEvent.click(screen.getByText('Start practice'))
  const input = await screen.findByLabelText('Practice response')
  fireEvent.change(input, { target: { value: 'Speed' } })
  fireEvent.click(screen.getByText('Finish and get feedback'))
  await screen.findByText('Explain costs.')
  expect(input).toBeDisabled()
  expect(screen.getAllByLabelText('Practice response')).toHaveLength(1)
  expect(api.post).toHaveBeenLastCalledWith('/studio', expect.objectContaining({ finish: true, response: 'Speed' }))
  fireEvent.click(screen.getByText('Reset rounds'))
  expect(screen.getByText('Start practice')).toBeTruthy()
})
