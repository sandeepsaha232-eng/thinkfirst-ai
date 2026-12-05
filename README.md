# ThinkFirst AI

ThinkFirst AI is a Binary Search tutor for PromptWars’ *The AI Learning Companion — Teach, Don’t Tell* challenge. It gives the learner up to three turns to explain the official exercise, then reports what their reasoning demonstrated and suggests one next step.

## Run locally

Use the Node.js and pnpm versions in [`.mise.toml`](.mise.toml). With mise active, install the locked dependencies using `pnpm install --frozen-lockfile`. Copy [`.env.example`](.env.example) to `.env.local` and set `GEMINI_API_KEY` there. Keep the file private. `GEMINI_MODEL` defaults to `gemini-3.1-flash-lite`.

In Figma Make, use the project’s preview and server-side secret editor. Outside Make, start the public app with `THINKFIRST_PUBLIC_BUILD=1 pnpm dev` and open `http://localhost:3000` or the configured `PORT`. Development can use expiring in-memory test runs. Set both Upstash REST variables to develop against shared storage.

| Command | Purpose |
| --- | --- |
| `pnpm test` | Run deterministic route, storage and security tests with mocked provider responses. |
| `pnpm test:gemini` | Make real Gemini requests. Inject the key into the process using your secure environment. |
| `pnpm typecheck` | Type-check the Next.js project. |
| `pnpm build:public` | Build the public tutor using the Vercel route set. Set the Upstash variables before running the production server. |
| `figma make verify-deploy` | Inspect Make’s production routes from a connected Make environment. |

## Architecture

The existing React 19, Next.js App Router, TypeScript, Tailwind and motion interface calls same-origin POST route handlers. The official exercise and its public learning notes appear in the browser. Only the tutor server imports the worked trace and the assessment rubric.

Gemini receives the Concept Card, the grading rubric, permitted response types and relevant history. Learner content is passed separately as untrusted data. The response schema requires an intent, correctness judgment, checkpoint coverage, verbatim evidence, focus, response proposal, hint opening and next-step choice. The server checks the schema and matches evidence to learner text. It combines Gemini’s gap and hint choices with vetted phrasing from the card and renders assessments from the actual transition. Gemini has no authority to reveal the solution or change counters.

| Learner input | Server behaviour |
| --- | --- |
| Complete trace | End immediately and show Demonstrated Understanding with zero hints, or Developing after a hint. |
| Partial or incorrect trace, turns 1–2 | Offer a progressive hint. On turn 1, the tutor may instead ask a neutral question about genuinely ambiguous information. Only one hint remains if clarification was used. |
| Empty, off-topic or instruction override | Redirect and consume a learner turn without consuming a hint. On turn 3, also close the run with the worked solution and summary. |
| Explicit solution request or final unsuccessful attempt | End with the worked solution and Getting Started. Replay does not consume another turn. |
| Start New Run | Start a fresh session with new counters, context, and disclosure state. |

[API and storage details](TUTOR_API.md)

## Security, privacy and limitations

Sessions expire after 30 minutes. A run-specific HttpOnly cookie binds the browser to its run. The API enforces JSON input limits, same-origin browser requests, run and service rate limits, request idempotency and atomic transitions. In production, shared Redis storage keeps simultaneous serverless invocations consistent. Concurrent proposals can still use more than one provider request, but only one transition can commit to the same run revision.

The tutor keeps short-lived reasoning for follow-up context. The interface asks learners to omit personal data. The server removes common email and phone formats and never requests names, accounts or school records. Free-tier Gemini may use submitted content to improve its services. Use fictional, task-only inputs. Learner text is rendered as text and no learner code is executed.

The labelled rule-based fallback activates after network, quota or upstream service failures. It has narrower grading coverage than Gemini. Missing credentials and invalid model output give a retryable error with no committed turn. Prompt-injection tests exercise specific attacks. Structured outputs and server-enforced policy reduce exposure to others, while semantic grading can still be mistaken.

## Vercel deployment

1. Import the public [GitHub repository](https://github.com/sandeepsaha232-eng/thinkfirst-ai) into the personal Vercel Hobby project `thinkfirst-ai` with `main` as the production branch. Confirm that your usage qualifies for [Hobby](https://vercel.com/docs/plans/hobby).
2. Use the free [Gemini Developer API tier](https://ai.google.dev/gemini-api/docs/pricing) and an [Upstash Redis Free database](https://upstash.com/pricing/redis).
3. In Vercel’s secure Production environment settings, add `GEMINI_API_KEY`, `UPSTASH_REDIS_REST_URL`, and `UPSTASH_REDIS_REST_TOKEN`. Set the optional `GEMINI_MODEL` or `TUTOR_PUBLIC_ORIGIN` for a model change or proxy origin as needed.
4. The committed Vercel build command runs the mock suite and TypeScript checks before building the public route set. That route set builds the same tutor UI and API without the Figma-managed CMS routes, which require Make services. Inspect the route table for a static `/` and the three POST endpoints, then test the production URL from a signed-out browser.

## Verification

The local Node test suite passed 32 deterministic cases. It covers the prescribed flows, quota handling, malformed AI responses, concurrent requests, idempotency, isolated runs, and restricted worked-solution disclosure. The live Gemini test requires provider credentials and network access. The Vercel release and Make production-preview checks require their respective environments.

[Submission description, live demo and judge Q&A](SUBMISSION.md)

## Product experience

The public page links to the official challenge, Practice Arena, learning reports, NOVA, and the tutoring philosophy. The Reasoning Laboratory supports editable traces, keyboard submission, reduced motion, high contrast, and optional browser speech synthesis for visible tutor messages. Tools for playback, elimination shading and the worked table use server-authorized solution data.

The official exercise remains the Concept Card array and target. Eight separate Binary Search extensions cover difficulty and edge cases. The server derives references and binds a run to the selected problem and language. Set `THINKFIRST_DISABLE_PRACTICE=1` and rebuild to verify or publish the official challenge on its own.

Gemini scores the selected exercise in one structured request. The system prompt distinguishes untrusted learner text from rubric and session rules. The server validates checkpoints and exact evidence quotes, controls all solution and turn decisions, and publishes the qualitative Misconception Map only after completion. A deterministic recommendation links to one follow-up exercise where practice is enabled.

English, Hindi, and Bengali tutor messages use localized wording selected by the validated response. The official Concept Card, practice problems and worked replay are presented in English. Speech requires a matching browser voice. Assessment depends on access to a working Gemini key and model. During qualifying outages, the existing rule-based fallback applies only to the official English exercise.
