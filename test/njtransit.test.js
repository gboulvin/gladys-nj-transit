import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createClient,
  minutesUntil,
  nextDeparture,
  parseDepartures,
  parseNjtDate,
} from '../src/njtransit.js';
import { NOW, fakeFetch, item } from './helpers.js';

test('parseNjtDate reads New York wall-clock time (winter and summer)', () => {
  assert.equal(parseNjtDate('14-Dec-2026 05:00:00 PM'), NOW);
  // EDT: UTC-4
  assert.equal(parseNjtDate('14-Jul-2026 05:00:00 PM'), Date.UTC(2026, 6, 14, 21, 0, 0));
  assert.equal(parseNjtDate('14-Dec-2026 12:05:00 AM'), Date.UTC(2026, 11, 14, 5, 5, 0));
  assert.equal(parseNjtDate('garbage'), null);
});

test('parseDepartures sorts, applies the delay and flags cancellations', () => {
  const deps = parseDepartures({
    ITEMS: [
      item({ TRAIN_ID: 'B', SCHED_DEP_DATE: '14-Dec-2026 05:30:00 PM', STATUS: 'CANCELLED' }),
      item({ TRAIN_ID: 'A', SEC_LATE: '420' }),
      item({ TRAIN_ID: '', SCHED_DEP_DATE: '14-Dec-2026 05:20:00 PM' }),
    ],
  });
  assert.deepEqual(
    deps.map((d) => d.trainId),
    ['A', 'B'],
  );
  assert.equal(deps[0].delayMinutes, 7);
  assert.equal(deps[0].departure, NOW + 10 * 60_000 + 420_000);
  assert.equal(deps[1].cancelled, true);
  assert.deepEqual(parseDepartures(null), []);
});

test('nextDeparture skips cancelled and gone trains; minutesUntil rounds', () => {
  const deps = parseDepartures({
    ITEMS: [
      item({ TRAIN_ID: 'gone', SCHED_DEP_DATE: '14-Dec-2026 04:50:00 PM' }),
      item({ TRAIN_ID: 'x', STATUS: 'Cancelled' }),
      item({ TRAIN_ID: 'ok', SCHED_DEP_DATE: '14-Dec-2026 05:20:00 PM' }),
    ],
  });
  const next = nextDeparture(deps, NOW);
  assert.equal(next.trainId, 'ok');
  assert.equal(minutesUntil(next.departure, NOW), 20);
});

test('the client gets a token once, then the schedule', async () => {
  const calls = [];
  const client = createClient({
    username: 'u',
    password: 'secret',
    fetchImpl: fakeFetch({ NY: [item()] }, calls),
  });
  assert.equal((await client.getDepartures('NY')).length, 1);
  await client.getDepartures('NY');
  assert.deepEqual(
    calls.map((c) => c.path),
    ['getToken', 'getStationSchedule', 'getStationSchedule'],
  );
});

test('the client reports refused credentials', async () => {
  const client = createClient({ username: 'u', password: 'bad', fetchImpl: fakeFetch({}) });
  await assert.rejects(client.getDepartures('NY'), /refused the credentials/);
});

test('the client renews an expired token once', async () => {
  let schedules = 0;
  const fetchImpl = async (url) => {
    const path = new URL(url).pathname.split('/').pop();
    if (path === 'getToken') return Response.json({ UserToken: 't' });
    schedules += 1;
    return schedules === 1 ? new Response('', { status: 401 }) : Response.json({ ITEMS: [] });
  };
  const client = createClient({ username: 'u', password: 'p', fetchImpl });
  assert.deepEqual(await client.getDepartures('NY'), []);
  assert.equal(schedules, 2);
});
