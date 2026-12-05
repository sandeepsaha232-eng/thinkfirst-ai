import type { Step } from '../../app/(frontend)/session.ts'

export const solution: Step[] = [
  { low: 0, high: 8, mid: 4, explanation: 'Array[4] is 23. The target is greater, so set low to mid + 1 = 5.' },
  { low: 5, high: 8, mid: 6, explanation: 'Array[6] is 38. The target is smaller, so set high to mid − 1 = 5.' },
  { low: 5, high: 5, mid: 5, explanation: 'Array[5] is 31. The target is at zero-based index 5 after inspecting 3 middle elements.' },
]

export const redirect = 'Use this turn to explain how Binary Search finds the target in the array.'
export const clarification = 'Could you spell out the reasoning or steps you intended in your previous message?'

export const checkpoints = ['bounds', 'midpoints', 'updates', 'result', 'count'] as const
export const gaps = [...checkpoints, 'linear', 'direction', 'index', 'sorted', 'termination', 'unspecified'] as const
export type Gap = typeof gaps[number]

export const guidance = {
  bounds: {
    label: 'the initial search bounds',
    hint: ['Which part of the array is still possible before any comparisons?', 'Use the positions at the two ends of the full array as the initial boundaries. Which positions are those?'],
    next: 'Trace the same search again, writing the starting boundaries before you calculate any midpoint.',
  },
  midpoints: {
    label: 'the midpoint calculations and inspected values',
    hint: ['What happens when you take the floor of the average of the current boundaries?', 'Recompute the midpoint from the updated bounds after each comparison, then read the value at that position.'],
    next: 'Make a trace with separate columns for the current midpoint index and the value stored there.',
  },
  updates: {
    label: 'the boundary updates after comparisons',
    hint: ['For each comparison, which boundary has to move to exclude the portion you just ruled out?', 'When discarding the midpoint and a half, move the appropriate boundary to the adjacent position on the retained side.'],
    next: 'Repeat the trace and write the boundary assignment next to each unsuccessful comparison.',
  },
  result: {
    label: 'the zero-based position where the search stops',
    hint: ['What does the midpoint position represent when the comparison matches?', 'Keep the matching midpoint index separate from the value stored in that slot when you report the result.'],
    next: 'Trace the search for the first item in the same array and report its zero-based index.',
  },
  count: {
    label: 'the number of inspected midpoint elements',
    hint: ['Which comparisons should contribute to the total number of inspections?', 'Count every value inspected at a midpoint, including the matching comparison that ends the search.'],
    next: 'Repeat the trace and make one tally mark whenever you compare the target against a midpoint value.',
  },
  linear: {
    label: 'jumping to a midpoint instead of scanning each element',
    hint: ['You are describing Linear Search: it checks elements one by one until 31 appears. That would find the target, but this exercise asks for Binary Search on the sorted array. Which position is in the middle of the full range?', 'You identified Linear Search correctly. Now compare it with Binary Search: this array has nine positions. Which midpoint should Binary Search inspect first, and what value is at that position?'],
    next: 'On the same array, list only the positions checked by Binary Search and compare that trace with a sequential scan.',
  },
  direction: {
    label: 'choosing which side can still contain the target',
    hint: ['What does the order of the values tell you about the side you can discard?', 'Use the comparison to retain the side where values could still equal the target, then exclude the midpoint already inspected.'],
    next: 'For each unsuccessful comparison, mark the discarded side and explain why its values cannot match.',
  },
  index: {
    label: 'distinguishing positions from stored values',
    hint: ['Which quantity names a position, and which quantity do you compare with the target?', 'Calculate the midpoint using the boundary indices, then use that index to look up the value for your comparison.'],
    next: 'Write the midpoint index and the corresponding array value in separate columns for every iteration.',
  },
  sorted: {
    label: 'why sorted order makes it safe to discard a half',
    hint: ['What do you know about the values on either side of the midpoint in this sorted array?', 'Use ascending order to rule out all positions whose values must be on the wrong side of the target.'],
    next: 'Explain why discarding a whole half would be unsafe if the same values were unsorted.',
  },
  termination: {
    label: 'recognising when the search stops',
    hint: ['What could make another midpoint comparison unnecessary?', 'Check for equality first. If the search continues, decide whether the boundary positions still describe a valid range.'],
    next: 'Trace a search for 6 in the same array and identify exactly when the remaining range becomes empty.',
  },
  unspecified: {
    label: 'a complete trace of the search',
    hint: ['How would you calculate the first midpoint before comparing its element with the target?', 'After your first comparison, keep only the still-possible side and recompute the midpoint from the new bounds.'],
    next: 'Write a row for each iteration, recording the bounds, midpoint, value, and decision.',
  },
} satisfies Record<Gap, {label: string; hint: [string, string]; next: string}>

export const extension = 'Trace a search for 6 in the same array and explain when the search stops.'
export const alternateExtension = 'Trace a search for the last element in the same array and explain each eliminated range.'

export const conceptCard = `Binary Search finds an item in an ascending sorted array of distinct elements. Indexing is zero-based.
Set low to the first index and high to the last. While low <= high, calculate mid = floor((low + high) / 2).
Compare array[mid] with the target. On equality, stop and return mid. When array[mid] < target, set low = mid + 1.
When array[mid] > target, set high = mid - 1. If low > high the target is absent.
Sorted order lets each comparison discard about half the remaining range. Iterative time O(log n), auxiliary space O(1).
Official exercise: [3, 8, 12, 17, 23, 31, 38, 42, 56], target 31.
Official trace (low, high, mid, value, decision): (0, 8, 4, 23, low=5); (5, 8, 6, 38, high=5); (5, 5, 5, 31, found).
Expected: index 5, three inspected elements. Accept equivalent wording, prose, and tables.
A correct answer covers initial bounds, all midpoint indices AND values, both boundary updates, final index, and inspection count.
A correct trace can demonstrate the method implicitly. An explicit contradiction about sortedness, midpoint, or termination makes the attempt incorrect.`
