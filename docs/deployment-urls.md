# UniBuilds — Deployment & Supabase Auth URL Reference

Keep this file handy when configuring Vercel right now (`uniisbuilding.vercel.app`) and when switching over to **`unibuilds.live`**.

---

## 1. Current Setup (Before Custom Domain)

In **Supabase Dashboard → Authentication → URL Configuration**:

- **Site URL:**
  ```text
  https://uniisbuilding.vercel.app
  ```
- **Redirect URLs:**
  ```text
  https://uniisbuilding.vercel.app/auth/callback
  https://*-ayothegraphers-projects.vercel.app/auth/callback
  http://localhost:3000/auth/callback
  ```

---

## 2. When `unibuilds.live` Is Ready

### Step A — Vercel (`Project Settings → Domains`)
1. Add `unibuilds.live` as your primary domain.
2. Add `www.unibuilds.live` set to **Redirect to `unibuilds.live`**.

### Step B — Supabase (`Authentication → URL Configuration`)
1. **Replace Site URL** with:
   ```text
   https://unibuilds.live
   ```
2. **Add to Redirect URLs** *(keep the Vercel preview & `localhost` entries so branch previews and local dev keep working!)*:
   ```text
   https://unibuilds.live/auth/callback
   https://www.unibuilds.live/auth/callback
   https://uniisbuilding.vercel.app/auth/callback
   https://*-ayothegraphers-projects.vercel.app/auth/callback
   http://localhost:3000/auth/callback
   ```

### Step C — Google Cloud Console (`APIs & Services → OAuth Consent Screen`)
- Your Google OAuth **Authorized redirect URI** (`https://<project-ref>.supabase.co/auth/v1/callback`) stays **unchanged** because Supabase handles the OAuth handshake.
- Under **OAuth Consent Screen → Branding / Authorized domains**, add `unibuilds.live` and update the App Homepage link to `https://unibuilds.live`.

### Step D — Email / Edge Function Secrets (When Approval Emails Go Live)
Update your Supabase Edge Function secrets so email buttons point to the new domain:
```bash
supabase secrets set PUBLIC_APP_URL=https://unibuilds.live EMAIL_FROM="UniBuilds <notifications@unibuilds.live>"
```
