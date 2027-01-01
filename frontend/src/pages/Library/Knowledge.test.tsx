import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import api from '../../api/client'
import { Knowledge } from './Knowledge'

vi.mock('../../api/client', () => ({ default: { get: vi.fn(), post: vi.fn() } }))

it('submits checked documents and displays page evidence after practice', async () => {
  vi.mocked(api.get).mockResolvedValue({ data: [
    { id: 'a', title: 'Notes', chunks: 1, indexed: 1 },
    { id: 'b', title: 'Slides', chunks: 3, indexed: 0 },
  ] })
  vi.mocked(api.post).mockResolvedValue({ data: {
    mode: 'hybrid', focus: 'Cells', sources: [{ title: 'Slides', page: 4, start: 0, text: 'Cell wall' }],
    questions: [{ question: 'Which structure?', choices: ['Wall', 'Core'], correct: 0, source: 1, explanation: 'Support' }],
    plan: 'Read page four',
  } })
  render(<MemoryRouter initialEntries={['/library?mode=exam']}><Knowledge /></MemoryRouter>)
  fireEvent.click(await screen.findByLabelText('Slides'))
  fireEvent.click(screen.getAllByRole('button', { name: 'Exam prep' })[1])
  fireEvent.click(await screen.findByText('Wall'))
  expect(api.post).toHaveBeenCalledWith('/knowledge/study', { ids: ['a', 'b'], query: '', mode: 'exam' })
  expect(screen.getByText('Score 1 / 1')).toBeVisible()
  expect(screen.getByText(/Slides .* Page 4 \u00b7 Character 1/)).toBeVisible()
  expect(screen.getByText('Read page four')).toBeVisible()
})
