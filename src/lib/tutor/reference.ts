import { conceptCard, solution } from './card.ts'
import { findProblem, officialProblem, type ProblemId } from './problems.ts'
import type { Step } from '../../app/(frontend)/session.ts'

export function reference(problemId: ProblemId = officialProblem.id) {
  const problem = findProblem(problemId) ?? officialProblem
  const steps: Step[] = []
  let low = 0
  let high = problem.values.length - 1
  let finalIndex = -1
  while (low <= high) {
    const mid = Math.floor((low + high) / 2)
    const value = problem.values[mid]
    const nextLow = value < problem.target ? mid + 1 : low
    const nextHigh = value > problem.target ? mid - 1 : high
    const explanation = value === problem.target
      ? `Array[${mid}] is ${value}. The target is at index ${mid} after inspecting ${steps.length + 1} midpoint elements.`
      : `Array[${mid}] is ${value}. The target is ${value < problem.target ? 'greater' : 'smaller'}, so set ${value < problem.target ? 'low to ' + nextLow : 'high to ' + nextHigh}.`
    steps.push({ low, high, mid, explanation })
    if (value === problem.target) {
      finalIndex = mid
      break
    }
    low = nextLow
    high = nextHigh
  }
  const conclusion = finalIndex !== -1
    ? `Found at index ${finalIndex} after ${steps.length} midpoint inspections.`
    : `The active range is empty (low = ${low}, high = ${high}). Return −1 after ${steps.length} midpoint inspections.`
  return { steps: problem.id === officialProblem.id ? solution : steps, finalIndex, conclusion }
}

export function rubric(problemId: ProblemId) {
  const problem = findProblem(problemId) ?? officialProblem
  if (problem.id === officialProblem.id) return conceptCard
  const { steps, conclusion } = reference(problem.id)
  return `${conceptCard.split('Official exercise:')[0]}Practice array: [${problem.values.join(', ')}], target ${problem.target}.
Initial low = 0, high = ${problem.values.length - 1}.
${steps.map(step => `low=${step.low}, high=${step.high}, mid=${step.mid}. ${step.explanation}`).join('\n')}
${conclusion}
Check bounds, midpoint indices and values, boundary updates, final result, and inspection count. For an immediately empty range, accept a correct explanation that no midpoint or update is possible. Equivalent reasoning and tables are valid.`
}
