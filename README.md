# Siwa AI · Your access passport

Choose how a page should look and work, then approve what each participating site can use. Try it with a fictional appointment and pharmacy pickup. No health details are needed.

**[Open the access passport](https://siwa-efcs-passport.pages.dev/) · [Taman Clinic](https://siwa-efcs-clinic.pages.dev/) · [Luma Pharmacy](https://siwa-efcs-pharmacy.pages.dev/)**

The three Cloudflare Pages sites have separate HTTPS origins. Use example settings and open all three in the same browser profile. No account or API key is required for the sharing demo.

## Try the demo

1. In the passport, keep the sample settings at 125% text with larger buttons and plain language. Select **Save passport**.
2. Open **Taman Clinic**. Select **Use Siwa AI** and **Review settings**. Decline the first request. The page stays unchanged.
3. Reconnect. Uncheck **Plain language** and select **Share selected**. Open **Privacy inspector**. The approved payload contains only `text_scale` and `large_targets` inside `access_needs`. Select **Undo changes**.
4. Visit **Luma Pharmacy**. Its permission request is independent. Approve different settings without filling in a second profile.

To try the agent network, expand **Find a setting with Siwa AI** on either partner, select a goal and explicitly choose **On this device**. Select **Get suggestion** and allow the network request. **Agent activity** shows the public setting catalog, model scores and delegation. Review the suggestion before trying it. The first download is about 100 MB and requires WebAssembly. The default OpenRouter path requires a visitor key.

## Live verification

| Evidence | What to look for |
| --- | --- |
| [Official partner checks](live-results.txt) | Three public network URLs and four caller–target pairs. The clinic and pharmacy each call the passport, and the passport checks each partner. |
| [Chrome test](live-browser-results.txt) | Origin-specific storage, received decision messages, omitted fields, refusal, undo, permission to load the peer and actual on-device inference. |
| [Reproducible workflow](.github/workflows/verify-cloudflare.yml) · [First public run](https://github.com/SiwaTrade/siwa-ai/actions/runs/49304788848) | Runs the upstream checker at the pinned revision, then tests the deployed sites in a clean browser. The two reports are committed only after both checks succeed. |

Cloudflare redirects each bridge's `.html` URL to the extensionless path on the same origin. The official checker warns about this and follows it. Chrome exercised the bridge on both partner sites. These results do not establish competition eligibility.

The [GitHub Pages preview](https://siwatrade.github.io/siwa-ai/) shares one origin. Use the Cloudflare links above to verify storage isolation. The repository root contains the preview build. The production sites are direct uploads of the separate builds from [src](src/) and [build.js](build.js). Committing to GitHub does not update those Cloudflare deployments.

## What actually runs

- [The official runtime](vendor/agentic-web/skills/agentify-website/runtime) is pinned to [Cognizant bbd9712](https://github.com/cognizant-ai-labs/agentic-web/tree/bbd9712293abd9cb47142a9da3a5a60f4d977c56/skills/agentify-website/runtime). [The integration](src/agent.js) calls Engine.loadTop and Engine.run. The reference runner compiles the network, executes its loop, dispatches a read-only website tool and delegates to specialists. The runtime loads a partner network following a separate consent request for a different origin. Mock mode is off.
- **Optional local six-option classifier** uses [FLAN-T5 Small](https://huggingface.co/Xenova/flan-t5-small) in a [worker](src/model-worker.js). A quantized language model compares each of six possible settings with the selected goal in a single batch. For each possible option, the app subtracts the no logit from the yes logit. It adds the fraction of distinct words of four or more letters in the option that also occur in the goal. The UI logs both components. A constrained adapter reuses that choice for routing and for the final setting. The application scripts the tool sequence. The classifier supplies one candidate. The on-device path is selected explicitly and logged as browser://siwa-local. This URI identifies an app adapter, not an HTTP service or an upstream standard. FLAN does not natively stream OpenAI functions or generate free-form advice here. If inference fails, no suggestion is substituted.
- **Default OpenRouter BYOK** uses the reference streaming client with [openrouter/free](https://openrouter.ai/openrouter/free). The published HTTP router requires a visitor key. The in-browser adapter belongs to this UI. A generic client using the manifest needs its own credentials. Provider uptime, tool support and rate limits vary. No key is included in this repository or persisted by the app. A missing or rejected key stops the request. There is no automatic switch to the local classifier. A BYOK request sends the selected public goal, instructions, tool definitions and results to the provider. This path needs separate real-key testing.
- **Privacy is independent**. Saving, filtering, explicit permission, the transfer and undo work without any inference. The optional bridge exposes only a read of the six public setting names. Approved settings travel through [postMessage](src/siwa.js). The model receives no passport, diagnosis or booking details. A network's named sly_data permissions are separately tested using synthetic contexts. The Word help glossary uses reviewed wording. It does not claim generative rewriting.

Siwa AI does not establish WCAG conformance, correct inaccessible source markup, infer disabilities or detect screen readers. An approved choice may itself suggest a need. Undo restores the view and cannot retract a delivered message. See [review notes](REVIEW.md).

## Source and verification

- [Application](src/) · [Build](build.js) · [Server](server.js) · [Tests](test/) · [Actions runs](https://github.com/SiwaTrade/siwa-ai/actions)
- [UTF-8 unit results](test-results.txt) and [local Cognizant results](cognizant-results.txt) are local evidence. The runner tests in the latter use synthetic consent and peer callbacks. [Pages checks](pages-results.txt) and [browser report](browser-results.txt) have separate scopes. The six goals are development fixtures used to tune the ranking. On these fixtures word matching alone was sufficient. The pass count measures integration on known cases and provides no estimate of model generalization or added value. No user study was performed.
- Node 22+ for local development. Run `node server.js` and open http://127.0.0.1:8410 . The other ports are 8411 and 8412. No npm install is needed for the app.
- `node evidence.mjs` regenerates both local UTF-8 logs. With Chrome and playwright-core installed, `node test/browser.mjs` runs the separate three-origin browser test, including actual model downloads. For the live test, pass the three public origins to `node test/browser.mjs` in passport, clinic, pharmacy order. The browser test needs internet access and writes `browser-results.txt` in the working directory.
- `node build.js --pages` emits the preview in `pages/`. `node build.js --https https://siwa-efcs-passport.pages.dev https://siwa-efcs-clinic.pages.dev https://siwa-efcs-pharmacy.pages.dev` emits separate directories under `release/`. For another deployment, substitute the exact HTTPS origins without trailing slashes. Deploy the contents of each directory at the corresponding root. Serve the supplied _headers rules and preserve .well-known and bridge paths.
- `node check-live.mjs https://siwa-efcs-passport.pages.dev https://siwa-efcs-clinic.pages.dev https://siwa-efcs-pharmacy.pages.dev` checks the three public network URLs and saves `live-results.txt`. A single base URL runs a shared-origin preview check with a synthetic external Origin header for CORS and writes `pages-results.txt` separately.

This is an independent project. [Upstream files and licensing](vendor/agentic-web/NOTICE.md).
