# Siwa AI · Your access passport

Save preferences once. Let a clinic use larger buttons and a pharmacy use simpler words. Each site needs its own permission, and you can inspect the fields it received. No diagnosis is requested.

**[Open the access passport](https://siwa-efcs-passport.pages.dev/) · [Taman Clinic](https://siwa-efcs-clinic.pages.dev/) · [Luma Pharmacy](https://siwa-efcs-pharmacy.pages.dev/)**

The three Cloudflare Pages sites have separate HTTPS origins. Use example settings and open all three in the same browser profile. No account or API key is required for the sharing demo.

## Try the demo

1. In the passport, keep the sample settings at 125% text with larger buttons and plain language. Select **Save passport**.
2. Open **Taman Clinic**. Select **Use Siwa AI** and **Review settings**. Decline the first request. The page stays unchanged.
3. Reconnect. Uncheck **Plain language** and select **Share selected**. Open **Privacy inspector**. The approved payload contains only `text_scale` and `large_targets` inside `access_needs`. Select **Undo changes**.
4. Visit **Luma Pharmacy**. Allow only **Plain language** and compare the inspector with the clinic. You have shared different preferences without filling in another profile.

To try the optional agent network, expand **Find a setting with Siwa AI** on either partner and press **No API key? Choose On this device**. Select a goal. Select **Get suggestion** and allow the network request. **Agent activity** shows the public setting catalog, model scores and delegation. Review the suggestion before trying it. The first download is about 100 MB and requires WebAssembly. The default OpenRouter path requires a visitor key.

### Inspect the agent handoff

With approved settings active, open **Privacy inspector** and choose **Try the agent check**. The local policy check is shown separately from an agent run. Choose **On this device**, get a suggestion and read the prompt. Decline it once. On a fresh run, allow it once. Compare **Agent activity** and **Privacy inspector**. The redacted `remote_call` records the outgoing field. A matching `sly_data_accepted` event confirms that the caller accepted the returned field. The passport network executes in the current tab. A remote call in this trace does not mean a server received these values.

[Browser evidence](live-browser-results.txt) · [Test observer](test/sly-data.mjs) · [Review steps](REVIEW.md)

## Release and evidence

Each production footer links to the exact [source revision f49b96487b](https://github.com/SiwaTrade/siwa-ai/tree/f49b96487b720ae7a3722e858ef01afd4cff5213). Changes to tests, logs or this guide can advance the repository independently. The release is pinned in the [release audit](.github/workflows/audit-release.yml). See the [release audit run](https://github.com/SiwaTrade/siwa-ai/actions/runs/49553033913). It fails on changes to the source, build script or vendor files and compares the public bytes to a fresh build of that revision.

The workflow runs on changes to the audit or its test files, or via **Actions → Audit the Siwa AI release → Run workflow**. Run it again before submitting. It publishes reports only after all required checks pass. [Review guide](REVIEW.md) · [Demo and submission draft](DEVPOST.md)

## Live verification

| Evidence | What to look for |
| --- | --- |
| [Official partner checks](live-results.txt) | Three public network URLs and four caller–target pairs. The clinic and pharmacy each call the passport, and the passport checks each partner. |
| [Chrome test](live-browser-results.txt) | Origin-specific storage, received decision messages, omitted fields, refusal, undo, permission to load the peer and actual on-device inference. |
| [File digests](release-hashes.txt) | SHA-256 comparison for the 63 served files per site. Hosting configuration is assessed separately through the live checks. |
| [Firefox](firefox-results.txt) · [WebKit](webkit-results.txt) | Consent and undo in Playwright on Linux. WebKit here does not cover Safari on an Apple device. |
| [Demo and contrast samples](demo-results.txt) | Different choices in the two partner windows, closing a popup, an empty selection, reload, local assist prompts and sampled text contrast. |
| [Keyboard and axe](accessibility-results.txt) | Tab, Enter, Space, Escape, focus return, 320 CSS pixel width and selected automated WCAG rules. Incomplete rules require manual review. |
| [Unit tests](test-results.txt) | Permission rules, runtime integration, provider diagnosis and privacy checks. |
| [Earlier workflow](.github/workflows/verify-cloudflare.yml) · [First public run](https://github.com/SiwaTrade/siwa-ai/actions/runs/49304788848) | Runs the upstream checker at the pinned revision, then tests the deployed sites in a clean browser. The two reports are committed only after both checks succeed. |

Cloudflare redirects each bridge's `.html` URL to the extensionless path on the same origin. The official checker warns about this and follows it. Chrome exercised the bridge on both partner sites. These results do not establish competition eligibility.

The [GitHub Pages preview](https://siwatrade.github.io/siwa-ai/) shares one origin. Use the Cloudflare links above to verify storage isolation. The repository root contains the preview build. The production sites are direct uploads of the separate builds from [src](src/) and [build.js](build.js). Committing to GitHub does not update those Cloudflare deployments.

## What actually runs

- [The official runtime](vendor/agentic-web/skills/agentify-website/runtime) is pinned to [Cognizant bbd9712](https://github.com/cognizant-ai-labs/agentic-web/tree/bbd9712293abd9cb47142a9da3a5a60f4d977c56/skills/agentify-website/runtime). [The integration](src/agent.js) calls Engine.loadTop and Engine.run. The reference runner compiles the network, executes its loop, dispatches a read-only website tool and delegates to specialists. The runtime loads a partner network following a separate consent request for a different origin. Mock mode is off.
- **Optional local six-option classifier** uses [FLAN-T5 Small](https://huggingface.co/Xenova/flan-t5-small) in a [worker](src/model-worker.js). A quantized language model compares each of six possible settings with the selected goal in a single batch. For each possible option, the app subtracts the no logit from the yes logit. It adds the fraction of distinct words of four or more letters in the option that also occur in the goal. The UI logs both components. A constrained adapter reuses that choice for routing and for the final setting. The application scripts the tool sequence. The classifier supplies one candidate. The on-device path is selected explicitly and logged as browser://siwa-local. This URI identifies an app adapter, not an HTTP service or an upstream standard. FLAN does not natively stream OpenAI functions or generate free-form advice here. If inference fails, no suggestion is substituted.
- **Default OpenRouter BYOK** uses the reference streaming client with [openrouter/free](https://openrouter.ai/openrouter/free). The published HTTP router requires a visitor key. The in-browser adapter belongs to this UI. A generic client using the manifest needs its own credentials. Provider uptime, tool support and rate limits vary. No key is included in this repository or persisted by the app. A missing or rejected key stops the request. There is no automatic switch to the local classifier. A BYOK request sends the selected public goal, instructions, tool definitions and results to the provider. The Chrome audit intercepts a rejected request and a scripted streaming success in a clean test browser. Neither contacts the provider. Live remote inference and the reliability of tool selection with a visitor key remain unverified.
- **Privacy is independent**. Saving, filtering, explicit permission, the transfer and undo work without any inference. The optional bridge exposes only a read of the six public setting names. Approved settings travel through [postMessage](src/siwa.js). The model receives no passport, diagnosis or booking details. Before applying the approved fields, [permission.js](src/permission.js) checks both downstream allowlists against the compiled network. A subsequent agent run passes the approved subset and a synthetic test field into the Engine as `sly_data`. The peer runs in the current tab after separate consent. The runner filters out the test field. Undo clears the grant for future runs and keeps the last delivery receipt. The Word help glossary uses reviewed wording. It does not claim generative rewriting.

Siwa AI does not establish WCAG conformance, correct inaccessible source markup, infer disabilities or detect screen readers. An approved choice may itself suggest a need. Undo restores the view and cannot retract a delivered message. See [review notes](REVIEW.md).

## Source and verification

- [Application](src/) · [Build](build.js) · [Server](server.js) · [Tests](test/) · [Actions runs](https://github.com/SiwaTrade/siwa-ai/actions)
- [UTF-8 unit results](test-results.txt) and [local Cognizant results](cognizant-results.txt) are local evidence. The runner tests in the latter use synthetic consent and peer callbacks. [Pages checks](pages-results.txt) and [browser report](browser-results.txt) have separate scopes. The six goals are development fixtures used to tune the ranking. On these fixtures word matching alone was sufficient. The pass count measures integration on known cases and provides no estimate of model generalization or added value. No user study was performed.
- Node 22+ for local development. Run `node server.js` and open http://127.0.0.1:8410 . The other ports are 8411 and 8412. No npm install is needed for the app.
- `node evidence.mjs` regenerates both local UTF-8 logs. With Chrome and playwright-core installed, `node test/browser.mjs` runs the separate three-origin browser test, including actual model downloads. For the live test, pass the three public origins to `node test/browser.mjs` in passport, clinic, pharmacy order. The browser test needs internet access and writes `browser-results.txt` in the working directory.
- `node build.js --pages` emits the preview in `pages/`. `node build.js --https https://siwa-efcs-passport.pages.dev https://siwa-efcs-clinic.pages.dev https://siwa-efcs-pharmacy.pages.dev` emits separate directories under `release/`. For a production release, set SIWA_SOURCE_COMMIT to the full 40-character GitHub source revision in a clean checkout before building. Without it a build is unversioned. For another deployment, substitute the exact HTTPS origins without trailing slashes. Deploy the contents of each directory at the corresponding root. Serve the supplied _headers rules and preserve .well-known and bridge paths.
- `node check-live.mjs https://siwa-efcs-passport.pages.dev https://siwa-efcs-clinic.pages.dev https://siwa-efcs-pharmacy.pages.dev` checks the three public network URLs and saves `live-results.txt`. A single base URL runs a shared-origin preview check with a synthetic external Origin header for CORS and writes `pages-results.txt` separately.

This is an independent project. [Upstream files and licensing](vendor/agentic-web/NOTICE.md).
