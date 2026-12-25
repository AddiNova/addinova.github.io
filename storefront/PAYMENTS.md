# Product availability and quote requests

## Inventory

The source catalogue contains five printed products and six digital files. [stock.json](stock.json) controls what to include on AddiNova. A product is included only when its exact ID is set to `true`. A missing entry stays hidden, and the build rejects misspelled IDs and values other than true or false. Inventory and prices do not sync with Etsy.

A build writes a filtered catalogue and only its matching gallery photos. With no stock, the shop, product search and old product links all show the same availability notice. The product finder and storefront links return when stock is enabled. Past customers can always access their Etsy purchases from Order help.

The GitHub repository is public. Keeping a product off the site does not make the source data private or deactivate the listing on Etsy.

## Maintain a listing

1. Find the item in [catalog.js](catalog.js). Keep its ID stable so saved links work again when restocked.
2. Check the public Etsy listing, price, descriptions and photos. Use Canadian cents, such as 2495 for CA$24.95. Options in the file are search terms. Customers choose their actual options on Etsy.
3. When a listing number changes, update [the listing checks](tests/catalogue.test.js). Run the tests, enable the item and confirm it in the preview before preparing a release.

Etsy handles choices, quantity, delivery, tax, the final price, payment and the return policy for each listing.

## Custom work

Visitors can review, revise or copy a request and open it in their email app. They attach any files and send the message there. The site never submits their request or processes a payment.

The preview Worker rejects retired payment requests. Its configuration endpoint reports payments off. The static production files contain no payment service, on-site cart, tax calculator or database connection.
