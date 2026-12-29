# Supabase Realtime load test (isolated branch)

This test harness is intentionally kept on the `realtime-load-test` branch. It is not imported by the Vite app and does not trigger the production Pages deployment.

## What it tests

- Opens one independent Supabase client/WebSocket per virtual participant.
- Uses the same Realtime topic as the app: `gwangmyeong-sanctuary`.
- Registers each virtual participant with Presence using the same player fields as `SanctuaryApp`.
- Sends `broadcast / state` movement messages using the same `{ type: 'move', player }` payload shape.
- Records subscription failures, peer counts, sent/received broadcasts, and approximate end-to-end broadcast latency.

The browser movement loop currently sends a move message at roughly 350 ms while walking. The default interval mirrors that cadence.

## Safety

The virtual participants join the **live room** and will be visible to people currently using the service. Run only during a quiet test window and tell other users beforehand. The script never writes to the prayer-request table. It only uses Presence and Broadcast, then removes its channels on exit.

The script requires `--confirm-live-room` as an explicit safety switch. Press Ctrl+C to stop early; cleanup disconnects all test clients.

## Setup (Windows PowerShell)

1. Clone the repository and switch to this branch:

```powershell
git clone https://github.com/LeeeSungHyun/gwangmyeong-metaverse.git
cd gwangmyeong-metaverse
git checkout realtime-load-test
npm install
```

2. Create a local `.env` file in the repository root (do not commit it):

```env
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

Use the same project URL and public anon/publishable key configured for the current app. Never use a service-role key. Do not send the key in chat or commit `.env`.

3. Run staged tests. Keep the real browser open and enter the room while the script is running:

```powershell
node tools/realtime-load-test.mjs --bots=5 --duration=60 --confirm-live-room
node tools/realtime-load-test.mjs --bots=10 --duration=60 --confirm-live-room
node tools/realtime-load-test.mjs --bots=20 --duration=60 --confirm-live-room
node tools/realtime-load-test.mjs --bots=29 --duration=120 --confirm-live-room
```

The real browser user plus 29 virtual participants equals 30 total participants.

Optional settings: `--interval=350` (minimum 350 ms), `--prefix=LOAD`, and `--duration=60` (10–600 seconds).

## Interpreting results

- `connected`: virtual clients that successfully subscribed and tracked Presence.
- `maxPresencePeersSeen`: maximum other participants seen by any virtual client. With 29 bots plus the real browser, each bot should eventually see 29 peers.
- `broadcastsSent` / `broadcastsReceived`: aggregate movement messages sent and received by the virtual clients.
- `latencyMs`: approximate local send-to-receive time for Broadcast events, not a measurement of the real browser's render latency.

A good first pass is all clients connected, peer counts converging to the expected total, no sustained subscription errors, and stable movement in the real browser. Browser FPS and visual smoothness must be checked separately on the user's device.
