# BebaPoa 🛍️🏍️📍

**Shop many shops. Collect at one spot.** *Beba* (carry) + *poa* (cool).

In Nairobi, one errand often means five shops across River Road, Luthuli, Gikomba and Marikiti. BebaPoa lets a customer buy from all of them in **one order**, sends **one runner** on **one trip**, and drops everything at **one collection hub** with a named contact person — on the web, as an Android/iPhone app, or entirely on **WhatsApp**.

## What's in it

| Who | Web / app | WhatsApp |
|---|---|---|
| Customer | Multi-shop basket, fee breakdown, pick a hub, track order | `hi` → menu → item codes (`L1x2, M2`) → hub → name → `YES` |
| Seller | Dashboard of incoming items, **Mark ready** | Order alert, reply `READY BP-XXXXX` |
| Runner | Job board, route map, per-shop **Got it**, **Delivered to hub** | Job alert, `ACCEPT`, `GOT BP-XXXXX L`, `HUB BP-XXXXX` |
| Hub | Live map of hubs with contact, hours, call/WhatsApp/directions | Customer gets “ready at hub” + map pin + contact |

## Revenue model (all levers in `public/core.js` → `FEES`)

1. Customer service fee – 5% of basket (min KES 50)
2. Seller commission – 3% of goods (free listing)
3. Runner trip cut – 15% of trip fee (KES 150 + 80 per extra shop)
4. Hub handling – KES 30/order, split 50/50 with partner hubs
5. BebaPoa Plus subscription – KES 499/month
6. Seller Pro subscription – KES 999/month
7. Sponsored placement in WhatsApp menu & app
8. Business accounts with monthly invoicing

The **Business** tab shows unit economics and a live revenue projection.

## Run locally

```
npm test            # unit + API + WhatsApp conversation tests
npx vercel dev      # http://localhost:3000
```

## Go-live checklist

| Env var (Vercel → Settings → Environment Variables) | Purpose |
|---|---|
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Upstash Redis (Vercel Marketplace). **Without it data is in memory and resets.** |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | Meta WhatsApp Cloud API – sending messages |
| `WHATSAPP_VERIFY_TOKEN` | Any secret string; use it when registering the webhook `https://<domain>/api/whatsapp` |
| `WHATSAPP_APP_SECRET` | Rejects forged webhooks (signature check) |
| `PUBLIC_URL` | Site URL used in bot links |

Before real money: add phone OTP login for seller/runner dashboards, M-Pesa Daraja STK push + callback that calls `act(id, 'pay')`, and replace the seed shops, hubs and phone numbers (placeholders `2547000000xx`) in `public/core.js`.

## Apps

- **Android**: GitHub Actions builds `BebaPoa.apk` on every push to `main` and publishes it to the `apk-latest` release.
- **iPhone**: install from Safari → Share → *Add to Home Screen* (PWA). A native App Store build needs an Apple Developer account and a Mac (`npx cap add ios`).
