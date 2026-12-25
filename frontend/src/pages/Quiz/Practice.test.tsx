import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { Practice } from './QuizPage'
import { submitAnswer } from '../../api/quiz'

vi.mock('../../api/quiz', () => ({ submitAnswer: vi.fn() }))

it('requires a successful answer and resets input between questions', async () => {
  vi.mocked(submitAnswer).mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue({ is_correct: true, correct_answer: '4', explanation: null })
  const items = ['first', 'second'].map(id => ({
    session_id: 'session',
    question: { id, question_type: 'short_answer' as const, difficulty: 'easy' as const,
      question_text: id, saved_for_review: false },
  }))
  render(<MemoryRouter><Practice items={items} title="Test" /></MemoryRouter>)
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '4' } })
  fireEvent.click(screen.getByText('Check'))
  await screen.findByRole('alert')
  expect(screen.queryByText('Next question')).toBeNull()
  fireEvent.click(screen.getByText('Check'))
  fireEvent.click(await screen.findByText('Next question'))
  expect(screen.getByRole('textbox')).toHaveValue('')
  expect(screen.getByText('second')).toBeTruthy()
  const calls = vi.mocked(submitAnswer).mock.calls
  expect(calls[0][2]).toEqual({ answer: '4', submission_id: expect.stringMatching(/^[a-f0-9]{32}$/) })
  expect(calls[1]).toEqual(calls[0])
})
