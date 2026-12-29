import { createClient } from '@supabase/supabase-js';
import WebSocket from 'ws';
import { randomUUID } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';

function loadEnvFile() {
  if (!existsSync('.env')) return;
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

function arg(name, fallback) {
  const item = process.argv.find(value => value.startsWith(`--${name}=`));
  return item ? item.slice(name.length + 3) : fallback;
}

loadEnvFile();
const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const key = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
const botCount = Number(arg('bots', '5'));
const durationSeconds = Number(arg('duration', '60'));
const intervalMs = Number(arg('interval', '350'));
const prefix = String(arg('prefix', 'LOAD'));
const liveConfirmed = process.argv.includes('--confirm-live-room');

if (!url || !key) {
  console.error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. Set them in .env; do not paste keys into chat.');
  process.exit(1);
}
if (!liveConfirmed) {
  console.error('Safety stop: add --confirm-live-room to confirm that test characters will appear in the live room.');
  process.exit(1);
}
if (!Number.isInteger(botCount) || botCount < 1 || botCount > 29) {
  console.error('--bots must be an integer from 1 to 29. The real user makes the total 2 to 30.');
  process.exit(1);
}
if (!Number.isFinite(durationSeconds) || durationSeconds < 10 || durationSeconds > 600) {
  console.error('--duration must be between 10 and 600 seconds.');
  process.exit(1);
}
if (!Number.isInteger(intervalMs) || intervalMs < 350 || intervalMs > 5000) {
  console.error('--interval must be 350–5000 ms. 350 ms mirrors the current game movement broadcast interval.');
  process.exit(1);
}

const TOPIC = 'gwangmyeong-sanctuary';
const bots = [];
const metrics = { connected: 0, failed: 0, broadcastsSent: 0, broadcastsReceived: 0, latency: [], maxPeers: 0 };
let stopping = false;
const startedAt = Date.now();

function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * p) - 1)];
}

function report() {
  const elapsed = Math.max(1, (Date.now() - startedAt) / 1000);
  const lat = metrics.latency;
  const avg = lat.length ? lat.reduce((sum, value) => sum + value, 0) / lat.length : 0;
  console.log(JSON.stringify({
    elapsedSeconds: Math.round(elapsed),
    bots: botCount,
    connected: metrics.connected,
    failed: metrics.failed,
    maxPresencePeersSeen: metrics.maxPeers,
    broadcastsSent: metrics.broadcastsSent,
    broadcastsReceived: metrics.broadcastsReceived,
    receiveRatePerSecond: Number((metrics.broadcastsReceived / elapsed).toFixed(1)),
    latencyMs: { samples: lat.length, average: Number(avg.toFixed(1)), p95: percentile(lat, 0.95), max: lat.length ? Math.max(...lat) : 0 }
  }, null, 2));
}

async function createBot(index) {
  const id = randomUUID();
  const angle = (Math.PI * 2 * index) / botCount;
  const radius = 7.5;
  const player = {
    id,
    name: `${prefix}-${String(index + 1).padStart(2, '0')}`,
    gender: index % 2 ? 'female' : 'male',
    avatarStyle: index % 5,
    color: ['#8faec8', '#a6bd91', '#d6c17e', '#c99cac', '#dca878'][index % 5],
    x: Math.cos(angle) * radius,
    z: -3 + Math.sin(angle) * radius,
    facing: angle,
    floorY: 0,
    action: 'idle'
  };
  const client = createClient(url, key, {
    realtime: { transport: WebSocket, params: { eventsPerSecond: 10 } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });
  const channel = client.channel(TOPIC, {
    config: { presence: { key: id }, broadcast: { self: false } }
  });

  let resolveReady;
  let rejectReady;
  const ready = new Promise((resolve, reject) => { resolveReady = resolve; rejectReady = reject; });
  const readyTimeout = setTimeout(() => rejectReady(new Error('Subscribe timeout')), 20000);
  channel
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState();
      const peers = Object.values(state).flat().filter(item => item.id !== id);
      metrics.maxPeers = Math.max(metrics.maxPeers, peers.length);
    })
    .on('broadcast', { event: 'state' }, ({ payload }) => {
      if (payload?.sentAt) metrics.latency.push(Math.max(0, Date.now() - payload.sentAt));
      metrics.broadcastsReceived++;
    })
    .subscribe(async status => {
      if (status === 'SUBSCRIBED') {
        try {
          await channel.track(player);
          clearTimeout(readyTimeout);
          resolveReady();
        } catch (error) {
          clearTimeout(readyTimeout);
          rejectReady(error);
        }
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        clearTimeout(readyTimeout);
        rejectReady(new Error(status));
      }
    });

  bots.push({ client, channel, timer: null, player });
  await ready;
  const phase = angle;
  const timer = setInterval(() => {
    const t = (Date.now() - startedAt) / 1000;
    const a = phase + t * 0.16;
    player.x = Math.cos(a) * radius;
    player.z = -3 + Math.sin(a) * radius;
    player.facing = a + Math.PI / 2;
    player.action = 'walk';
    const message = {
      type: 'move',
      sentAt: Date.now(),
      player: { ...player }
    };
    channel.send({ type: 'broadcast', event: 'state', payload: message })
      .then(result => { if (!result?.error) metrics.broadcastsSent++; })
      .catch(error => console.error(`[${player.name}] broadcast error:`, error.message));
  }, intervalMs);

  bots[bots.length - 1].timer = timer;
}

async function shutdown(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  for (const bot of bots) clearInterval(bot.timer);
  await Promise.allSettled(bots.map(bot => bot.client.removeChannel(bot.channel)));
  await Promise.allSettled(bots.map(bot => bot.client.removeAllChannels()));
  report();
  console.log('Test clients disconnected. No repository production files or Cloudflare deployment were changed by running this script.');
  process.exit(exitCode);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

console.log(`Starting ${botCount} virtual participants on ${TOPIC}; interval=${intervalMs}ms; duration=${durationSeconds}s.`);
console.log('These participants are visible in the live room. Run only when you are ready to test.');
try {
  for (let i = 0; i < botCount; i++) {
    await createBot(i);
    metrics.connected++;
    console.log(`Connected ${metrics.connected}/${botCount}: ${bots.at(-1).player.name}`);
  }
  console.log('All virtual participants connected. Enter the live room with your real account and move around.');
  const reportTimer = setInterval(report, 10000);
  await new Promise(resolve => setTimeout(resolve, durationSeconds * 1000));
  clearInterval(reportTimer);
  await shutdown();
} catch (error) {
  metrics.failed++;
  console.error('Load test failed:', error.message);
  await shutdown(1);
}
