# Trophe Mobile

Meal logging and nutrition guidance for daily routines. Log meals, track macros, and get contra-balance suggestions when sodium or sugar spikes.

## Features

- Meal logging with USDA search and custom foods
- Macro and nutrient summaries per meal
- Contra-balance tips when sodium or sugar exceeds a meal limit
- Profile and goal settings (calories, sodium, sugar)
- Expo Router navigation

## Tech Stack

- Expo + React Native
- Expo Router
- Supabase (auth + data)

## Getting Started

1. Install dependencies

   ```bash
   npm install
   ```

2. Create a `.env` file at the project root

   ```env
   EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

3. Start the app

   ```bash
   npx expo start
   ```

## Useful Scripts

- `npm run start` - Start Expo
- `npm run android` - Start on Android
- `npm run ios` - Start on iOS
- `npm run web` - Start on web
- `npm run lint` - Lint the project

## Project Structure

```
app/              # Screens and routes
components/       # Reusable UI components
constants/        # Theme and shared constants
hooks/            # Custom hooks
lib/              # Supabase client and helpers
supabase/         # Functions and migrations
```

## Environment Notes

- Expo only reads `.env` from the project root.
- `EXPO_PUBLIC_*` variables are exposed to the client. Do not store server secrets.

## Contributing

1. Create a feature branch
2. Commit with clear messages
3. Open a PR with a short summary and screenshots if UI changed
