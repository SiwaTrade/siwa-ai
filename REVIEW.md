# Review checklist

## Public demo

Open the [passport](https://siwa-efcs-passport.pages.dev/), [clinic](https://siwa-efcs-clinic.pages.dev/) and [pharmacy](https://siwa-efcs-pharmacy.pages.dev/) in the same browser profile. See the [Cognizant output](live-results.txt), [Chrome report](live-browser-results.txt) and [test source](test/browser.mjs).

The Chrome test saves synthetic preferences once. On each recipient it checks for a missing passport in that origin's storage and observes the actual decision message from the passport. It compares the message with a known expected subset and the inspector, excluding the one-time request ID. The refusal case must contain no display settings. An automated test also checks that the peer consent prompt appears before the test accepts it.

The provider test uses a synthetic key intercepted by the test harness with an HTTP 401 response. It checks rejection and the absence of an automatic local fallback. Successful OpenRouter streaming still needs a separate live test with a real credential.

## Evidence boundaries

1. Verify the source in src, test and vendor. The builder produces network declarations and copies Cognizant's runtime unchanged. Compare the checker hash in the run with the pinned upstream script.
2. Read the scope line on each log. Local ports, shared GitHub Pages and independent public origins answer different questions. The official checker inspects published metadata and CORS. It cannot establish AI quality, user consent or accessibility.
3. For each site inspect Agent activity. The local path should show the website tool, a set of six decoder scores, the delegated network or specialist and a single accepted key. The first six scores are differences between yes and no logits, not probabilities or an accuracy measure. The second line shows the contribution from literal word overlap in the same setting order (larger buttons, plain language, step mode, text size, reduced motion, contrast). An invalid choice or failed inference must leave the manual controls usable.
4. For BYOK use a restricted test key in the web UI only. Inspect the outgoing OpenRouter request without copying authorization headers into evidence. Confirm streamed tool deltas, consent before a cross-origin peer load, and no user data in request text. Never attach credentials or full network exports.
5. Use separate origins to verify popup source, exact target origin, one-time request ID, two-minute caller timeout, denial, field deselection and undo. Check that no form values reach the model. The six permitted fields are text scale and five switches. Profiles are stored in localStorage on the passport origin. The recipient holds an approved subset in memory.
6. Test keyboard navigation, focus, 200% zoom, narrow widths, reduced motion, screen reader announcements and contrast manually. No WCAG certification or user study is claimed.

## Limits

Shared-origin demos have no storage boundary. Any script on the same origin can read its storage. The inspector shows the accepted data payload and excludes protocol fields such as the request ID. Preferences may reveal personal needs. The CDN and model hosts see requests when downloading software and weights. The optional provider can see the selected generic goal. A recipient cannot be forced to forget a value. Health history is never solicited or used as a prompt.

The optional six-option classifier combines a model score with word matching. The local adapter scripts the order of tool calls. The default published OpenRouter route requires a valid key. Missing keys stop before a request. The application asks permission before applying suggestions. Form guidance after two missing selections is a local counter and does not use an LLM. The deterministic glossary is separate. CRUSE is intentionally off. Independent competition review, remote API inference and accessibility verification require their own evidence.
