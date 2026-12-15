# Siwa AI · Your access passport

**Set up the web once. Choose what each site learns.**

## What it does

A clinic might need to know that you want bigger buttons. It has no reason to ask for a diagnosis. Siwa AI lets you save reading and interaction preferences in your browser, then choose which of them a participating site receives.

**[Start with the passport](https://siwa-efcs-passport.pages.dev/)** · [Taman Clinic](https://siwa-efcs-clinic.pages.dev/) · [Luma Pharmacy](https://siwa-efcs-pharmacy.pages.dev/)

## Try it in one browser

1. Save the sample profile. It has 125% text, larger buttons and plain language. No account or API key is needed for this flow.
2. At Taman Clinic, choose **Use Siwa AI**, then **Review settings**. Decline the first request. The page stays unchanged.
3. Reconnect and uncheck **Plain language**. Share the remaining two settings. Open **Privacy inspector** to see the exact display fields received. Try **Undo changes**.
4. At Luma Pharmacy, share just **Plain language**. The pharmacy needs its own permission. Compare its inspector with the clinic's. Both pages started with the same passport and received different choices.

## How we built it

Three HTTPS origins separate the saved passport from both demo sites. A user gesture opens a first-party passport window. The browser checks the sender window, origin and one-time request ID. The passport sends a decision through `postMessage`. On approval the payload contains only a validated subset of `access_needs`. A refusal carries no preference fields. Partner pages hold received settings in memory until reload. Undo restores the display. A previously delivered message cannot be recalled.

The Cognizant reference runtime loads the agent networks, dispatches a public read-only catalog action and handles delegation and peer consent. Loading a peer network and sharing the passport require separate decisions. The action bridge exposes supported setting names. The passport transfer uses a dedicated browser permission flow. We keep private values out of ordinary request text as well as the public tool.

## Where AI helps

The optional assistant offers one setting to try for one of six preset goals. Visitors can explicitly choose an on-device FLAN-T5 classifier. It combines model scores with word overlap, and the app controls the tool order. The first download is about 100 MB from external hosts. The six goals are development examples. They do not establish model accuracy on new requests.

The published OpenRouter route requires a visitor key and stops if one is missing. Remote inference with a real key is still unverified. No suggestion changes a page until the visitor accepts it. The core sharing flow works without inference.

## What we learned

A permission dialog is easier to trust when people can see what crossed the boundary. We tested the actual message against both the expected choices and the inspector. We also test refusal and undo. Display choices can still reveal something about a person. Siwa AI does not infer disabilities, detect screen readers, fix a site's underlying accessibility defects or certify WCAG compliance.

[Check the example approvals](https://github.com/SiwaTrade/siwa-ai/blob/main/demo-results.txt) · [Check the deployed files](https://github.com/SiwaTrade/siwa-ai/blob/main/release-hashes.txt) · [Inspect the browser tests](https://github.com/SiwaTrade/siwa-ai/blob/main/REVIEW.md)

## What comes next

Test with people who use different access strategies, verify a real OpenRouter conversation, and complete manual assistive technology checks. The demo clinic and pharmacy are fictional.

[Source and verification instructions](https://github.com/SiwaTrade/siwa-ai) · [Review checklist](https://github.com/SiwaTrade/siwa-ai/blob/main/REVIEW.md)
