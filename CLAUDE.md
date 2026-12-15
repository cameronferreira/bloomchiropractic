# Bloom Chiropractic website

Static site for Dr. Melissa Crestani's chiropractic practice, live at https://www.bloomchiro.co.za. The owner is not a developer: explain git, deploys and DNS in plain terms.

## Workflow

- **Default (since 2026-12-04): staging first.** Make the change, commit it on `main` (one commit per change so it can be reverted on its own), run `scripts/deploy-staging.sh`, and send https://staging.bloomchiro.co.za. Run `git push origin main` only after the owner says "push it live"; GitHub Pages then publishes in about 40 seconds. Don't build comparison pages unless asked.
- **Undo:** "revert the last change" means `git revert` the relevant commit and push.
- On a Mac that hasn't been used for a while, `git pull` before making changes.
- `.claude/settings.json` makes every `git push` ask the owner for approval (owner's request, 2026-12-04). Staging deploys (`scripts/deploy-staging.sh`) don't ask.
- Pushing must use the GitHub account **cameronferreira** (`gh auth switch -u cameronferreira`, `gh auth setup-git`). The account rebelcameron cannot push to this repo.

## Copy voice

- NEVER refer to Dr. Melissa in the third person (user's rule, 2026-10-19). All site copy, buttons, headings, FAQs, meta descriptions and the privacy policy use "we"/"us" (e.g. "Meet Your Chiropractor", "Send us a WhatsApp"). Her name may appear only as an identifier: quoted reviews, the footer credential line, the AHPCSA disclaimer, the page title, image alt text, JSON-LD and the privacy policy's Information Officer line.
- No promises of results; describe what we do and what to expect.
- Never add a "When should I see a doctor?" section, FAQ, callout or similar red-flag/referral warning on any page (owner's explicit, permanent instruction).

## Structure

- `index.html` (homepage), `privacy.html` (served at `/privacy`; link to `privacy`, not `privacy.html`)
- `css/style.css`: design tokens at the top, plus the mobile alignment rules in its header comment
- `js/main.js` (nav, smooth scroll, animations), `js/consent.js` (cookie notice), `js/tracking.js` (contact-click events)
- `CNAME` = `www.bloomchiro.co.za`. Never delete it.
- Condition pages live in folders (`neck-shoulder-pain/index.html` is the template): absolute asset paths, nav links to `/#section`, their own in-page `#book` section with the Bookem widget, card icons as inline SVG. Add each new page to `sitemap.xml` and link its pill in the homepage "What We Treat" list.
- `scripts/deploy-staging.sh` publishes the staging copy, after `scripts/check-site.py` passes (broken links/images, alt text, JSON-LD, FAQ schema sync, matching `?v=` versions, sitemap, security.txt expiry). `_config.yml` keeps `scripts/` and this file off the live site, and includes `.well-known/`.
- After committing page changes, run `python3 scripts/update-sitemap-dates.py` (sets each `<lastmod>` from git) and commit `sitemap.xml`.
- `.well-known/security.txt` expires 2027-12-15; renew `Expires` a year ahead when the site check warns.
- FAQ structured data (FAQPage JSON-LD) is generated from the visible FAQs: after adding, removing or editing any FAQ, run `python3 scripts/update-faq-schema.py`.

## Hosting and DNS

- **Live:** GitHub Pages, repo `cameronferreira/bloomchiropractic`, custom domain `www.bloomchiro.co.za` (apex redirects to www), HTTPS enforced. Domain verified on the GitHub account.
- **Staging:** repo `cameronferreira/bloomchiropractic-staging`, domain `staging.bloomchiro.co.za`. The deploy script strips GTM, suppresses Bookem tracking via its `bookem-tracking-preview:<business id>` sessionStorage flag, and adds noindex, robots.txt and a "Staging preview" badge. Bookings on staging are real.
- **Old domain:** `mcchiropractic.co.za` (DNS at Afrihost) forwards to www.bloomchiro.co.za via the repo `cameronferreira/mcchiropractic-redirect` (GitHub Pages, meta-refresh + JS redirect pages, HTTPS enforced). The old Wix site is unpublished.
- **DNS:** Afrihost (nameservers ns.dns1.co.za, ns.dns2.co.za, ns.otherdns.net, ns.otherdns.com). Email is Google Workspace (MX smtp.google.com). Afrihost's editor rejects record names that start with `_` when entered in full; enter the short name instead.

## Tracking

- Google Tag Manager `GTM-KD7XTSG` in `<head>`, preceded by Consent Mode v2 defaults (opt-out, implied consent: granted unless the visitor turned tracking off, stored in localStorage `bloom-consent-2`), with `ads_data_redaction`. The cookie notice is information only (no Decline button, owner's choice to keep Ads conversion data) and fades after one screen of scrolling; opting out is the "Turn off tracking" button on `/privacy#cookies`, linked from "Cookie settings" in every footer.
- GA4 `G-0K7MTC4NCR`, configured inside GTM. Bookem's own Google Analytics setting is off; its GTM setting stays on so it pushes `booking_created` and `booking_cancelled`.
- dataLayer events from the site: `whatsapp_click`, `email_click`, `phone_click`, `cookie_consent_update`.

## Gotchas

- The Bookem widget (`embed.bookem.com/embed.js`, a custom element, not an iframe) rewrites the `href` of every clicked link to an absolute URL. Read `anchor.hash`, never `getAttribute('href')`, when handling in-page links.
- The hero `<img>` keeps its `aspect-ratio` in CSS so a replacement photo doesn't change the layout or the arch frame.
- `about-illustration.webp` (and the other illustrations) have a transparent background (white converted to alpha), so it works on any section colour.
