# Aether

Every leading AI model behind one quiet interface and one API key.

Aether is a private, invite-only AI workspace: a chat app in the spirit of ChatGPT and Claude, plus an OpenAI-compatible API, both running on free model providers. When one provider runs out of quota, the next one answers in the same breath.

## What it does

- **Chat.** Streaming answers, Markdown and code (with copy buttons), pasted screenshots and photos, text and code files, saved history with search, one-tap retry.
- **Voice.** Tap the mic and talk in Hindi, Hinglish or English; Aether answers out loud and keeps listening until you stop it.
- **App.** Installable on Android, iOS and desktop (Add to Home screen), opening straight into chat.
- **Astra.** A desktop voice agent that runs on the same Aether key: [aether-yrs.vercel.app/astra](https://aether-yrs.vercel.app/astra), source at [YashRaJShaRMaCODE/astra](https://github.com/YashRaJShaRMaCODE/astra).
- **Modes.** Aether (best answer), Think (reasoning), Code, Swift (fastest) and Vision. You can also search and pick any of the ~2,900 underlying models by name.
- **API keys.** Mint a key, point any OpenAI SDK at `https://<site>/v1`, done. Keys are shown once and stored only as a SHA-256 fingerprint.
- **Usage.** Requests, tokens, per-key and per-model breakdowns for the last 30 days.
- **Members.** Google sign-in (or email link), gated by an invite list. Removing a member revokes their keys at once.
- **Limits.** When every free provider is exhausted, chat says so plainly and the API returns a standard `429 rate_limit_exceeded` with `Retry-After`.

## How it fits together

```
Browser ──► Aether (Next.js on Vercel) ──► Router (OmniRoute, private Render service) ──► 60+ provider accounts
                │
                └──► Supabase (auth, chats, keys, usage; all row-level secured)
```

- `src/app/api/chat` streams chat for signed-in members; history is read server-side.
- `src/app/v1/*` is the public, key-authenticated API (OpenAI shape).
- `supabase/migrations` holds the whole schema. API-key requests never get table access; they go through two `security definer` functions that need the key's hash.
- `router/` builds the model router image. Its provider database is encrypted and is never committed here.

No secrets live in this repository. Everything sensitive is an environment variable (see `.env.example`).

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in Supabase + router values
npm run dev
```

Checks: `npm run lint`, `npm run typecheck`, `npm test`.

## Stack

Next.js 16, React 19, Tailwind v4, Motion, Supabase, OmniRoute. Built by [Yash Raj Sharma](https://yashrajsharma.is-a.dev).
