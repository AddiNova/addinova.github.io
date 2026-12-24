# Etsy storefront and custom quote requests

## Where sales happen

The five printed products and six digital files each link to a specific AddiNovaTech listing. Etsy handles available variations, quantity, delivery, tax, the final price and payment. Use the individual Etsy listing for the current return policy. The on-site Order help page directs customers to their Etsy purchase history or the custom quote email.

## How to change a listing

1. Copy the public Etsy listing address, not a seller dashboard link.
2. In [catalog.js](public/catalog.js), find the item by its name. Keep the existing product ID so saved links still work.
3. Update the Etsy link, price and relevant descriptions or photos. Use Canadian cents, such as 2495 for CA$24.95. The options in the file are search terms. Customers choose the actual options on Etsy.
4. Check both the preview and the Etsy page. If a listing number changes, update [the listing checks](tests/catalogue.test.js) and run the tests before publishing a preview.

## Custom work

The form builds a request on the visitor’s device. Customers can review, revise, copy or open the email in their own email app. Files must be attached in that app. No message, file, order or payment is submitted to this website.

## Former payment preview

The prior Stripe sandbox is preserved in Git history at commit d0213648ac230a092f14385915a292ecad38f039. The current preview has no Stripe integration, on-site cart, tax calculator or database binding. Old checkout requests return HTTP 410 and the old configuration URL reports payments off. Previously configured test variables do not enable payments. No external Stripe dashboard settings are required for this version.

The preview is separate from the live site. Launch is a separate decision.
