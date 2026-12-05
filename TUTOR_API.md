# ThinkFirst tutoring API

All requests use HTTPS in production, same-origin `POST`, `Content-Type: application/json`, and a random UUID v4 `requestId`. Keep that ID for retries of the same request. Requests that change any field use a fresh ID.

| Endpoint | JSON request |
| --- | --- |
| `/api/session/start` | `{ "problemId": "binary-search", "requestId": "…" }` |
| `/api/session/message` | `{ "sessionId": "…", "requestId": "…", "action": "answer", "learnerMessage": "…" }` |
| `/api/session/solution` | `{ "sessionId": "…", "requestId": "…" }` |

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

