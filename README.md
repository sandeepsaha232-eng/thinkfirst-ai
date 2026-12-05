# ThinkFirst AI

## Product overview

ThinkFirst AI teaches the reasoning behind Binary Search. Learners explain what they inspect and how the bounds change. NOVA evaluates the explanation, guides incomplete attempts, and records what the learner demonstrated in an anonymous run.

## Live deployment

[Open ThinkFirst AI](https://thinkfirst-ai-coral.vercel.app/) · [Technical Showcase](https://thinkfirst-ai-coral.vercel.app/technical-showcase) · [Evaluation manifest](https://thinkfirst-ai-coral.vercel.app/evaluation.json)

## Official challenge compliance

The official run uses the original Concept Card and its exact array and target. The server enforces at most three turns, two progressive hints and one neutral clarification. If clarification is used, the run has at most one hint. Empty, off-topic and instruction-override messages spend a turn without spending a hint. An explicit solution request and an unsuccessful final turn authorize the worked trace. The completed run shows an official understanding label and one next step.

The [requirement matrix](EVALUATION.md) records verification separately for each requirement. **Production Gemini grading is blocked at configuration validation.** Mock-provider results establish application behaviour under defined model outputs.

## Unique product differentiators

| Feature | What it makes possible | Implementation |
| --- | --- | --- |
| NOVA | See whether the tutor is listening, evaluating, providing guidance, or completing a run. Visual state follows the current run. | [Companion and workspace](<src/app/(frontend)/think-first.tsx>) |
| Reasoning Canvas | Draft bounds, midpoint comparisons, and decisions before submitting. | [Trace builder](<src/app/(frontend)/trace-builder.tsx>) |
| Misconception Map and Learning Insights | See demonstrated skills, observed gaps, and insufficient evidence after a run. | [Assessment](src/lib/tutor/flow.ts) |
| Adaptive Practice | Follow one recommended next step into a separate exercise when Practice Arena is enabled. | [Assessment and catalogue](src/lib/tutor/problems.ts) |
| Practice Arena | Practise Binary Search on independent cases, including empty and absent-target arrays. | [Computed reference traces](src/lib/tutor/reference.ts) |
| Solution Replay | Step through authorized comparisons and see how the range changes. | [Replay controls](<src/app/(frontend)/think-first.tsx>) |
| Multilingual tutoring and read-aloud | Choose English, Hindi, or Bengali tutor wording. Speech uses an available browser voice. | [Tutor wording](src/lib/tutor/tutor-copy.ts) |
| Continuous motion | Maintain a shared visual identity throughout learning with motion controls. | [Animation styles](<src/app/(frontend)/styles.css>) |

## How NOVA teaches

A learner writes their explanation or drafts a structured trace. Gemini receives the selected Concept Card rubric, current submission, and relevant earlier attempts. It returns a structured assessment and hint focus. The server chooses vetted, progressively more informative wording. It checks evidence quotes against the learner’s submitted text and applies the official grading and disclosure rules. [Provider](src/lib/tutor/provider.ts) · [State machine](src/lib/tutor/flow.ts)

## Architecture diagram

```mermaid
flowchart LR
    Browser["Browser and NOVA"] --> Route["Next.js session API"]
    Route --> Redis["Upstash Redis"]
    Route --> Rules["Tutoring rules"]
    Rules --> Card["Concept Card and reference"]
    Rules --> Gemini["Gemini evaluation"]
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

| Check | Evidence |
| --- | --- |
| Application policy, mocked model and security | Build-produced counts appear in the [manifest](https://thinkfirst-ai-coral.vercel.app/evaluation.json). Run locally with `pnpm test`. |
| Real Gemini | Separate `pnpm test:gemini` check. The last production browser submission failed configuration validation, and a passing live result has yet to be recorded. |
| Browser and CI | [GitHub Actions](https://github.com/sandeepsaha232-eng/thinkfirst-ai/actions) is the source for workflow results. The [evaluation matrix](EVALUATION.md) records hands-on checks and local limitations. |

## Local development instructions

Use Node.js 24.22.3 and pnpm 10.34.3 from [.mise.toml](.mise.toml).

```sh
pnpm install --frozen-lockfile
cp .env.example .env.local
THINKFIRST_PUBLIC_BUILD=1 pnpm dev
pnpm typecheck
pnpm build:public
```

The public build runs policy and mock tests before compilation and records their actual result in the build’s evaluation manifest. Local development can use the in-memory session store. The production runtime uses Upstash.

## Environment variable configuration

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Server-only Gemini API key |
| `GEMINI_MODEL` | Optional model override. The default is in [provider.ts](src/lib/tutor/provider.ts). |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Server-side Redis connection for production runs and rate limiting |
| `TUTOR_PUBLIC_ORIGIN` | Optional additional trusted origin for a reverse proxy |
| `THINKFIRST_DISABLE_PRACTICE` | Set to `1` before building to expose only the official exercise |

Use the deployment platform’s secure environment settings for credentials. [Environment examples](.env.example)

## Evaluation guide

Open the [Technical Showcase](https://thinkfirst-ai-coral.vercel.app/technical-showcase) for repeatable scenarios, or use [EVALUATION.md](EVALUATION.md) for requirements, test names, procedures, and outcomes. All scenarios use the public product flow. The [submission notes](SUBMISSION.md) include the project description and demonstration outline.

## Known limitations

- Live model grading remains blocked until production has a valid Gemini key and model. Configuration or invalid-model-response errors preserve the draft and turn.
- The labelled rule-based fallback is limited to the official English exercise during qualifying provider failures.
- Hindi and Bengali tutor wording is available. The official written material and worked replay remain English. Browser speech requires a matching voice.
- Tests cover representative state transitions and override attempts. They cannot certify semantic grading, complete security coverage, or accessibility across every device.
- The optional code-execution stretch goal is outside this implementation.
