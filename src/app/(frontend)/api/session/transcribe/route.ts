import { createTranscriptionHandler } from '../../../../../lib/tutor/transcription-http.ts'

export const runtime = 'nodejs'
export const maxDuration = 25
export const POST = createTranscriptionHandler()
