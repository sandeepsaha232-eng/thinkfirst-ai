# ThinkFirst tutoring API

All requests use HTTPS in production, same-origin `POST`, `Content-Type: application/json`, and a random UUID v4 `requestId`. Keep that ID for retries of the same request. Requests that change any field use a fresh ID.

| Endpoint | JSON request |
| --- | --- |
| `/api/session/start` | `{ "problemId": "binary-search", "requestId": "…" }` |
| `/api/session/message` | `{ "sessionId": "…", "requestId": "…", "action": "answer", "learnerMessage": "…" }` |
| `/api/session/solution` | `{ "sessionId": "…", "requestId": "…" }` |
| `/api/session/transcribe` | Raw `audio/wav` request body, with `x-thinkfirst-session-id`, `x-thinkfirst-request-id`, and optional `x-thinkfirst-language` headers |

Voice capture is a separate, non-mutating operation. It requires the active run’s HttpOnly cookie and same-origin request, accepts at most 2.5 MB of mono 16 kHz PCM WAV, and is limited to six requests per run per 15 minutes. The browser caps recordings at 75 seconds. A successful response is `{ "transcript": "…", "detectedLanguage": "Hindi", "detectedLanguageCode": "hi-IN", "mixedLanguage": true }`; uncertain language fields are `null`. The transcript is validated, but the learner must review/edit it and explicitly submit it through `/api/session/message`. Recording, playback, and transcription do not consume turns.

The endpoint sends inline audio to the existing server-configured Gemini model. It does not store raw audio or use the Gemini Files API. Google’s free tier may use API content to improve its products; see [Gemini API terms](https://ai.google.dev/gemini-api/terms), [model support and pricing](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite), and [API pricing](https://ai.google.dev/gemini-api/docs/pricing). Model/project quota and pricing depend on the secured deployment configuration and were not live-verified.

Start sets a run-specific HttpOnly cookie. The browser sends that cookie on later requests. An answer can be empty and is limited to 2,000 UTF-16 code units. Asking for a hint uses the message endpoint and consumes a learner turn. The server decides when clarification is appropriate. The solution endpoint consumes a turn for an active run. A replay request after authorized disclosure returns the same completed run without using a turn.

Responses carry `{ session, authorized, steps, solution }`. Both solution fields are null until the state machine authorizes the worked trace. `session` includes its ID, run status, response type, provider mode, turn and hint counts, hint limit, clarification count, action permissions, conversation history, and an optional final assessment with a label, summary, observed gap and one next step.

| HTTP status | Meaning |
| --- | --- |
| 400 or 415 | Invalid fields, size or media type. |
| 403 | Cross-origin access or an action refused after completion. |
| 409 | Concurrent update or mismatched reuse of a request ID. Retry the intended request or start a fresh run. |
| 410 | Run expired or the browser did not supply its matching cookie. |
| 429 | Rate limit. Wait before retrying. |
| 503 | Provider or storage failure. Retry the same request with its existing ID. |

The store expires runs after 30 minutes. Redis Lua compares the stored snapshot with the snapshot used to evaluate the attempt and preserves expiry on commit. Retrying a committed ID returns the current snapshot for that run. The server rejects client-supplied counters or permissions. Worked-solution responses are private and uncached.

Transcription errors are returned without recording a turn and do not include provider response bodies or credentials. The transcription module is separate from the tutoring provider and does not import the protected reference solution.

