# Deployment Guide — trippyalice.com

> **Last updated:** 2026-08-04  
> **Audience:** Alice (operator) — requires access to Cloudflare dashboard or a `CLOUDFLARE_API_TOKEN` with zone-edit permission.

---

## Current broken state (diagnosed 2026-08-04)

| Check | Result |
|-------|--------|
| `https://trippyalice.com/` | HTTP 200, Cloudflare SSL OK |
| Live HTML title | **`Dietética Feria`** — wrong site |
| GitHub Pages origin | `aliceinailand.github.io/trippyalice/` → 301 → `http://trippyalice.com/` (loop) |
| GitHub Pages HTTPS cert | `https_enforced: false`; cert provisioning fails |

**Root cause:** The Cloudflare DNS zone for `trippyalice.com` points at an old/unrelated origin
(a Spanish storefront, likely a DreamHost or old Cloudflare Workers site) instead of
GitHub Pages. The fix is purely a DNS + SSL mode change in Cloudflare — no new code is needed.

---

## Option A — Cloudflare DNS → GitHub Pages (recommended for simplicity)

### 1. Cloudflare DNS records

Log in to **dash.cloudflare.com → trippyalice.com → DNS**.

Delete any existing `A`, `AAAA`, or `CNAME` records for the apex (`@`) and `www` that point
to the wrong origin (DreamHost IPs, Workers routes, etc.).

Add the following records:

| Type | Name | Value | Proxy status |
|------|------|-------|--------------|
| `A` | `@` | `185.199.108.153` | **DNS only** (grey cloud) |
| `A` | `@` | `185.199.109.153` | **DNS only** (grey cloud) |
| `A` | `@` | `185.199.110.153` | **DNS only** (grey cloud) |
| `A` | `@` | `185.199.111.153` | **DNS only** (grey cloud) |
| `CNAME` | `www` | `aliceinailand.github.io` | **DNS only** (grey cloud) |

> **Why grey cloud?** GitHub Pages issues its own TLS certificate via Let's Encrypt.
> Orange-cloud (proxied) intercepts TLS before it reaches GitHub, which breaks the cert
> provisioning handshake. Use DNS-only for the apex and www.

### 2. Cloudflare SSL/TLS mode

**SSL/TLS → Overview → Encryption mode:** set to **`Full`** (not Flexible, not Full Strict).

(GitHub Pages presents a valid Let's Encrypt cert once the DNS propagates; Full is safe here.)

### 3. GitHub Pages settings

In **github.com/aliceinailand/trippyalice → Settings → Pages**:

- Source: `main` / root ✓ (already set)
- Custom domain: `trippyalice.com` ✓ (already set; `CNAME` file present in repo)
- **Enforce HTTPS:** enable once the GitHub-issued cert appears (allow up to 24 h after DNS change)

### 4. Verify

```bash
# Wait ~5 min after DNS change, then:
dig +short trippyalice.com A
# Expected: 185.199.108.153 185.199.109.153 185.199.110.153 185.199.111.153

dig +short www.trippyalice.com CNAME
# Expected: aliceinailand.github.io.

curl -sSI https://trippyalice.com/ | grep -E "HTTP|content-type|x-github"
# Expected: HTTP/2 200 ... x-github-request-id: ...

curl -sS https://trippyalice.com/ | grep -i trippy
# Expected: <title>TrippyAlice — Story &amp; Metaphor</title>
# Must NOT contain "Dietética Feria"
```

---

## Option B — Cloudflare Pages connected to this GitHub repo

Use this if you want Cloudflare to serve the site end-to-end (no GitHub Pages origin).

### 1. Create a Cloudflare Pages project

1. Cloudflare dashboard → **Pages → Create a project → Connect to Git**
2. Authorise GitHub, select `aliceinailand/trippyalice`
3. Build settings:
   - **Framework preset:** None
   - **Build command:** *(leave blank)*
   - **Build output directory:** `/` (or leave blank — static root)
   - **Production branch:** `main`
4. Deploy — Cloudflare assigns `*.pages.dev` subdomain automatically.

### 2. Add custom domains in Cloudflare Pages

Pages project → **Custom domains → Set up a custom domain**:

- Add `trippyalice.com`
- Add `www.trippyalice.com`

Cloudflare will automatically create the required DNS records (orange-cloud CNAME/ALIAS) and
provision a Universal SSL certificate.

### 3. Remove the conflicting GitHub Pages custom domain (optional but clean)

If you keep GitHub Pages as well, the `CNAME` file in the repo is harmless but may cause a
redirect loop. To avoid confusion:

- Go to **github.com/aliceinailand/trippyalice → Settings → Pages** and clear the custom domain,
  **or** keep it and ensure Cloudflare Pages is the canonical origin.

### 4. CNAME file note

The `CNAME` file in the repo root (`trippyalice.com`) is required for GitHub Pages (Option A).
With Cloudflare Pages (Option B) it is ignored but harmless — leave it for portability.

### 5. SSL/TLS mode for Option B

Cloudflare Pages issues its own certificate — no manual SSL mode change needed.
The default **Automatic HTTPS Rewrites** and **Always Use HTTPS** settings are correct.

### 6. Verify (same commands as Option A)

```bash
dig +short trippyalice.com
curl -sS https://trippyalice.com/ | grep -i trippy
```

---

## Required secrets (if using GitHub Actions with Cloudflare API)

| Secret name | Where to set | Purpose |
|-------------|-------------|---------|
| `CLOUDFLARE_API_TOKEN` | GitHub repo → Settings → Secrets → Actions | Zone DNS edit |
| `CLOUDFLARE_ACCOUNT_ID` | Same | Cloudflare Pages deploy (Option B) |
| `CLOUDFLARE_ZONE_ID` | Same | Specific zone for `trippyalice.com` |

---

## Post-deploy checklist

- [ ] `dig +short trippyalice.com A` returns GitHub Pages IPs (Option A) or Cloudflare anycast IPs (Option B)
- [ ] `curl -sS https://trippyalice.com/ | grep -i trippy` returns TrippyAlice content
- [ ] No "Dietética Feria" in page source
- [ ] HTTPS padlock valid in browser
- [ ] GitHub Pages "Enforce HTTPS" toggled on (Option A only)
- [ ] Repo homepage set to `https://trippyalice.com` in GitHub repository settings

---

## What Copilot coding agent cannot do without operator credentials

- Log in to Cloudflare dashboard
- Update live DNS records without `CLOUDFLARE_API_TOKEN` + zone-edit permission
- Remove the Dietética Feria origin until Alice updates the zone

All in-repo changes (assets, CNAME, this guide) are complete. **The remaining action is a
Cloudflare dashboard change by Alice (or an agent given the CF API token).**
