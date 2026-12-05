import { createHandler } from '../../../../../lib/tutor/http.ts'

export const runtime = 'nodejs'
export const maxDuration = 25
export const POST = createHandler('solution')
