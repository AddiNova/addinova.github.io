# AddiNova website preview

**[Open the step-by-step Cloudflare and Stripe guide](storefront/PAYMENTS.md)**

This branch, `update/responsive-storefront`, contains a separate desktop, tablet and mobile preview in [storefront](storefront/). Leave GitHub Pages, the default branch, GoDaddy and the live site alone while reviewing it. There is no need to merge this branch or pay for Render.

## What you can try

- Browse projects and research, select product colours, combine printed products and STL files, and edit quantities in a saved cart.
- Open the preview’s **/setup** page to check the payment mode and copy the address Stripe needs for test confirmations.
- Start with payments off. When ready, try a Stripe sandbox order with fictional details. This build rejects live keys and cannot enable live checkout.
- Quotes, questions, returns and reviews prepare drafts in your email app. No email is sent automatically. Cart and receipt history are specific to each browser.

## How the preview works

Cloudflare serves only [public](storefront/public/) and runs [the Worker](storefront/server.js) for API requests. The Worker checks selections and totals using [the product catalogue](storefront/public/catalog.js). It creates one Stripe Checkout session for the cart and verifies the signed payment event before recording a test payment in D1. Receipts require the original browser’s private token.

The Worker is named `addinova-preview`. Its configuration has no custom domains. The public preview asks search engines to skip indexing. Anyone with its address can still visit it.

## Local development

With Node.js 24, run the following from the repository root. No Cloudflare login or real Stripe keys are needed for the tests.

```sh
cd storefront
npm ci
npm test
npm start
```

Open the local address displayed by Wrangler. The tests build the Worker without deploying, use an isolated local D1 database and intercept Stripe requests. Local sandbox overrides belong in an ignored `.dev.vars` file, following [.dev.vars.example](storefront/.dev.vars.example). Keep all credentials outside GitHub.

Before a public launch, review the sample pricing and return terms, Canadian shipping, tax treatment, inventory, email delivery, order handling, privacy and backups. A live store requires a separate deployment and code review for the domain and payment settings.
