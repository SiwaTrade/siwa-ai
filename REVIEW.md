# Review checklist

## Public demo

Open the [passport](https://siwa-efcs-passport.pages.dev/), [clinic](https://siwa-efcs-clinic.pages.dev/) and [pharmacy](https://siwa-efcs-pharmacy.pages.dev/) in the same browser profile. See the [Cognizant output](live-results.txt), [Chrome report](live-browser-results.txt) and [test source](test/browser.mjs).

The Chrome test saves synthetic preferences once. On each recipient it checks for a missing passport in that origin's storage and observes the actual decision message from the passport. It compares the message with a known expected subset and the inspector, excluding the one-time request ID. The refusal case must contain no display settings. An automated test also checks that the peer consent prompt appears before the test accepts it.

## Private agent context

1. Save the default passport. Share text size and larger buttons at the clinic. At the pharmacy, share only plain language. Open each **Privacy inspector** before using the assistant. At this point only the local rule has run.
2. Choose **Try the agent check**, **On this device** and **Get suggestion**. Decline the separate peer prompt. No peer context should be created. Start a new run and allow it once. The permission lists only the settings this site received.
3. Compare the recorded caller and peer contexts in [the Chrome log](live-browser-results.txt). The [test observer](test/sly-data.mjs) records the Engine's inputs on each side before checking the UI. It uses sample preferences in a fresh browser. The caller gets those preferences and a synthetic control. The peer must get only `access_needs` with exactly the approved subset.
4. Compare the redacted `remote_call` and the correlated `sly_data_accepted` event. The inspector keeps the original popup payload separate. Undo and run again. Neither network should receive private keys. The intercepted provider test covers this last step.
5. Inspect the check for private field names, the test control, scale and synthetic key in intercepted model request bodies. It checks those markers only. Supported setting names are public. The real on-device model and the simulated provider stream are separate parts of the suite. OpenRouter with a real key remains unverified.

## Release check

Use the Cloudflare links above. The production footer must link to [f49b96487b](https://github.com/SiwaTrade/siwa-ai/tree/f49b96487b720ae7a3722e858ef01afd4cff5213) on all three pages. The [audit](.github/workflows/audit-release.yml) builds the pinned GitHub revision and compares served files byte by byte via SHA-256. It checks the public index at the root URL, follows the same-origin bridge redirect, and excludes Cloudflare's configuration file from the digest list. A later documentation commit is expected. An application change requires a new source revision, three fresh builds, three uploads, a new pin and a passing audit.

## OpenRouter test boundaries

The Chrome test intercepts a synthetic HTTP 401 and a scripted HTTP 200 event stream. The latter exercises four calls, a catalog read, specialist delegation and a valid result through the reference client. These fixtures do not contact OpenRouter. They measure integration, not the behavior of a free provider.

For an actual provider check, open the passport in a clean browser, select **Find a setting with Siwa AI**, leave OpenRouter selected and enter a restricted test key directly into the masked field. Choose **Get suggestion**. Only copy the JSON under **OpenRouter run summary** after the field clears. Do not share keys, screenshots of credentials, browser network archives, authorization headers, request bodies or raw traces. The summary is a client-side observation, not independent proof of the provider's identity.

Check for a valid suggestion, model replies with identifiers, streamed text, a catalog read, a completed specialist and no HTTP errors. Repeat from a partner to check consent and the peer count. A valid setting alone does not establish tool calling. Record failures as well as successes. Do not enable a fallback to conceal a failed run.

## Browser coverage

The [browser suite](test/browser.mjs) exercises consent and origin separation in Chrome, Firefox and WebKit. Only Chrome exercises the synthetic remote responses and the actual local model. The [keyboard suite](test/access.mjs) uses a fresh Chrome context with reduced motion. Check all items marked for review using a human tester. Desktop WebKit on Linux is not the Safari application.

### Targeted checks

In the [demo test](test/demo.mjs), each site receives a different approved subset from one synthetic passport. The test also closes a popup, disables sharing an empty selection, reloads recipients and checks the optional one-step flow. It samples text contrast on the passport artwork at four viewport widths and computes CSS text contrast for selected dialog elements. This partial check supplements axe. It cannot establish universal contrast or screen reader support.

### Independently inspect the result

- [Source used by all three footers](https://github.com/SiwaTrade/siwa-ai/tree/f49b96487b720ae7a3722e858ef01afd4cff5213)
- [Private agent context release audit](https://github.com/SiwaTrade/siwa-ai/actions/runs/49553033913)
- [Initial passing run on the compatible Linux image](https://github.com/SiwaTrade/siwa-ai/actions/runs/49446141825)
- [Expanded run including the two different permissions](https://github.com/SiwaTrade/siwa-ai/actions/runs/49447195598)
- [Digests](release-hashes.txt) · [Cognizant](live-results.txt) · [Chrome](live-browser-results.txt) · [Firefox](firefox-results.txt) · [WebKit](webkit-results.txt) · [Axe and keyboard](accessibility-results.txt) · [Demo and contrast](demo-results.txt) · [Unit suite](test-results.txt)

## Evidence boundaries

1. Verify the source in src, test and vendor. The builder produces network declarations and copies Cognizant's runtime unchanged. Compare the checker hash in the run with the pinned upstream script.
2. Read the scope line on each log. Local ports, shared GitHub Pages and independent public origins answer different questions. The official checker inspects published metadata and CORS. It cannot establish AI quality, user consent or accessibility.
3. For each site inspect Agent activity. The local path should show the website tool, a set of six decoder scores, the delegated network or specialist and a single accepted key. The first six scores are differences between yes and no logits, not probabilities or an accuracy measure. The second line shows the contribution from literal word overlap in the same setting order (larger buttons, plain language, step mode, text size, reduced motion, contrast). An invalid choice or failed inference must leave the manual controls usable.
4. For BYOK use a restricted test key in the web UI only. Use the summary above and verify consent before a cross-origin peer load. Audit request bodies in the synthetic harness only. Never attach credentials or full network exports.
5. Use separate origins to verify popup source, exact target origin, one-time request ID, two-minute caller timeout, denial, field deselection and undo. Check that no form values reach the model. The six permitted fields are text scale and five switches. Profiles are stored in localStorage on the passport origin. The recipient holds an approved subset in memory.
6. Test keyboard navigation, focus, 200% zoom, narrow widths, reduced motion, screen reader announcements and contrast manually. No WCAG certification or user study is claimed.

## Limits

Shared-origin demos have no storage boundary. Any script on the same origin can read its storage. The inspector shows the accepted data payload and excludes protocol fields such as the request ID. Preferences may reveal personal needs. The CDN and model hosts see requests when downloading software and weights. The optional provider can see the selected generic goal. A recipient cannot be forced to forget a value. Health history is never solicited or used as a prompt.

The optional six-option classifier combines a model score with word matching. The local adapter scripts the order of tool calls. The default published OpenRouter route requires a valid key. Missing keys stop before a request. The application asks permission before applying suggestions. Form guidance after two missing selections is a local counter and does not use an LLM. The deterministic glossary is separate. CRUSE is intentionally off. Independent competition review, remote API inference and accessibility verification require their own evidence.
