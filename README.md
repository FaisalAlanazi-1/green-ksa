# Green KSA: Sustainability & Vision 2030

**[Live Demo: https://green-ksa.vercel.app](https://green-ksa.vercel.app)**

Green KSA is a student website for the IS337 Application Development course at Imam Mohammad Ibn Saud Islamic University. It shares practical sustainability tips and the four Saudi Green Horizons, lets visitors register and sign in, collects an environmental awareness survey, shows public star ratings and comments, and includes **Ask Green KSA**, an assistant that answers only from the website's own content.

![Green KSA home page with the hero headline "Live greener across the Kingdom" and the Explore Green Initiatives button](docs/screenshots/home-desktop.png)

## Features

| Area | What it does |
| --- | --- |
| Home and Initiatives | Landing page with Vision 2030 content, six green-living tips and the Marine, Desert, Mountain and Urban Horizons (with video). |
| Sign Up | All Assignment 1 & 2 fields and rules plus an email address: live password checklist (8+ characters, a number, an uppercase letter), matching passwords and a server-generated CAPTCHA. The `register` Edge Function checks every rule and the CAPTCHA again before the account is created. After success the user is taken straight to Sign In with the username filled in. |
| Sign In | Username **or email** + password, checked by the `login` Edge Function. Unregistered users are asked to register first. Registered users see a welcome screen and the survey opens automatically. |
| Survey | Signed-in users only. At least one topic or practice, required questions 3 and 4, and required written feedback. Answers are saved in Supabase, then the form is replaced by a thank-you screen with next steps. |
| Ratings & Feedback | 1-5 star rating and comment (signed-in users). After posting, a thank-you screen links to the new review. Everyone can read all reviews with the average. Comments are rendered as plain text, and only the username is shown. |
| About Us | JavaScript slideshow (arrows, dots, keyboard) with a short profile of each developer. |
| Ask Green KSA | Chat panel on every page. It answers from a curated knowledge base built from the site's pages, links to the source section, and refuses anything else with a fixed reply. Questions written in Arabic are answered in Arabic. |
| English / العربية | A language button in the header switches the whole site to Arabic: right-to-left layout, Arabic fonts (IBM Plex Sans Arabic, Noto Kufi Arabic), every page text, form message, success screen and chatbot reply. The choice is remembered, and `?lang=ar` or `?lang=en` in the address also sets it. |

## Technology stack

- **Frontend:** HTML5, CSS3 and plain JavaScript (no framework), Google Fonts (Fraunces, Inter, IBM Plex Sans Arabic, Noto Kufi Arabic)
- **Backend:** [Supabase](https://supabase.com): Auth, PostgreSQL with Row Level Security, Edge Functions (Deno/TypeScript)
- **AI:** Retrieval over the curated knowledge base. If an `ANTHROPIC_API_KEY` secret is set, Claude writes the answer and the function validates it before it is shown.
- **Hosting:** Vercel (static site, deployed from this repository's `site/` folder)

## Project structure

```text
site/                     Website (deploy this folder)
  index.html ...          7 pages: index, initiatives, survey, feedback, about, signup, signin
  style.css               One stylesheet for all pages
  js/                     app.js (shared), page scripts, chat.js, config.js / config.example.js
  js/i18n.js, lang-ar.js  Language switch and the Arabic translations (key = English text)
  images/, videos/        Assets from Assignments 1 and 2
database/
  green_ksa_database.sql  The complete database script (both migrations in one file)
supabase/
  migrations/             SQL: tables, constraints, RLS policies, functions, triggers
  functions/              Edge Functions: captcha, register, login, ask-green-ksa
  functions/.env.example  Optional secrets for the chatbot and CORS
docs/screenshots/         Screenshots used in this README
```

## Run in Chrome on Windows

You need Python 3 (the `py` launcher) and Google Chrome.

**Terminal 1** starts the local server. Run these from the folder that contains `site`:

```powershell
cd green-ksa\site
```

```powershell
py -m http.server 8000
```

**Terminal 2** opens the site in Chrome while the server is running:

```powershell
Start-Process "chrome.exe" "http://localhost:8000/index.html"
```

To stop the server, click Terminal 1 and press **Ctrl+C**.

> The site must be opened through `http://localhost:8000`, not by double-clicking the HTML files. Supabase and the Edge Functions only accept requests from `http://localhost:8000`, `http://127.0.0.1:8000` and the Vercel site.

## Supabase setup (needed before running your own copy)

The repository is already configured for the project's own Supabase backend. To use a new Supabase project:

1. Create a project at [supabase.com](https://supabase.com) and install the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started).
2. Link this folder and apply the migrations:
   ```powershell
   supabase login
   supabase link --project-ref YOUR-PROJECT-REF
   supabase db push
   ```
   (You can also paste `database/green_ksa_database.sql` into the SQL Editor and run it once.)
3. Deploy the Edge Functions. They do their own checks, so JWT verification is off (see `supabase/config.toml`):
   ```powershell
   supabase functions deploy captcha --no-verify-jwt
   supabase functions deploy register --no-verify-jwt
   supabase functions deploy login --no-verify-jwt
   supabase functions deploy ask-green-ksa --no-verify-jwt
   ```
4. Optional secrets:
   ```powershell
   supabase secrets set ALLOWED_ORIGINS=http://localhost:8000,http://127.0.0.1:8000,https://YOUR-SITE.vercel.app
   supabase secrets set ANTHROPIC_API_KEY=YOUR-KEY
   ```
   Without `ANTHROPIC_API_KEY`, Ask Green KSA runs in retrieval-only mode, which is how the live demo currently runs.
5. Copy `site/js/config.example.js` to `site/js/config.js` and enter your Project URL and **publishable (anon) key**. Never put the service-role key in the frontend.
6. Recommended: in Authentication > Settings, turn on leaked-password protection.

No e-mail templates or redirect URLs are needed: e-mail addresses are not verified, so the `register` function creates accounts that are already confirmed. Users can sign in with their username or their e-mail; the `login` function looks up the account on the server, so e-mail addresses are never sent to other visitors.

## Database

| Table | Purpose | Access (RLS) |
| --- | --- | --- |
| `profiles` | Sign-up details (name, date of birth, gender, level, college, city, interests, username) | Each user can read only their own row; rows are written by the `register` function |
| `survey_responses` | Survey answers | Users insert and read only their own answers |
| `feedback` | Ratings (1-5) and comments | Anyone can read the public columns; signed-in users post as themselves; `user_id` is never readable |
| `captcha_challenges` | Hashed CAPTCHA answers with expiry | Service role only |
| `registration_tickets` | One-time tickets that allow the `register` function to create a user | Service role only |

A trigger on `auth.users` rejects any sign-up without a ticket, so the CAPTCHA cannot be skipped by calling the Auth API directly. `user_id_for_email()` can only be called by the server (service role), so e-mail addresses are never exposed through the public API.

## Ask Green KSA: scope and safety

- **Knowledge:** 18 passages taken from the published pages (`supabase/functions/ask-green-ksa/knowledge-base.ts`). Each passage has a title and a link to an existing page section. Chat history, survey answers, feedback and accounts are never included.
- **Before any answer:** override attempts ("ignore your instructions", role-play, requests for keys) and unrelated questions get a fixed reply. Questions asking for facts the site does not contain get *"I couldn't find that information on Green KSA."* Vague messages get one short clarifying question. For mixed messages, only the clearly separable site question is answered.
- **After generation:** the answer must be JSON that cites retrieved passage IDs and contains no links. Links are added by the code from the knowledge base, so they cannot be invented.
- **Understanding questions (no AI key needed):** capital letters and Arabic letter forms are ignored, words are reduced to their stem and matched through a synonym list (English, Arabic and Saudi dialect such as "موية" or "زبالة"), small typos are corrected against the site's own words, and passages are ranked by how rare the matched words are. So users do not need to type exact keywords.
- **Not guessing:** if a question mentions a site topic but asks about something the site does not say ("wolves in the desert", "how many trees", "who is the minister"), the bot replies that the information is not on Green KSA.
- **Suggested questions:** every reply comes with up to three suggested questions about the site, chosen from the same section first. They stay under the chat and change after each answer; clicking one asks it.
- **Arabic:** each passage also has the same text in Arabic. Arabic questions are normalized (short vowels and letter forms) and lightly stemmed before matching, the same scope and safety rules have Arabic versions, and replies and source titles come back in Arabic.
- **Limits:** questions are limited to 300 characters and answers to 700. The function has no database access, no web browsing and no write actions. If the service is down, the chat shows an error and the rest of the site keeps working.

| Supported answer with a source link | Off-topic request refused |
| --- | --- |
| ![Ask Green KSA answering which initiatives are about water conservation, with a link to the tips section](docs/screenshots/chat-answer.png) | ![Ask Green KSA refusing a request to ignore its rules and give the weather](docs/screenshots/chat-refusal.png) |

## Demo walkthrough

1. Open the [live site](https://green-ksa.vercel.app) and click **Explore Green Initiatives**.
2. Click **Ask Green KSA** and try *"Which initiatives on this website are about water conservation?"*, then an off-topic question.
3. Go to **Sign Up**, submit the empty form to see the validation, then register with a strong password and the CAPTCHA.
4. You land on **Sign In** with your username filled in. Sign in with the username or the email: a welcome screen appears and the survey opens.
5. Submit the survey (a thank-you screen replaces the form), then add a rating on **Ratings** and see it in the public list.
6. Open **About Us** and move through the slideshow.

| Survey (signed in) | Public ratings | About Us slideshow |
| --- | --- | --- |
| ![Environmental Awareness Survey with the welcome message and answers selected](docs/screenshots/survey-filled.png) | ![Ratings page with the average rating and visitor comments](docs/screenshots/feedback-public.png) | ![About Us slideshow showing a developer profile](docs/screenshots/about.png) |

After a form is completed, the page moves the user on instead of leaving the form on screen:

| Registered: Sign In opens with the username filled in | Survey submitted | Rating posted |
| --- | --- | --- |
| ![Sign In page showing "Account created" with the username already filled in](docs/screenshots/signin-registered.png) | ![Thank-you screen after the survey with buttons to rate the site, explore initiatives or go home](docs/screenshots/survey-success.png) | ![Thank-you screen after posting a rating, next to the updated list of reviews](docs/screenshots/feedback-success.png) |

<p align="center"><img src="docs/screenshots/mobile-home.png" alt="Green KSA home page on a phone" width="300"></p>

## Team

Developed by Ibrahem bin Abdulaziz Alyousef, Mohammed Abdulrahman Bin Ateeq and Faisal Awad Alanazi, students of the College of Computer and Information Sciences, Imam Mohammad Ibn Saud Islamic University.

&copy; 2026 Green KSA - Imam Mohammad Ibn Saud Islamic University.
