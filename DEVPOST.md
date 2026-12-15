# Siwa AI · Your access passport

**Set up the web once. Choose what each site learns.**

## What it does

A clinic might need to know that you want bigger buttons. It has no reason to ask for a diagnosis. Siwa AI lets you save reading and interaction preferences in your browser, then choose which of them a participating site receives.

**[Start with the passport](https://siwa-efcs-passport.pages.dev/)** · [Taman Clinic](https://siwa-efcs-clinic.pages.dev/) · [Luma Pharmacy](https://siwa-efcs-pharmacy.pages.dev/)

## Potential impact

A person with low vision may need larger text to book a visit. Someone with a tremor or a temporary hand injury may need bigger buttons. Older adults and people who find complex forms difficult may prefer plain language or one step at a time. Searching for those controls again at the pharmacy adds work just when someone is trying to get care.

The [World Health Organization](https://www.who.int/news-room/fact-sheets/detail/disability-and-health) estimates that one in six people worldwide experience significant disability. That figure gives context for the problem. We have yet to measure how many people Siwa AI helps or how much time it saves.

## Try it in one browser

1. Save the sample profile. It has 125% text, larger buttons and plain language. No account or API key is needed for this flow.
2. At Taman Clinic, choose **Use Siwa AI**, then **Review settings**. Decline the first request. The page stays unchanged.
3. Reconnect and uncheck **Plain language**. Share the remaining two settings. Open **Privacy inspector** to see the exact display fields received. Try **Undo changes**.
4. At Luma Pharmacy, share just **Plain language**. The pharmacy needs its own permission. Compare its inspector with the clinic's. Both pages started with the same passport and received different choices.

For the optional agent demo, keep the pharmacy settings active. Open **Privacy inspector** and choose **Try the agent check**. Select **On this device**, then **Get suggestion**. Read the separate permission prompt. Allow once and reopen the inspector to compare the approved settings with the private fields the agent actually received.

## How we built it

Three HTTPS origins separate the saved passport from both demo sites. A user gesture opens a first-party passport window. The browser checks the sender window, origin and one-time request ID. The passport sends a decision through `postMessage`. On approval the payload contains only a validated subset of `access_needs`. A refusal carries no preference fields. Partner pages hold received settings in memory until reload. Undo restores the display. A previously delivered message cannot be recalled.

Each site publishes an `agent-manifest.json`, a network with `max_steps: 4` and a `links.json` file. Before applying preferences, the partner compiles its own network and checks the named permissions with the Cognizant kernel. A read-only bridge lets another site list the settings it supports.

If you run the assistant, the reference Engine receives your approved choices under `access_needs` in its private `sly_data` context. The caller adds a fixed test field called `health_notes`. It contains no medical information. Peer consent lets the passport network run inside the partner's browser tab. The runner filters out the test field. The inspector shows the redacted field name on the way out and records the return only when the runtime reports it. The model gets a preset question and public context. It does not need the visitor's settings.

## Where AI helps

The optional assistant offers one setting to try for one of six preset goals. Visitors can explicitly choose an on-device FLAN-T5 classifier. It combines model scores with word overlap, and the app controls the tool order. The first download is about 100 MB from external hosts. The six goals are development examples. They do not establish model accuracy on new requests.

The published OpenRouter route requires a visitor key and stops if one is missing. Remote inference with a real key is still unverified. No suggestion changes a page until the visitor accepts it. The core sharing flow works without inference.

## What we learned

A permission dialog is easier to trust when people can see what crossed the boundary. We tested the actual message against both the expected choices and the inspector. We also test refusal and undo. Display choices can still reveal something about a person. Siwa AI does not infer disabilities, detect screen readers, fix a site's underlying accessibility defects or certify WCAG compliance.

[Follow the private context through the runtime](https://github.com/SiwaTrade/siwa-ai/blob/main/live-browser-results.txt) · [Check the example approvals](https://github.com/SiwaTrade/siwa-ai/blob/main/demo-results.txt) · [Check the deployed files](https://github.com/SiwaTrade/siwa-ai/blob/main/release-hashes.txt) · [Inspect the browser tests](https://github.com/SiwaTrade/siwa-ai/blob/main/REVIEW.md)

## What comes next

Test with people who use different access strategies, verify a real OpenRouter conversation, and complete manual assistive technology checks. The demo clinic and pharmacy are fictional.

[Source and verification instructions](https://github.com/SiwaTrade/siwa-ai) · [Review checklist](https://github.com/SiwaTrade/siwa-ai/blob/main/REVIEW.md)
