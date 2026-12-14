// Dashboard widget: the next train of every configured station.

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { TEXTS } from './i18n.js';
import { minutesUntil } from './njtransit.js';

const logger = createLogger({ name: 'widgets' });

export const NEXT_DEPARTURES_WIDGET = 'next_departures';
const ACTIONS = { REFRESH: 'refresh' };

export const WIDGETS = {
  [NEXT_DEPARTURES_WIDGET]: {
    async get(service) {
      logger.debug(`onWidgetGet <- ${NEXT_DEPARTURES_WIDGET}`);
      const codes = service.codes().slice(0, 6);
      if (codes.length === 0) {
        return {
          ttl_seconds: 300,
          components: [{ type: 'text', text: TEXTS.widgetNoStation }],
        };
      }
      const components = codes.map((code) => {
        const next = service.nextOf(code);
        let color = WIDGET_COLORS.NEUTRAL;
        let value = TEXTS.noDeparture;
        if (next) {
          const minutes = minutesUntil(next.departure, service.now());
          const delayed = next.delayMinutes > 0;
          color = delayed ? WIDGET_COLORS.WARNING : WIDGET_COLORS.SUCCESS;
          value = `${minutes} min → ${next.destination}${next.track ? ` (${next.track})` : ''}`;
        }
        return { label: `${code}`, icon: 'train', value, color };
      });
      return {
        ttl_seconds: 60,
        components: [
          { type: 'status', items: components },
          {
            type: 'button',
            label: TEXTS.refresh,
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(service, { actionKey }) {
      logger.info(`onWidgetAction <- ${NEXT_DEPARTURES_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        return TEXTS.refreshed(await service.refreshAll());
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now (rate-limited core-side). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
