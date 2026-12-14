# Siwa AI review sheet

## Evidence included

The Node test log records actual local HTTP GETs, JSON response headers, simulated messaging decisions with the random ID omitted, graph execution order and negative tests. The fixture named CANARY is synthetic. Inspect test/policy.test.js to see exactly what was asserted. The software does not claim end-to-end browser verification, official validation, screen reader results, a user study or impact metrics.

## Pending checks in a real browser

- Start the three sites as in README.md. Clear only the demo's own saved profile using Privacy if needed. Use a clean browser profile. Record browser name, version, date and settings.
- On the clinic, open the browser network panel with Preserve log. No passport request should occur before the user chooses to review settings. Declining in the popup must not load a peer graph or send any settings back. Popup HTML and scripts are loaded when the popup opens. HTTP logs alone cannot inspect postMessage.
- On approval, compare the selected fields, the receipt, and a message event breakpoint in the receiving page. Only the selected settings belong inside access_needs. The envelope must include a fresh id, type and approval flag. Inspect both windows separately. Check that no form values or preference data enter HTTP requests. Do not share unsanitized session headers.
- Check the clinic and the pharmacy have separate storage, and reopening either site requires fresh approval. Test a blocked popup, closing without approval and a network failure. Verify undo and keyboard focus. Refresh before testing the other outcome.
- Test keyboard-only navigation, Escape, visible focus and dialog focus return. Check 200% and 400% zoom, 320 CSS pixel reflow, high contrast and reduced motion. Try NVDA with Firefox or Chrome and verify names, switch states, form errors, live status and step changes. Document any problems. No WCAG certification has been made.
- For voluntary participant testing, obtain permission first and use fictitious tasks. Record anonymized completion, errors and time only if consented. Report actual sample size and limitations.

## Official tool results and pending public verification

Local files for the three networks passed the upstream build check. The four local partner checks covered calls from both demos to the passport and checks of the two published demo networks from the passport origin. The latter checks establish reachability, not application calls that the passport makes. The reference runner's dispatchToolCall and Engine.upstreamSlyData were tested separately with synthetic input and a simulated peer response. See cognizant-results.txt. The local checks do not establish eligibility or show that the deployed browser flow works.

Read the current organizer README and rules before submitting. With a trusted checkout of the official repository, run its checker against each real network URL from a different origin. Replace the example hosts.

```sh
node skills/agentify-website/scripts/check_partner.mjs https://passport.example.org/siwa_ai --origin https://clinic.example.org
node skills/agentify-website/scripts/check_partner.mjs https://clinic.example.org/clinic --origin https://passport.example.org
node skills/agentify-website/scripts/check_partner.mjs https://pharmacy.example.org/pharmacy --origin https://passport.example.org
```

Retain the commit ID, output and exit codes. Repeat the sly_data checks with an actual browser peer and the reference runtime before making end-to-end claims. Check the latest validation instructions. Do not represent a partner check as the jury's decision.

- https://github.com/cognizant-ai-labs/agentic-web
- https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md
- https://cognizant-agenticweb.devpost.com/rules
- https://cognizant-agenticweb.devpost.com/

Before entering, provide an accessible public site, screenshots and a public YouTube demo under two minutes with the entrant personally explaining the project. Supply English materials or English translations. Verify third-party permissions. No video or submission has been produced.
