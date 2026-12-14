// Scene actions, keyed like the manifest `scene_actions`. Scene triggers are
// fired by the service (see src/service.js).

import { createLogger } from '@gladysassistant/integration-sdk';
import { TEXTS } from './i18n.js';
import { minutesUntil } from './njtransit.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Re-read every station now.
  async refresh_departures(service) {
    logger.info('Scene action refresh_departures');
    const refreshed = await service.refreshAll();
    return { stations: refreshed };
  },

  // Read one station and hand the next train to the following scene actions.
  async get_next_departure(service, { fields }) {
    logger.info(`Scene action get_next_departure <- ${fields.station}`);
    const code = service.codeOfDeviceId(fields.station);
    if (!code) throw new Error(TEXTS.unknownStation.en);
    await service.refreshStation(code);
    const next = service.nextOf(code);
    if (!next) {
      return { found: false, minutes: 0, delay_minutes: 0, destination: '', track: '' };
    }
    return {
      found: true,
      minutes: minutesUntil(next.departure, service.now()),
      delay_minutes: next.delayMinutes,
      destination: next.destination,
      track: next.track,
    };
  },
};
