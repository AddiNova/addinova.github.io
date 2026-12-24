# Preview AddiNova without changing addinova.ca

Start with **Part 1**. You can try the design and shopping cart without a Stripe account. Parts 2 and 3 let you simulate a purchase. You can do all of this in a browser.

**Leave GoDaddy alone.** Keep your current domain, nameservers, DNS records, email and GitHub Pages settings. Skip any prompt to add or transfer a domain. Do not merge the review branch. No bank or credit card information is needed for these steps.

## Part 1 · Open the website on a separate test address

1. Sign in to [Cloudflare](https://dash.cloudflare.com/) or [create a free account](https://dash.cloudflare.com/sign-up). Choose the free Workers plan. If Cloudflare asks for a domain, go straight to [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages).
2. Choose **Create application → GitHub** or **Import a repository**. Use the Workers option. If prompted for a `workers.dev` subdomain, pick an available short name such as `addinova-lab`. This name is independent of GoDaddy.
3. Connect the GitHub account that can access AddiNova. Under **Only select repositories**, allow **AddiNova/addinova.github.io**. Choose that repository in Cloudflare.
4. Open the project settings and expand **Advanced settings** if necessary. Set the following values before deploying. Copy the deploy command into the dashboard field. There is no terminal step.

| Cloudflare field | What to enter |
| --- | --- |
| Worker or project name | `addinova-preview` |
| Git branch or production branch, if shown | `update/responsive-storefront` |
| Advanced settings → Path (root directory) | `/storefront` |
| API token | Keep **Create new token**. If a name is required, enter `addinova-preview-build`. |
| Build command | Leave blank |
| Deploy command | `npx wrangler deploy` |
| Builds for other branches | Turn off if offered |
| Build variables and secrets | Leave empty |

5. Check the Worker name and folder. **Production branch** here means the source for this one test Worker. If you can select it now, choose `update/responsive-storefront`. If the selector only appears after setup, follow the instructions below for a missing root directory. Keep the GitHub default branch, domain and payment settings unchanged.
6. Select **Save and Deploy** or **Deploy**. If your first build shows `main` and **root directory not found**, follow the section below. A successful deployment requests a separate D1 database with the binding name `DB`. Cloudflare should create it automatically. You do not need to run database commands. The first test checkout creates the orders table.
7. Open **Visit** or find the address in **Settings → Domains & Routes**. The preview address looks like `https://addinova-preview.YOUR-SUBDOMAIN.workers.dev`. Use your actual address. This preview is public to people who have the link. The site asks search engines to skip it.
8. Open a second tab. Add `/setup` directly after `.workers.dev`, replacing anything after the host, including a possible `/#/home`. You should see **Payments are off**. Bookmark this tab.

**You can stop here.** Try the design on your phone and computer. Add two products, continue shopping and change the quantities. A request by email opens a draft. Close the draft to avoid sending anything. If you share a screenshot for help, show only the error or public preview address and hide personal details and keys.

### If Cloudflare reports “root directory not found”

1. Look at the branch above **Build settings** in the failed build. If it says `main`, that branch contains the existing website. The `storefront` folder is on the review branch.
2. In **Workers & Pages → addinova-preview → Settings → Builds → Production**, select `update/responsive-storefront` from **Production branch**. Some dashboards label this **Build → Branch control**. Leave **Disable builds** switched off and keep **Root directory** set to `/storefront`.
3. Click **Save** if shown. Refresh Settings and check that the selection stayed in place. The red banner refers to the last failed attempt until a new build finishes.
4. Check **Deployments → View build history** for a new build labelled `update/responsive-storefront`. If none appears, a new commit pushed to that branch will trigger a build. Retrying the old `main` build may repeat the same error. You do not need to edit website files or merge anything.
5. Open the new build and expand **Build settings**. Check all three values together. The branch should be `update/responsive-storefront`, the folder `/storefront` and the deploy command `npx wrangler deploy`. A log showing `npx wrangler preview` with a missing `previews` block belongs to a separate branch preview. Keep the current configuration and check the new build created after saving the branch.
6. When the review branch succeeds, resume Part 1 at step 7. If it fails, inspect the last error in the new build before making more changes.

## Part 2 · Connect Stripe for testing

### A. Give Stripe the preview address

1. In a new tab, sign in to [Stripe](https://dashboard.stripe.com/). Use the account picker to select or create a separate [sandbox](https://dashboard.stripe.com/sandboxes) for AddiNova. Confirm the sandbox name before each change. Enable two-factor authentication for the account.
2. Go to the preview’s **/setup** page and select **Copy address**. This copies a public address ending in `/api/webhook`. Stripe sends confirmation there after a test payment.
3. In that same Stripe sandbox, open **Workbench → [Webhooks](https://dashboard.stripe.com/webhooks) → Create an event destination**. Choose **Your account**. Select **Snapshot** if asked for a format. Keep the default current API version. Search for and select these four events.

   - `checkout.session.completed`
   - `checkout.session.expired`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.async_payment_failed`

4. Choose **Continue → Webhook endpoint → Continue**. Paste the copied address in **Endpoint URL**. Name the destination `AddiNova preview` if asked. Save it and keep the page open.

### B. Put two secrets in Cloudflare

Open **Cloudflare → Workers & Pages → addinova-preview → Settings → Variables and Secrets → Add**. Use the Worker's runtime settings. The Build settings are a different section.

Copy each secret directly from Stripe into Cloudflare. Never paste keys into chat, GitHub, email, the preview page or a screenshot. Use **Add variable** between entries or save them one at a time. Add the last row only after the other two.

| Variable name | Type | What to enter |
| --- | --- | --- |
| `STRIPE_WEBHOOK_SECRET` | Secret | In the new Stripe destination, reveal and copy the **Signing secret** beginning with `whsec_`. |
| `STRIPE_SECRET_KEY` | Secret | In the same sandbox, open [API keys](https://dashboard.stripe.com/apikeys). Use a restricted sandbox key beginning with `rk_test_` with permission to create Checkout Sessions, or the sandbox secret key beginning with `sk_test_`. |
| `PAYMENT_MODE` | Text | `test` in lowercase |

Choose **Deploy** for the preview Worker. A publishable key beginning with `pk_` will not work here. Never use a live key. The code rejects live mode.

Return to **/setup** and select **Check again**. You should see **Stripe test mode**. Refresh the shop tab so it picks up the new settings. This label confirms the settings look right. The test order below verifies the connection.

## Part 3 · Try a complete test purchase

1. In one browser, add **two Mini ribbed planters** and **one Cordless lamp STL**. Use **Continue shopping** between items. The preview uses the sample planter discount and one simulated Canadian shipping fee.

| Item | Expected CAD |
| --- | ---: |
| 2 × CA$19.96 | $39.92 |
| 1 × CA$12.95 | $12.95 |
| Subtotal | $52.87 |
| Simulated shipping | $7.50 |
| Total before tax | $60.37 |
| Estimated GST on all items and shipping (5%) | $3.02 |
| Estimated B.C. PST on the printed items and shipping (7%) | $3.32 |
| **B.C. total on Stripe in the sandbox** | **$66.71** |

2. Select **Continue to delivery**. Enter only fictional information. For example, use Jamie Lee, jamie@example.com, 123 Example Street, Vancouver, British Columbia, V6B 1A1. The phone number and apartment fields are optional. Select **Review order**, check the address and total, then try **Edit**. Use **Continue to Stripe** only when everything looks right.
3. Check for the sandbox label and matching total. Use Stripe’s back link once and verify that your cart is intact. Return through the review page. Stripe should have the contact email already. It may ask for billing details. Choose **Card** and use the [Stripe test card](https://docs.stripe.com/testing) `4242 4242 4242 4242` with a future expiration date and any three-digit CVC. Never use a real card.
4. Complete the simulated payment. In the original browser, wait for **Test payment confirmed**. The matching cart should clear. Look for the same amount in Stripe’s sandbox payments and a successful delivery (HTTP 200) for the completed event under the sandbox webhook. No money moves and nothing should ship.
5. Try the STL file alone. Select **Continue to contact**. Enter your test email and choose British Columbia for the billing province. The preview estimates **CA$12.95 + CA$0.65 GST = CA$13.60**. No shipping address or fee applies.

### Tax estimates in the preview

The default test mode uses the province selected at checkout and rounds each tax once to cents. We model GST/HST across Canada and B.C. PST for a seller collecting PST on printed goods and associated delivery. The preview treats separately delivered STL designs as GST/HST only. It does not model other provincial taxes or exemptions. See the [CRA rates](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/charge-collect-which-rate/calculator.html), [B.C. delivery rules](https://www2.gov.bc.ca/assets/gov/taxes/sales-taxes/publications/pst-302-delivery-charges.pdf) and [B.C. digital design guidance](https://www2.gov.bc.ca/assets/gov/taxes/sales-taxes/publications/pst-123-graphic-designers.pdf).

These estimates appear as named test lines in Stripe Checkout. They are not Stripe Tax records and must not be used to file taxes. Before accepting money, confirm registration, product classification (including STL files), shipping terms and relevant provincial obligations. Use a separately verified live tax integration. The Worker only accepts test payments. Setting `TAX_MODE` to `none` disables estimates. The separate `stripe` mode requests automatic tax instead of using these lines and needs its own tax configuration.

To pause checkout, set `PAYMENT_MODE` to `off` in Cloudflare and deploy the preview settings. Refresh the store. Test orders stay in the test database. Disabling the mode also pauses receipt checks and webhook processing, so finish testing pending events first.

## If something looks different

| What you see | What to check |
| --- | --- |
| Cloudflare wants nameservers, a custom domain or payment | Leave that screen and open Workers & Pages. Keep GoDaddy unchanged. |
| Only `main` appears or Cloudflare suggests a configuration pull request | Check the Worker’s Production branch in Settings → Builds. Follow the missing root directory instructions above. Leave GitHub’s default branch unchanged and skip any suggested merge. |
| D1 permission error | Check the preview Worker’s build permissions. Creating its database needs D1 write access. Get help with the specific error before granting wider access. Never send an API token. |
| Build fails | Open the preview Worker’s build history. Verify its name, branch and root folder, then retry the build for the review branch. |
| Payments stay off or the setup check fails | Confirm the stable address starts with `https://addinova-preview.`, the Worker has a D1 binding named `DB`, and the three entries are saved under runtime Variables and Secrets. |
| Payment stays pending | Check the payment in the Stripe sandbox first. Check the latest event delivery, the exact webhook URL and that destination’s signing secret. Correct the issue and resend the original event in Stripe. Avoid a duplicate order. |

## Where to stop

Keep the preview on its separate address. The sample shipping amount, simulated taxes, example discount and proposed return terms are for review only. Orders, quotes, reviews, refunds, STL delivery and fulfilment need an operating plan before launch. A real launch will need a separate live configuration, an approved domain plan preserving GoDaddy email records, real tax and shipping settings, backups and a review of customer-facing policies.

### Official references

[Connect GitHub](https://developers.cloudflare.com/workers/ci-cd/builds/) · [Branch settings](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/) · [Automatic D1 setup](https://developers.cloudflare.com/workers/wrangler/configuration/#automatic-provisioning) · [Cloudflare secrets](https://developers.cloudflare.com/workers/configuration/secrets/) · [Stripe sandboxes](https://docs.stripe.com/testing) · [Webhook setup](https://docs.stripe.com/webhooks) · [Key safety](https://docs.stripe.com/keys-best-practices)
