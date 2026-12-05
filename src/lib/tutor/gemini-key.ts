/**
 * Google has issued Gemini API keys in both the legacy alphanumeric format
 * and the newer AQ.<key> format. Do not reject a valid key before sending it
 * to Google just because the newer prefix contains a dot.
 */
export function isGeminiApiKey(value: string | undefined): value is string {
  return typeof value === 'string' && /^(?:AQ\.[A-Za-z0-9_-]+|[A-Za-z0-9_-]+)$/u.test(value.trim())
}
