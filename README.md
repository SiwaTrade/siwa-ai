# Siwa AI · Your access passport

Choose how a page should look and work, then approve what each participating site can use. Try it with a fictional appointment and pharmacy pickup. No health details are needed.

**[Passport](https://siwatrade.github.io/siwa-ai/) · [Clinic](https://siwatrade.github.io/siwa-ai/demos/clinic/) · [Pharmacy](https://siwatrade.github.io/siwa-ai/demos/pharmacy/)**

These GitHub Pages links are a **shared-origin preview**. Paths do not isolate storage. Use synthetic settings here. The three-origin build uses separate hosts and separate permission windows. A successful discovery check alone cannot establish competition eligibility.

## Try the two paths

1. Expand **Find a setting with Siwa AI**. Choose a goal. The published default **OpenRouter / openrouter/free** needs a visitor key. For a free keyless run explicitly select **On this device** and then **Get suggestion**. Open **Agent activity** to inspect model scores and executed tools. Select **Preview this change** to try the suggestion. The first local run needs a substantial download and WebAssembly support.
2. Adjust any settings manually and select **Save passport**. Open a demo, select **Use Siwa AI**, then review the destination and uncheck any field. Declining shares no settings. After approval, compare **Privacy inspector** with your selection and try **Undo changes**.

## What actually runs

- [The official runtime](vendor/agentic-web/skills/agentify-website/runtime) is pinned to [Cognizant bbd9712](https://github.com/cognizant-ai-labs/agentic-web/tree/bbd9712293abd9cb47142a9da3a5a60f4d977c56/skills/agentify-website/runtime). [The integration](src/agent.js) calls Engine.loadTop and Engine.run. The reference runner compiles the network, executes its loop, dispatches a read-only website tool and delegates to specialists. The runtime loads a partner network following a separate consent request for a different origin. Mock mode is off.
- **Optional local six-option classifier** uses [FLAN-T5 Small](https://huggingface.co/Xenova/flan-t5-small) in a [worker](src/model-worker.js). A quantized language model compares each of six possible settings with the selected goal in a single batch. The score is the yes logit minus the no logit, plus the fraction of distinct words at least four letters long in the option that also appear in the goal. The UI logs both components. A constrained adapter reuses that choice for routing and for the final setting. The application scripts the tool sequence. The classifier supplies one candidate. The on-device path is selected explicitly and logged as browser://siwa-local. This URI identifies an app adapter, not an HTTP service or an upstream standard. FLAN does not natively stream OpenAI functions or generate free-form advice here. If inference fails, no suggestion is substituted.
- **Default OpenRouter BYOK** uses the reference streaming client with [openrouter/free](https://openrouter.ai/openrouter/free). The published HTTP router requires a visitor key. The in-browser adapter belongs to this UI. A generic client using the manifest needs its own credentials. Provider uptime, tool support and rate limits vary. No key is included in this repository or persisted by the app. A missing or rejected key stops the request. There is no automatic switch to the local classifier. A BYOK request sends the selected public goal, instructions, tool definitions and results to the provider. This path needs separate real-key testing.
- **Privacy is independent**. Saving, filtering, explicit permission, the transfer and undo work without any inference. The optional bridge exposes only a read of the six public setting names. Approved settings travel through [postMessage](src/siwa.js). The model receives no passport, diagnosis or booking details. A network's named sly_data permissions are separately tested using synthetic contexts. The Word help glossary uses reviewed wording. It does not claim generative rewriting.

Siwa AI does not establish WCAG conformance, correct inaccessible source markup, infer disabilities or detect screen readers. An approved choice may itself suggest a need. Undo restores the view and cannot retract a delivered message. See [review notes](REVIEW.md).

## Source and verification

- [Application](src/) · [Build](build.js) · [Server](server.js) · [Tests](test/) · [Actions runs](https://github.com/SiwaTrade/siwa-ai/actions)
- [UTF-8 unit results](test-results.txt) and [local Cognizant results](cognizant-results.txt) are local evidence. The runner tests in the latter use synthetic consent and peer callbacks. [Pages checks](pages-results.txt) and [browser report](browser-results.txt) have separate scopes. The six goals are development fixtures used to tune the ranking. On these fixtures word matching alone was sufficient. The pass count measures integration on known cases and provides no estimate of model generalization or added value. No user study was performed.
- Node 22+ for local development. Run `node server.js` and open http://127.0.0.1:8410 . The other ports are 8411 and 8412. No npm install is needed for the app.
- `node evidence.mjs` regenerates both local UTF-8 logs. With Chrome and playwright-core installed, `node test/browser.mjs` runs the separate three-origin browser test, including actual model downloads. The optional browser test needs internet access.
- `node build.js --pages` emits the preview in `pages/`. `node build.js --https https://passport.example https://clinic.example https://pharmacy.example` emits separate directories under `release/`. Substitute the exact assigned HTTPS origins, with no trailing slash. Deploy the contents of each directory at the corresponding root. Serve the supplied _headers rules and preserve .well-known and bridge paths.
- `node check-live.mjs https://passport.example https://clinic.example https://pharmacy.example` checks the three public network URLs and saves `live-results.txt`. A single base URL runs a shared-origin preview check with a synthetic external Origin header for CORS and writes `pages-results.txt` separately.

This is an independent project. [Upstream files and licensing](vendor/agentic-web/NOTICE.md).
