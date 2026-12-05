export const officialProblem = {
  id: 'binary-search', title: 'Official Binary Search challenge', description: 'The original Concept Card exercise.',
  values: [3, 8, 12, 17, 23, 31, 38, 42, 56], target: 31,
} as const

export const practiceProblems = [
  { id: 'easy', title: 'Easy', description: 'Trace a short array.', values: [4, 9, 15, 22], target: 15 },
  { id: 'medium', title: 'Medium', description: 'Follow a longer search range.', values: [2, 6, 10, 14, 19, 27, 33], target: 27 },
  { id: 'hard', title: 'Hard', description: 'Keep track of multiple boundary changes.', values: [-6, -1, 3, 10, 16, 25, 30, 43, 50, 62, 76, 89, 95], target: -1 },
  { id: 'first', title: 'Target at the beginning', description: 'Reason about the lower boundary.', values: [2, 5, 9, 14, 18, 21, 27], target: 2 },
  { id: 'last', title: 'Target at the end', description: 'Reason about the upper boundary.', values: [2, 5, 9, 14, 18, 21, 27], target: 27 },
  { id: 'absent', title: 'Target absent', description: 'Explain when the search stops.', values: [1, 4, 7, 10, 13], target: 6 },
  { id: 'single', title: 'Single element', description: 'Trace the smallest nonempty array.', values: [8], target: 8 },
  { id: 'empty', title: 'Empty array', description: 'Decide whether the loop runs.', values: [], target: 9 },
] as const

export const problems = [officialProblem, ...practiceProblems] as const
export type ProblemId = typeof problems[number]['id']
export type Problem = typeof problems[number]

export function findProblem(id: unknown) {
  return problems.find(problem => problem.id === id)
}

export const diagnosticConcepts = [
  ['sorted', 'Sorted-array requirement'],
  ['bounds', 'Initial search bounds'],
  ['midpoints', 'Midpoint calculation'],
  ['index', 'Index versus value'],
  ['direction', 'Search-range elimination'],
  ['updates', 'Boundary updates'],
  ['result', 'Final index or absent result'],
  ['termination', 'Termination conditions'],
  ['count', 'Comparison count'],
] as const

export type DiagnosticId = typeof diagnosticConcepts[number][0]
export type DiagnosticStatus = 'demonstrated' | 'needs-practice' | 'insufficient'
