# polychat

PolyChat is an Expo/React Native real-time multilingual chat prototype. The sender
writes in their own language, while each recipient can choose the language in which
messages are displayed.

## Features

- Expo + React Native for Android and iOS
- Supabase schema and realtime message support
- Per-user preferred receiving language
- Expo demo mode with sample conversation
- Supabase Edge Function integration for server-side translation
- Persistent language selection

## Run locally

```bash
npm install
npx expo start
```

For a full Supabase connection:

1. Create a Supabase project.
2. Copy `.env.example` to `.env` and add the project URL and anon key.
3. Apply `supabase/migrations/20261230050800_create_chat.sql`.
4. Deploy `supabase/functions/translate` with
   `npx supabase functions deploy translate`.
5. Optionally set `TRANSLATION_ENDPOINT` to a LibreTranslate-compatible server.
