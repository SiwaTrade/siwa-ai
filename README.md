# Siwa AI · Accessibility Passport

**[Try the GitHub Pages demo](https://siwatrade.github.io/siwa-ai/)** · [Three-origin source kit](./Siwa-AI-Source.zip) · [Cognizant tool results](./cognizant-results.txt) · [Test log](./test-results.txt)

The hosted demo runs on one origin. All three screens share a storage boundary. Use fictional settings only. The site source, styles and agent definitions are in the repository root. For the full local project, including the server, tests and upstream checker, download the source kit above. The instructions below refer to the extracted kit.

An engineering prototype for the Open Agentic Web Challenge. Choose display preferences once, then review what each participating site can use. This version uses a small deterministic browser runtime. It has not been certified against the official reference runtime or WCAG.

## Run on Windows

Extract the entire ZIP, then open **START-SIWA.cmd**. Node.js 22 or newer is required. No npm install or API key is needed. Keep the console open. If the browser does not open, visit http://127.0.0.1:8410/ . Stop with Ctrl+C. You can also run `node server.js` from this folder.

| Demo | Address |
|---|---|
| Passport | http://127.0.0.1:8410/ |
| Taman Clinic | http://127.0.0.1:8411/ |
| Luma Pharmacy | http://127.0.0.1:8412/ |

Use the same browser profile for all three. Do not substitute localhost for 127.0.0.1. These are different origins with separate localStorage but the same site for cookie purposes. No cookies are used for preferences.

**Offline alternative** — Open Siwa-AI-Preview.html in a browser with local storage enabled. This single file simulates sharing via a dialog and embedded definitions. It does not prove cross-origin behavior. Rebuild with `node offline.js`. Use the server version to test real popups.

## Two-minute walkthrough

1. Set text to 150%, switch on larger buttons, plain language and one step at a time. Save the passport.
2. Open Taman Clinic. Select Use Siwa AI and review the destination. In the passport window, uncheck one preference. Share selected. Open Privacy inspector and check the receipt. It contains only accepted preferences. The receipt reports the latest successful plan and excludes the request envelope.
3. Choose a visitor type, then an appointment time. Finish the fictional task. Undo the presentation. For contextual help, start over and try to finish twice without selecting a time. Accept the offer to split the task. Help is offered once per page.
4. Open Luma Pharmacy. Decline once. Check that no fresh settings are applied. Reconnect, approve a different subset and schedule a fictional pickup. Review the receipt.
5. Return to Privacy on the passport and run the synthetic filter test. It uses fabricated fields and never reads medical data. Delete the saved passport when done.

## What runs where

- `src/policy.js` limits the user profile to five boolean settings and an enumerated text scale. The passport stores only the locally saved choices. The two demo callers keep changes and receipts in page memory. Undo does not retract data already disclosed.
- `src/siwa.js` implements a request and decision handshake with exact target origins, a random request ID, expected window checks, a two-minute expiry and explicit consent. It also registers reversible display actions and validates arguments. A page may learn something from a choice. Never promise that a receiving site cannot infer anything.
- `src/runtime.js` loads the declared network after approval, resolves an exact peer name, checks the graph, then executes a small set of known roles in the calling browser with finite bounds. The private field policy is a Siwa AI extension, not proof of native sly_data forwarding. The postMessage envelope includes type, id, approval status and, when allowed, access_needs. No profile is sent as an HTTP query or model prompt. Public file requests do expose standard network metadata.
- `src/app.js` provides the demo tasks and local offers. Only task panels and the sample are adapted. An actual integrator must map supported controls, actions and steps. This is not a universal one-line retrofit.
- `server.js` offers a limited same-origin JSON-RPC glossary tool with initialize, tools/list and tools/call. The default uses reviewed text. Optionally start a local OpenAI-compatible LM Studio server on 127.0.0.1 port 1234 and set the SIWA_MODEL environment variable to its loaded model ID before starting. Only static public labels and alternatives are submitted when selecting Word help. Unrecognized text or an unavailable model falls back to the glossary. This optional path has not been tested with a real model. There is no paid provider, cloud key or BYOK interface.
- The runtime is specialized. It does not provide a general streaming LLM loop, general third-party MCP discovery or compatibility with arbitrary Neuro SAN graphs. Published mock metadata describes the deterministic demo. Stage One conformance remains open.

## Tests and release

Close the normal demo servers first. Run `node check-cognizant.mjs` to build all three demo sites and test them on ports 8410–8412. Add the path to a separate official agentic-web checkout to use that version for the checks. The build uses the pinned upstream copy in vendor/. The Node wrapper invokes the original PartnerCheck.main with Node fetch and runs build_network.mjs --check on each output. See cognizant-results.txt and vendor/agentic-web/NOTICE.md.

The public manifest supplies reference model hints for compatible callers. The local demo keeps mock mode on. The generated reference bridge shares zero website actions. Consent and settings transfer in the demo use Siwa AI's own browser popup, separate from the reference bridge. The reference runner tests use a synthetic peer session and consent callback, without a live LLM. The CRUSE warning is expected with the hand-built HTML controls.

Run `node --test --test-reporter=spec test/policy.test.js`. Test ports 18410 through 18412 are opened only for the tests. Read test-results.txt for captured output. The browser windows in these tests are doubles. The HTTP listeners and requests are real. See REVIEW.md for manual checks.

For static hosting, run `node build.js --https https://passport.example.org https://clinic.example.org https://pharmacy.example.org` with real distinct HTTPS origins in that order. Deploy each corresponding folder in release/ to the root of its own origin. Configure actual response headers to match _headers and verify CORS. Avoid headers that sever window.opener between the partner and passport. Static builds use the glossary without the optional local model. Generate the single-origin preview with `node build.js --preview ./preview https://siwatrade.github.io/siwa-ai/`.

## Accessibility position

Siwa AI offers user-controlled presentation changes. It does not establish WCAG compliance, conceal defects, infer disabilities or detect screen readers. Accessible controls and task design remain the responsibility of each site. Do not process medical records or rely on this demo for medical advice.
