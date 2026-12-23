# AddiNova checkout and launch guide

**Checkout starts off.** Customers can prepare an email request without being charged. When you enable Stripe, customers review their cart and then pay on Stripe’s own checkout page. Stripe sends payouts to the bank account you select in Stripe.

Keep the source in GitHub. Run the store on a server such as Render. [GitHub Pages rules](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) exclude running an online store. The existing homepage and domain stay in place while you test.

## 1. Open a hosted preview

1. Once the update branch is on GitHub, sign in to [Render](https://dashboard.render.com/). Choose **New → Blueprint** and connect only the AddiNova repository.
2. Select the update branch, `update/responsive-storefront`. Leave the Blueprint path as `render.yaml`. The file selects the `storefront` folder and Node 24. It requests one **paid** web service with a 1 GB persistent disk. Review the cost before choosing **Deploy Blueprint**.
3. In the Blueprint settings, turn **Auto Sync** to **No**. The service already has automatic code deployments disabled. Use **Manual Deploy → Deploy a specific commit** for reviewed upgrades.
4. Open the assigned HTTPS address ending in `.onrender.com`. This preview is public. Leave your domain settings alone. Visit `/api/config` at the preview address and confirm the mode reads `off`.

[Render Blueprints](https://render.com/docs/infrastructure-as-code) · [Manual deployments](https://render.com/docs/deploys) · [Persistent disks](https://render.com/docs/disks)

## 2. Try payments without moving money

1. Sign in to [Stripe](https://dashboard.stripe.com/) and [enable two-factor authentication](https://docs.stripe.com/get-started/account/activate). Select a [sandbox](https://docs.stripe.com/testing-us) using the account switcher.
2. In [Workbench → Webhooks](https://dashboard.stripe.com/webhooks), add a destination for your own account. Choose a webhook endpoint with **snapshot events**. Use your preview address followed by `/api/webhook`. Select these four events.

   - `checkout.session.completed`
   - `checkout.session.expired`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.async_payment_failed`

3. In the Render service, open **Environment**. Add the following settings together and save and deploy. Enter sensitive values directly in Render. Keep keys out of chat, email, source files, screenshots and GitHub. Prefer a [restricted API key](https://docs.stripe.com/keys-best-practices) with only the permissions needed to create Checkout Sessions.

| Render setting | Sandbox value |
| --- | --- |
| `SITE_URL` | Your exact HTTPS preview address, without a trailing slash |
| `PAYMENT_MODE` | `test` |
| `STRIPE_SECRET_KEY` | Secret or restricted key from [sandbox API keys](https://dashboard.stripe.com/apikeys) |
| `STRIPE_WEBHOOK_SECRET` | The signing secret beginning with `whsec_` from the new sandbox endpoint |
| `SHIPPING_CENTS` | A trial flat fee, for example `750` for CA$7.50 per physical order |
| `TAX_MODE` | `none` for a no-tax simulation or `stripe` to test configured Stripe Tax |

4. Confirm the cart shows **Stripe test mode**. Add a printed item and a digital item. Try cancelling on Stripe, then check that the cart is intact. Repeat and use [Stripe’s test card](https://docs.stripe.com/testing) `4242 4242 4242 4242`, a future expiry and any three-digit security code. Never use real payment data in a sandbox.
5. Check the receipt, the sandbox payment and the [webhook delivery](https://docs.stripe.com/webhooks). A successful payment should show as paid and the endpoint should return HTTP 200. Check that digital-only orders have no shipping fee. If anything stays pending, check Stripe before retrying.

## 3. Approve a live launch separately

- Confirm inventory, prices, the sample planter discount, return terms, privacy language, delivery times and a flat Canadian shipping fee. Physical orders accept Canadian addresses. Digital-only checkout does not apply that shipping restriction.
- Confirm tax obligations with your accountant. Set up [Stripe Tax](https://docs.stripe.com/tax/set-up) and registrations before selecting `stripe`. Check the physical and digital classifications, using `PHYSICAL_TAX_CODE` and `DIGITAL_TAX_CODE` for the verified codes when needed. Select `none` only if you have confirmed that no tax should be added.
- Complete Stripe’s [account activation](https://docs.stripe.com/get-started/account/activate). Enter your business bank details only in [Stripe payout settings](https://dashboard.stripe.com/settings/money-management). Review the [payout schedule](https://docs.stripe.com/payouts).
- When ready, [connect your domain to Render](https://render.com/docs/custom-domains). Preserve existing email records. Confirm HTTPS and repeat the sandbox checks with the final `SITE_URL` and webhook address.
- In Stripe’s live account, create a separate live webhook for the same four events. In Render, set the final shipping and tax settings, replace both secrets with the live values, then set `PAYMENT_MODE` to `live` and `ENABLE_LIVE_PAYMENTS` to `yes` together. This enables real charges. Check [Stripe’s launch checklist](https://docs.stripe.com/get-started/checklist/go-live) before saving.

## 4. Handle orders

Check [Stripe Payments](https://dashboard.stripe.com/payments) for successful payment, amount, order reference, customer details and shipping address. Match the order ID and product options. A screenshot or a return to the website alone cannot establish payment. **Shipping, sending private STL files, answering requests and handling [refunds](https://docs.stripe.com/refunds) are manual.** Keep private files outside the public repository. Refund status and shipment tracking do not automatically update on the site.

Keep the persistent disk mounted at `/var/data` and use one server instance. Back up the order database before changing hosting. To pause new checkout, set `PAYMENT_MODE` to `off` and deploy. Existing Stripe checkout links can remain active. Review unfinished payments in Stripe and reconcile any missed webhook deliveries when restoring service.
