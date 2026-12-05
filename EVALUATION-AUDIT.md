# ThinkFirst AI evaluation audit

## Scope

The review used the official 13-page problem statement, public source, and the unauthenticated deployment. The technical material uses the same public routes and session behaviour for all readers.

| Area | Observation | Evidence or follow-up |
| --- | --- | --- |
| Mandatory flow | The official question, turn and hint limits, disclosure gates and fresh-run behaviour have executable checks. | [Requirement matrix](EVALUATION.md) |
| Educational intelligence | Structured Gemini output selects validated evidence and an adaptive focus. Renders of hints, grading and recommendations are covered with controlled outputs. | Live production Gemini configuration is the release blocker for semantic evaluation. |
| Innovation and experience | NOVA, the worksheet, visual replay, diagnostics and edge-case practice are exposed through normal navigation. | [Technical Showcase](https://thinkfirst-ai-coral.vercel.app/technical-showcase) · [browser smoke](scripts/browser-smoke.mjs) |
| Architecture | Server-owned revisions and an expiring lease separate model calls from committed state. | [State machine](src/lib/tutor/flow.ts) · [Redis lease](src/lib/tutor/store.ts) |
| Security | Before the lease, two simultaneous submissions could contact Gemini before one lost the commit race. Reservation and ownership checks now reject the concurrent call before it reaches the model. | Tests cover distinct submissions, concurrent duplicate IDs, stale leases, state forgery, provider-body sanitization and solution disclosure. |
| Testing | A public build reports the tests that ran for that build. Real Gemini, browser smoke and mocked policy checks have separate labels. | [Manifest](https://thinkfirst-ai-coral.vercel.app/evaluation.json) · [CI runs](https://github.com/sandeepsaha232-eng/thinkfirst-ai/actions) |
| Build output | The production build route table marked the home, showcase, manifest, sitemap and robots routes static. Session APIs remain dynamic. | Inspect the public build step in the linked CI run. |
| Reliability | Timeouts, bounded requests and clear configuration error states preserve the run. A failed lease release expires automatically. | [HTTP workflow](src/lib/tutor/http.ts) |
| Accessibility | Navigation and handbook text are rendered without JavaScript. Mobile and reduced-motion checks exercise responsive navigation and the lab. | Browser checks are finite. A live check found an early click could arrive before hydration. Interactive landing controls now wait for the client while content and links render immediately. Full assistive-technology and contrast audits remain open. |
| Performance | The practice workspace limits animation intensity and the hero observes viewport visibility. Browser smoke records Chromium DOM load time under the runner’s own conditions. | No Lighthouse or field-performance score is claimed. |
| Documentation | Evidence links connect the public metadata, requirement matrix, test suite, and implementation. | [README](README.md) · [Build manifest source](src/lib/evaluation/evidence.ts) |

## Release decision

The evidence layer and deterministic flow are suitable for independent inspection. Full challenge readiness requires a successful live Gemini grading run using the production configuration. The local Figma verification command and npm registry were unavailable in this workspace. Vercel build results and the published route checks provide separate deployment evidence.
