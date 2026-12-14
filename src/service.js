// -----------------------------------------------------------------------------
// Core of the integration: one Gladys device per configured NJ Transit station.
// Reads the departures, publishes the states, fires the scene triggers.
//
// External ids: `gladys.externalIds('station', CODE)` — the station code is
// the platform id and never changes, a label would orphan the device.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { parseStations } from './config.js';
import { createClient, minutesUntil, nextDeparture } from './njtransit.js';

const logger = createLogger({ name: 'nj-transit' });

export const DEVICE_TYPE = 'station';
export const TRAIN_DELAYED_TRIGGER = 'train_delayed';
export const TRAIN_CANCELLED_TRIGGER = 'train_cancelled';
export const SCENE_TRIGGER_KEYS = [TRAIN_DELAYED_TRIGGER, TRAIN_CANCELLED_TRIGGER];

const FEATURE = {
  MINUTES: 'next_departure_minutes',
  DELAY: 'next_delay_minutes',
  DESTINATION: 'next_destination',
  TRACK: 'next_track',
};

// Re-alert a delayed train only when its delay grew by this many minutes, and
// never send more than this many events for one refresh: the core admits 300
// events a minute per integration.
const DELAY_REALERT_STEP = 5;
const MAX_EVENTS_PER_REFRESH = 5;
// Gladys' poll ticks drift: a read due within half a minute runs now.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

export function createService(gladys, { fetchImpl, now = () => Date.now() } = {}) {
  let config = null;
  let client = null;
  // code -> { departures, alerts: Map<trainId, string> }
  const stations = new Map();
  const lastReads = new Map();

  const codes = () => parseStations(config?.stations);
  const ids = (code) => gladys.externalIds(DEVICE_TYPE, code);

  function setConfig(newConfig) {
    config = newConfig;
    client =
      config.username && config.password
        ? createClient({ username: config.username, password: config.password, fetchImpl })
        : null;
    for (const code of [...stations.keys()]) {
      if (!codes().includes(code)) stations.delete(code);
    }
  }

  function buildDevice(code) {
    const id = ids(code);
    const sensor = (key, name, category, type, extra) => ({
      name,
      external_id: id.feature(key),
      category,
      type,
      read_only: true,
      has_feedback: false,
      keep_history: true,
      ...extra,
    });
    return {
      name: `NJ Transit ${code}`,
      external_id: id.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        sensor(
          FEATURE.MINUTES,
          'Next departure (min)',
          DEVICE_FEATURE_CATEGORIES.DURATION,
          DEVICE_FEATURE_TYPES.DURATION.INTEGER,
          { unit: DEVICE_FEATURE_UNITS.MINUTES, min: 0, max: 1440 },
        ),
        sensor(
          FEATURE.DELAY,
          'Next departure delay (min)',
          DEVICE_FEATURE_CATEGORIES.DURATION,
          DEVICE_FEATURE_TYPES.DURATION.INTEGER,
          { unit: DEVICE_FEATURE_UNITS.MINUTES, min: 0, max: 1440 },
        ),
        sensor(
          FEATURE.DESTINATION,
          'Next destination',
          DEVICE_FEATURE_CATEGORIES.TEXT,
          DEVICE_FEATURE_TYPES.TEXT.TEXT,
          { min: 0, max: 0, keep_history: false },
        ),
        sensor(
          FEATURE.TRACK,
          'Next track',
          DEVICE_FEATURE_CATEGORIES.TEXT,
          DEVICE_FEATURE_TYPES.TEXT.TEXT,
          { min: 0, max: 0, keep_history: false },
        ),
      ],
    };
  }

  const buildDevices = () => codes().map(buildDevice);

  const codeOfDevice = (device) => codes().find((code) => ids(code).device === device.external_id);

  async function fireEvents(code, previous, departures) {
    // First read after a (re)start is only a baseline, so a restart does not
    // replay every delay already announced.
    const alerts = new Map();
    let sent = 0;
    for (const dep of departures) {
      let signature = '';
      if (dep.cancelled) signature = 'cancelled';
      else if (dep.delayMinutes > 0) signature = `delay:${dep.delayMinutes}`;
      if (!signature) continue;
      const before = previous?.alerts.get(dep.trainId);
      alerts.set(dep.trainId, before ?? signature);
      if (!previous || before === signature || sent >= MAX_EVENTS_PER_REFRESH) continue;
      const data = {
        station: ids(code).device,
        station_code: code,
        train: dep.trainId,
        line: dep.line,
        destination: dep.destination,
        delay_minutes: dep.delayMinutes,
      };
      if (dep.cancelled) {
        sent += 1;
        await gladys.publishSceneEvent(TRAIN_CANCELLED_TRIGGER, data);
        alerts.set(dep.trainId, signature);
      } else if (!before?.startsWith('delay:')) {
        sent += 1;
        await gladys.publishSceneEvent(TRAIN_DELAYED_TRIGGER, data);
        alerts.set(dep.trainId, signature);
      } else if (dep.delayMinutes - Number(before.slice(6)) >= DELAY_REALERT_STEP) {
        sent += 1;
        await gladys.publishSceneEvent(TRAIN_DELAYED_TRIGGER, data);
        alerts.set(dep.trainId, signature);
      } else {
        alerts.set(dep.trainId, before);
      }
    }
    return alerts;
  }

  async function refreshStation(code) {
    if (!client) throw new Error('NJ Transit credentials are not configured');
    const departures = await client.getDepartures(code);
    const previous = stations.get(code);
    const alerts = await fireEvents(code, previous, departures);
    stations.set(code, { departures, alerts });

    const id = ids(code);
    const next = nextDeparture(departures, now());
    const states = [
      {
        device_feature_external_id: id.feature(FEATURE.DESTINATION),
        text: next?.destination || '-',
      },
      {
        device_feature_external_id: id.feature(FEATURE.TRACK),
        text: next?.track || '-',
      },
    ];
    if (next) {
      states.push(
        {
          device_feature_external_id: id.feature(FEATURE.MINUTES),
          state: minutesUntil(next.departure, now()),
        },
        { device_feature_external_id: id.feature(FEATURE.DELAY), state: next.delayMinutes },
      );
    }
    await gladys.publishStates(states);
    lastReads.set(code, now());
    return departures;
  }

  /** Refresh every configured station; one failing station does not stop the others. */
  async function refreshAll() {
    let refreshed = 0;
    let lastError;
    for (const code of codes()) {
      try {
        await refreshStation(code);
        refreshed += 1;
      } catch (err) {
        lastError = err;
        logger.error(`Refresh of station ${code} failed: ${err.message}`);
      }
    }
    if (refreshed === 0 && lastError) throw lastError;
    return refreshed;
  }

  /** onPoll dispatcher: at the user's interval, skipping the polls in between. */
  async function poll(device) {
    const code = codeOfDevice(device);
    if (!code) return false;
    const last = lastReads.get(code);
    if (last !== undefined && now() - last < config.poll_frequency * 1000 - POLL_TOLERANCE_MS) {
      return false;
    }
    await refreshStation(code);
    return true;
  }

  return {
    setConfig,
    codes,
    ids,
    buildDevices,
    refreshStation,
    refreshAll,
    poll,
    hasClient: () => client !== null,
    departuresOf: (code) => stations.get(code)?.departures ?? [],
    codeOfDeviceId: (externalId) => codeOfDevice({ external_id: externalId }),
    nextOf: (code) => nextDeparture(stations.get(code)?.departures ?? [], now()),
    now,
  };
}
