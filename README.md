# AddiNova website

This branch holds the website source, including the full catalogue and photos. The [Cloudflare preview](https://addinova-preview.corporate-5df.workers.dev/) follows `update/responsive-storefront`. The [Shop preview](https://addinova-preview.corporate-5df.workers.dev/#/shop) shows only the items enabled for the next release.

## Show or hide a product

1. Open [stock.json](storefront/stock.json) in the source branch. The names ending in `-stl` are downloads. Other names are printed products.
2. To show one product, change its `false` to `true`. To hide it, change it back to `false`. Leave quotation marks, commas and all other items unchanged.
3. Save to the source branch. Check the preview, including the photos, price and the individual Etsy listing, before preparing a new release.

All switches start off. An empty shop keeps custom quote requests and order help available. When the first item is enabled, search, filters and the relevant collection appear automatically. Changing these switches has no effect on Etsy itself. [Catalogue and quote details](storefront/PAYMENTS.md)

## Preview and release

Run in the repository root with Node.js 24.

```sh
cd storefront
npm ci
npm test
npm run dev
```

The preview Worker runs the build automatically. Its output is `storefront/dist`. The preview asks search engines to skip it. Anyone with the address can still visit it.

For a release, run `npm run build:live` from the storefront directory. This builds `storefront/dist-live` locally without deploying it. Only the selected products and their photos are included. The production build keeps the existing custom domain and omits the preview indexing restriction.

The `release/addinova-website` branch stages the production files at the repository root for review. To refresh it, start from current `main`, copy the contents of the fresh production build to the root, remove any previously published product photos that are no longer in the build and check the changes. Keep the existing domain and unrelated files intact. Verify the staged site against the preview. Only release to `main` with the owner's launch approval. The source branch itself is not the site to publish.
