# ThinkFirst AI

## Product overview

ThinkFirst AI teaches the reasoning behind Binary Search. Learners explain what they inspect and how the bounds change. NOVA evaluates the explanation, guides incomplete attempts, and records what the learner demonstrated in an anonymous run.

## Live deployment

[Open ThinkFirst AI](https://thinkfirst-ai-coral.vercel.app/) · [Technical Showcase](https://thinkfirst-ai-coral.vercel.app/technical-showcase) · [Evaluation manifest](https://thinkfirst-ai-coral.vercel.app/evaluation.json)

## Official challenge compliance

The official run uses the original Concept Card and its exact array and target. The server enforces at most three turns, two progressive hints and one neutral clarification. If clarification is used, the run has at most one hint. Empty, off-topic and instruction-override messages spend a turn without spending a hint. An explicit solution request and an unsuccessful final turn authorize the worked trace. The completed run shows an official understanding label and one next step.

The [requirement matrix](EVALUATION.md) records verification separately for each requirement. The previous Gemini configuration failure was caused by rejecting Google’s newer `AQ.` API-key format before requests reached Gemini. Source now accepts both that format and legacy keys. Live local tutor grading and generated-English-audio transcription both passed after the fix; production still needs this change deployed.

## Unique product differentiators

| Feature                                    | What it makes possible                                                                                                                                                                               | Implementation                                                                                                                |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| NOVA                                       | See whether the tutor is listening, evaluating, providing guidance, or completing a run. Visual state follows the current run.                                                                       | [Companion and workspace](<src/app/(frontend)/think-first.tsx>)                                                               |
| Reasoning Canvas                           | Draft bounds, midpoint comparisons, and decisions before submitting.                                                                                                                                 | [Trace builder](<src/app/(frontend)/trace-builder.tsx>)                                                                       |
| Misconception Map and Learning Insights    | See demonstrated skills, observed gaps, and insufficient evidence after a run.                                                                                                                       | [Assessment](src/lib/tutor/flow.ts)                                                                                           |
| Adaptive Practice                          | Follow one recommended next step into a separate exercise when Practice Arena is enabled.                                                                                                            | [Assessment and catalogue](src/lib/tutor/problems.ts)                                                                         |
| Practice Arena                             | Practise Binary Search on independent cases, including empty and absent-target arrays.                                                                                                               | [Computed reference traces](src/lib/tutor/reference.ts)                                                                       |
| NOVA Voice Reasoning — Speak Your Thoughts | Record an explanation, review/edit the automatically detected transcript and language, then explicitly submit it through the same assessment flow. Recording and transcription use no learner turns. | [Voice recorder](<src/app/(frontend)/voice-answer.tsx>) · [Isolated transcription route](src/lib/tutor/transcription-http.ts) |
| Multilingual tutoring and read-aloud       | Hinglish is the default; learners can choose English, Hindi, or Bengali. Browser speech is optional and uses an installed, matching voice.                                                           | [Tutor wording](src/lib/tutor/tutor-copy.ts)                                                                                  |
| Solution Replay                            | Step through authorized comparisons and see how the range changes.                                                                                                                                   | [Replay controls](<src/app/(frontend)/think-first.tsx>)                                                                       |
| Continuous motion and navigation           | Keep the galaxy through the homepage and workspace, collapse the navbar while scrolling down, and move between sections smoothly. Motion controls respect reduced-motion preferences.                | [Animation and navigation](<src/app/(frontend)/think-first.tsx>)                                                              |

## How NOVA teaches

A learner writes, records a voice explanation, or drafts a structured trace. Voice capture uses `MediaRecorder` and a Web Audio analyser; the browser normalizes a short recording to 16 kHz mono WAV. A cookie-bound, rate-limited transcription endpoint sends inline audio to the existing configured audio-capable Gemini model, validates the transcript and language fields, and does not access the solution reference or mutate learner state. The learner reviews and edits the transcript before explicitly submitting it. The existing tutor then receives the same Concept Card rubric, submission, and relevant earlier attempts as typed reasoning. It returns a structured assessment and hint focus; the server chooses vetted wording and applies the same grading, turn, hint, and disclosure rules. [Voice recorder](<src/app/(frontend)/voice-answer.tsx>) · [Transcription endpoint](src/lib/tutor/transcription-http.ts) · [Assessment provider](src/lib/tutor/provider.ts) · [State machine](src/lib/tutor/flow.ts)

## Architecture diagram

```mermaid
flowchart LR
    Browser["Browser and NOVA"] --> Route["Next.js session API"]
    Browser --> Audio["Same-origin transcription API"]
    Audio --> Gemini["Configured Gemini audio model"]
    Route --> Redis["Upstash Redis"]
    Route --> Rules["Tutoring rules"]
    Rules --> Card["Concept Card and reference"]
    Rules --> Gemini
    Rules --> Report["Authorized response"]
    Report --> Browser
```

The home page, Technical Showcase and evaluation metadata are pre-rendered. Anonymous session mutations run in the Next.js server. [API contract](TUTOR_API.md)

## AI orchestration workflow

1. Validate the request, session ownership and idempotency record.
2. Reserve the current run revision and consider deterministic handling for empty messages, known overrides and explicit solution requests.
3. For substantive turns, call Gemini once with the selected rubric and validate intent, checkpoints, and exact evidence quotes.
4. Apply the hint, clarification, assessment, or solution policy and atomically commit the next state.
5. Return the same committed state for a retried request ID. An unfinished concurrent submission can be retried after the prior request resolves.

## Security architecture

Keys are read server-side. The API validates same-origin browser requests, payload size, ownership and request IDs. Sessions are bound to HttpOnly cookies, expire after 30 minutes, and use rate limits plus an expiring per-run lease. Trust decisions and reference solutions stay on the server. A provider rejection is translated into a sanitized error, and learner code is never executed. [Session routes](src/lib/tutor/http.ts) · [Redis primitives](src/lib/tutor/store.ts) · [Audit and boundaries](EVALUATION-AUDIT.md)

## Automated testing results

| Check                                         | Evidence                                                                                                                                                                                                             |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Application policy, mocked model and security | Build-produced counts appear in the [manifest](https://thinkfirst-ai-coral.vercel.app/evaluation.json). Run locally with `pnpm test`.                                                                                |
| Real Gemini                                   | `node --env-file=.env --test tests/gemini.live.mjs` exercises the configured live tutor with complete and partial traces. Live complete-trace grading passed after the key-format fix.                               |
| Voice provider                                | `pnpm test` mocks audio and provider replies. A generated English speech sample passed live transcription; physical microphone recordings and live speech in Hindi, Bengali, and Hinglish still need device testing. |
| Browser smoke                                 | `node scripts/browser-smoke.mjs` checks routes, desktop and mobile flows, scroll-aware navigation, card interaction, motion controls, and reduced-motion behavior.                                                   |
| Browser and CI                                | [GitHub Actions](https://github.com/sandeepsaha232-eng/thinkfirst-ai/actions) is the source for workflow results. The [evaluation matrix](EVALUATION.md) records hands-on checks and local limitations.              |

## Voice testing steps

Automated voice coverage uses mocked audio and Gemini responses. To verify the complete flow with a real microphone and live transcription:

1. Configure `GEMINI_API_KEY` and the production Upstash variables in the local environment (or use the connected deployment). Keep credentials server-side; do not add them to this repository.
2. Open the app over `localhost` or HTTPS, start a learning run, and choose **Voice Answer**. Allow microphone access when the browser asks.
3. Record a short explanation in English, Hindi, Bengali, and Hinglish, stopping after each clip. Check the detected language and transcript, edit the transcript, then submit it explicitly.
4. Confirm that recording, transcription, retry, and transcript editing leave the learner-turn counter unchanged; only **Submit My Reasoning** should increment it once.
5. Deny microphone access, record silence, and simulate an unavailable transcription service. Confirm each failure leaves the typed answer usable and does not consume a learner turn. Check the transcription endpoint’s rate limit separately by making more than six requests within 15 minutes; it should return `429` without changing the learner run.
6. Repeat at a narrow mobile viewport. The recorder controls and transcript editor should remain reachable without horizontal scrolling.

The live local checks use the configured server-side Gemini key; they do not expose it to the browser. A generated English speech sample passed transcription, but physical microphone capture and speech in all four languages still need the manual check above. Deploy this source fix before testing the hosted site again.

## Safe GitHub sync and push plan

The local `origin` is `git@github.com:sandeepsaha232-eng/thinkfirst-ai.git`. Work is based on fetched `origin/main` in a `codex/` feature branch; push changes as a regular branch update and never force-push. Keep `.env.local` and credentials out of commits.

## Local development instructions

Use Node.js 24.22.3 and pnpm 10.34.3 from [.mise.toml](.mise.toml).

```sh
pnpm install --frozen-lockfile
cp .env.example .env.local
THINKFIRST_PUBLIC_BUILD=1 pnpm dev
pnpm test
pnpm typecheck
pnpm dlx oxlint@1.50.0 src/lib/evaluation src/lib/tutor scripts
pnpm build:public
```

The public build runs policy and mock tests before compilation and records their actual result in the build’s evaluation manifest. Local development can use the in-memory session store. The production runtime uses Upstash.

## Environment variable configuration

| Variable                                             | Purpose                                                                              |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `GEMINI_API_KEY`                                     | Server-only Gemini API key                                                           |
| `GEMINI_MODEL`                                       | Optional model override. The default is in [provider.ts](src/lib/tutor/provider.ts). |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Server-side Redis connection for production runs and rate limiting                   |
| `TUTOR_PUBLIC_ORIGIN`                                | Optional additional trusted origin for a reverse proxy                               |
| `THINKFIRST_DISABLE_PRACTICE`                        | Set to `1` before building to expose only the official exercise                      |

Use the deployment platform’s secure environment settings for credentials. [Environment examples](.env.example)

## Evaluation guide

Open the [Technical Showcase](https://thinkfirst-ai-coral.vercel.app/technical-showcase) for repeatable scenarios, or use [EVALUATION.md](EVALUATION.md) for requirements, test names, procedures, and outcomes. All scenarios use the public product flow. The [submission notes](SUBMISSION.md) include the project description and demonstration outline.

## Known limitations

- Live model grading remains blocked until production has a valid Gemini key and model. Configuration or invalid-model-response errors preserve the draft and turn.
- The labelled rule-based fallback is limited to the official English exercise during qualifying provider failures.
- English, Hindi, Bengali, and Hinglish tutor wording is available. The official challenge and worked replay remain in English. Browser speech requires a matching installed voice.
- Gemini’s dedicated 3.5 Transcribe model is documented for automatic detection across 85+ languages and code-switching, but uses the Files API. NOVA reuses the configured `GEMINI_MODEL` (default `gemini-3.1-flash-lite`) with inline WAV audio to avoid provider file uploads. The model documentation confirms audio input; live ASR quality, quota, and billing have not been tested for this deployment. See [Gemini audio](https://ai.google.dev/gemini-api/docs/audio), [transcription](https://ai.google.dev/gemini-api/docs/transcribe), [model support and pricing](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite), and [API pricing](https://ai.google.dev/gemini-api/docs/pricing). A configured Google project may incur charges according to its tier. Google documents that free-tier API content may be used to improve its products.
- Tests cover representative state transitions and override attempts. They cannot certify semantic grading, complete security coverage, or accessibility across every device.
- The optional code-execution stretch goal is outside this implementation.
