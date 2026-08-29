# Sahiwal Dairy Shop

Live inventory & sales tracking for a dairy shop — admin console (inventory, staff,
stats) and a manager sales-logging screen, backed by Supabase so every device sees
the same live data.

I wrote and reviewed this code carefully but couldn't run it against a live Supabase
project myself (no network access in the environment that generated it). Test the
steps below locally before relying on it in your shop, and treat step 3 (SQL) as the
one to check most closely.

---

## 1. Create your Supabase project

1. Go to [supabase.com](https://supabase.com) → New project.
2. Pick a name, a database password (save it somewhere), and a region close to you.
3. Wait ~2 minutes for it to provision.

## 2. Get your project keys

Dashboard → **Project Settings → API**. Copy:
- **Project URL**
- **anon public** key

## 3. Run the database schema

Dashboard → **SQL Editor → New query** → paste the entire contents of
`supabase/schema.sql` from this project → **Run**.

This creates two tables (`staff_profiles`, `shop_data`), turns on Row Level Security,
and adds the policies that let staff read shared data while only admins can manage
other people's profiles.

## 4. Create your own login

Dashboard → **Authentication → Users → Add user**. Enter your own email and a
password. This is how you'll sign in as admin.

## 5. Configure and run the app locally

```bash
cd sahiwal-dairy-shop
cp .env.example .env.local
# edit .env.local and paste in your Project URL + anon key
npm install
npm run dev
```

Open the local URL it prints, sign in with the email/password from step 4.
You'll land in **manager** view for now — that's expected, see next step.

## 6. Make yourself admin

Dashboard → **Table Editor → staff_profiles** → find your row → set `is_admin` to
`true` → save. Reload the app — you should now see the full Admin console.

## 7. Add your staff

For each staff member:
1. Dashboard → **Authentication → Users → Add user** → enter their email + a
   password you give them.
2. Copy their **User UID** (shown in the users list).
3. In the app, go to the **Staff** tab → **Add staff** → paste that UID and their
   email, plus name / role / phone / shift times → **Add**.

They can now sign in with their own email and password, and only see the
sales-logging screen (never inventory or other admin controls).

> This two-step process (Supabase dashboard, then the app) is the trade-off of a
> client-only app: creating login credentials safely requires Supabase's own admin
> tools rather than a "create password" button inside the app itself. If you'd
> rather have a single "Add Staff" button that does both at once, that needs a small
> server-side function (a Supabase Edge Function) — happy to build that next if
> you want it.

## 8. Push to GitHub

```bash
cd sahiwal-dairy-shop
git init
git add .
git commit -m "Sahiwal Dairy Shop — initial version"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/sahiwal-dairy-shop.git
git push -u origin main
```

(`.env.local` is already in `.gitignore` — your Supabase keys won't be committed.)

## 9. Deploy on Vercel

1. [vercel.com](https://vercel.com) → **New Project** → import the GitHub repo.
2. Framework preset: Vite (should auto-detect).
3. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. **Deploy**. You'll get a permanent URL like `sahiwal-dairy-shop.vercel.app`.

## 10. Install it on phones / tablets

Open the Vercel URL on the shop tablet or your phone's browser:
- **Android (Chrome)**: menu → "Add to Home screen" / "Install app".
- **iPhone/iPad (Safari)**: Share button → "Add to Home Screen".

It'll behave like a real installed app — full-screen, its own icon, no browser
address bar. This is what `public/manifest.json` and `public/sw.js` set up.

## 11. Optional: swap the icon

`public/icon.svg` is a simple placeholder milk-bottle mark. Replace it with your
shop's real logo (as an SVG, or update `manifest.json` / `index.html` to point at a
PNG) whenever you're ready.

---

### If something breaks

The most likely failure points are the RLS policies in `supabase/schema.sql` — if
you get "row-level security" errors when logging a sale or adding staff, that's the
first place to look. Paste me the exact error and I can help debug it.
