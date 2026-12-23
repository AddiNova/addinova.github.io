# AddiNova website preview

The new desktop, tablet and mobile site is in [storefront](storefront/). The files for the current website at the root of this repository are unchanged. Opening the old `index.html` will still show the original site.

**Payments are off by default.** You can explore the shop and review an order without entering any payment details. The [hosting and Stripe guide](storefront/PAYMENTS.md) explains how to put the new site on a separate test address, try a payment in Stripe’s sandbox and prepare for launch. Hosting on the proposed Render plan costs money. You can review the design offline for free.

## What to try

1. Open **About** and use the section links to explore the projects and research.
2. Pick a printed product in **Shop**, change its colour or design and add it to the cart. Continue shopping, add a second item and change the quantities before checkout.
3. Try a custom quote or an order question. These create drafts in your email app. You choose whether to send them.

## Decisions before launch

- Check the product photos, prices, options and availability. The mini planter shows one sample discount from CA$24.95 to CA$19.96.
- Confirm Canadian shipping, the flat fee for a physical order, applicable taxes, delivery times and the proposed 30-day return request window.
- Plan to check paid orders in Stripe, ship products and deliver STL files by email. Returns, reviews and support use email. Cart and order history on the website are specific to each browser.
- Keep bank information in Stripe and enter secret keys in the hosting dashboard only. Never put them in a GitHub file or message.

## Run locally with Node.js 24

From the repository folder, run these commands and open [the local preview](http://localhost:3000).

```sh
cd storefront
npm ci --ignore-scripts
npm test
npm start
```

The website and checkout server use [one product catalogue](storefront/public/catalog.js). The server checks prices and product options before opening Stripe Checkout. It verifies signed payment events before recording a paid order. See [the launch guide](storefront/PAYMENTS.md) before changing any payment settings.
