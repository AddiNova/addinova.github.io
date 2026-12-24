# AddiNova website preview

This is the review branch for the responsive AddiNova site. Changes here update the separate [Cloudflare preview](https://addinova-preview.corporate-5df.workers.dev/). The live website remains on its original branch and domain.

## Try it

1. Open [Shop](https://addinova-preview.corporate-5df.workers.dev/#/shop) and switch between printed products and STL downloads. Search or filter, open a product, and select any thumbnail.
2. **Buy on Etsy** opens that exact listing in a new tab. Check the listing and close it to return. These are real Etsy listings. You can review the website without placing an order.
3. **Order help** links to Etsy purchases for tracking, downloads, reviews and return enquiries.
4. Open [Custom order](https://addinova-preview.corporate-5df.workers.dev/#/custom). Try a description or choose a file, add details, then review the message. Opening an email draft does not send it. Attach files manually in the email app. No online payment is available for quotes.

## Maintain the catalogue

[Product names, photos, prices and Etsy listing links](storefront/public/catalog.js) are maintained in this branch. Prices are in Canadian cents. Update the catalogue when an Etsy listing changes. There is no automatic inventory or price sync. See [the storefront notes](storefront/PAYMENTS.md).

## Preview development

Use Node.js 24 and run the following in the repository root.

```sh
cd storefront
npm ci
npm test
npm run dev
```

The Cloudflare Worker serves public assets and rejects retired payment requests. It has no custom domain and requires no payment keys. The preview asks search engines not to index it. Anyone with its address can still visit it.

Keep changes on this branch until the site owner approves launch. Do not merge or change DNS as part of preview testing.
