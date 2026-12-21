# OrderKing Cleaning Plan Manager — Mobile

Expo + React Native + TypeScript for cleaning staff: today's rooms, QR scanning, offline sync, history, and profile.

## Setup

```bash
npm install
cp .env.example .env
# edit EXPO_PUBLIC_API_URL if needed
npm start
```

Keep the Fastify backend running on port 3000. Scan the QR code with Expo Go, or press `a` / `i` for an emulator.

## Demo login

| Email | Password |
|-------|----------|
| `staff@orderking.local` | `Password123!` |

## Screens

- Login, registration, and forgot password.
- Today’s rooms, with search, floor and status filters, pull-to-refresh, and loading and empty states.
- QR scan, with an optional checklist and photo, followed by a confirmation screen.
- Offline scans stay in a queue marked “Pending sync” and sync automatically when the phone is online again.
- History and profile.

## Check

```bash
npm run typecheck
```

### API URL tips

| Where you run the app | Typical `EXPO_PUBLIC_API_URL` |
|------------------------|------------------------------|
| iOS simulator | `http://localhost:3000` |
| Android emulator | `http://10.0.2.2:3000` |
| Physical device | `http://<your-pc-lan-ip>:3000` |
