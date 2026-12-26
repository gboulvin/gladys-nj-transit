// -----------------------------------------------------------------------------
// NJ Transit rail data client (cloud). Credentials are the developer account of
// https://developer.njtransit.com. Flow: exchange username/password for a
// token, then ask the schedule of a station by its code. The token is cached
// and renewed once when the API refuses it. Never log the token or password.
// `fetchImpl` is injectable so the tests never touch the network.
// -----------------------------------------------------------------------------

export const BASE_URL = 'https://raildata.njtransit.com/api/TrainData';
const TIME_ZONE = 'America/New_York';
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// Built once: each Intl.DateTimeFormat holds native memory the GC does not
// see, and this runs for every departure of every poll.
const NEW_YORK_PARTS = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
});

/** Epoch ms of a wall-clock time expressed in the New York time zone. */
export function newYorkWallClockToEpoch(y, mo, d, h, mi, s) {
  const guess = Date.UTC(y, mo, d, h, mi, s);
  const parts = NEW_YORK_PARTS.formatToParts(new Date(guess));
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  const asUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  );
  return guess - (asUtc - guess);
}

/** Parse "14-Dec-2026 05:30:00 PM" (NJ Transit format) to epoch ms, or null. */
export function parseNjtDate(text) {
  const m = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})\s*([AP]M)?$/i.exec(
    String(text ?? '').trim(),
  );
  if (!m) return null;
  const month = MONTHS.indexOf(m[2].toLowerCase());
  if (month < 0) return null;
  let hour = Number(m[4]);
  if (m[7]) {
    hour = (hour % 12) + (m[7].toUpperCase() === 'PM' ? 12 : 0);
  }
  return newYorkWallClockToEpoch(
    Number(m[3]),
    month,
    Number(m[1]),
    hour,
    Number(m[5]),
    Number(m[6]),
  );
}

/** Normalize one station answer into a sorted list of departures. */
export function parseDepartures(payload) {
  const items = Array.isArray(payload?.ITEMS) ? payload.ITEMS : [];
  return items
    .map((item) => {
      const scheduled = parseNjtDate(item.SCHED_DEP_DATE);
      const status = String(item.STATUS ?? '').trim();
      const cancelled = /cancel/i.test(status);
      const delaySeconds = Math.max(0, Number(item.SEC_LATE) || 0);
      return {
        trainId: String(item.TRAIN_ID ?? ''),
        line: String(item.LINE ?? ''),
        destination: String(item.DESTINATION ?? '').trim(),
        track: String(item.TRACK ?? '').trim(),
        status,
        cancelled,
        delayMinutes: Math.round(delaySeconds / 60),
        scheduled,
        departure: scheduled === null ? null : scheduled + delaySeconds * 1000,
      };
    })
    .filter((dep) => dep.trainId && dep.departure !== null)
    .sort((a, b) => a.departure - b.departure);
}

/** Next train still to leave (cancelled ones are skipped), or undefined. */
export function nextDeparture(departures, now = Date.now()) {
  return departures.find((dep) => !dep.cancelled && dep.departure >= now - 60_000);
}

export function minutesUntil(departure, now = Date.now()) {
  return Math.max(0, Math.round((departure - now) / 60_000));
}

export function createClient({ username, password, fetchImpl = fetch, baseUrl = BASE_URL }) {
  let token = null;

  async function post(path, fields) {
    const response = await fetchImpl(`${baseUrl}/${path}`, {
      method: 'POST',
      headers: { accept: 'application/json' },
      body: new URLSearchParams(fields),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      const error = new Error(`NJ Transit API answered HTTP ${response.status}`);
      error.status = response.status;
      throw error;
    }
    return response.json();
  }

  async function getToken() {
    const answer = await post('getToken', { username, password });
    if (!answer?.UserToken) {
      throw new Error('NJ Transit API refused the credentials');
    }
    token = answer.UserToken;
    return token;
  }

  async function schedule(station, retry = true) {
    token ??= await getToken();
    try {
      const answer = await post('getStationSchedule', { token, station, NJTOnly: 'false' });
      if (answer?.errorMessage) {
        const error = new Error(`NJ Transit API: ${answer.errorMessage}`);
        error.status = 401;
        throw error;
      }
      return answer;
    } catch (err) {
      // Expired token: renew it once.
      if (retry && (err.status === 401 || err.status === 403)) {
        token = null;
        return schedule(station, false);
      }
      throw err;
    }
  }

  return {
    async getDepartures(station) {
      return parseDepartures(await schedule(station));
    },
  };
}
