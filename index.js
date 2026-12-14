// -----------------------------------------------------------------------------
// Entry point: SDK wiring only. Handlers are registered BEFORE connect(); the
// logic lives in src/service.js (stations), src/scenes.js and src/widgets.js.
// The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR by itself.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig, parseStations } from './src/config.js';
import { TEXTS } from './src/i18n.js';
import { createClient } from './src/njtransit.js';
import { createService } from './src/service.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const service = createService(gladys);
service.setConfig(normalizeConfig());

async function publishDevices() {
  await gladys.publishDiscoveredDevices(service.buildDevices());
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing one device per configured station');
  await publishDevices();
});

// Gladys polls every minute; the service applies the user's interval.
gladys.onPoll(async (device) => {
  if (!(await service.poll(device))) {
    logger.debug(`onPoll skipped for ${device.external_id}`);
  }
});

// Every feature is read-only: there is nothing to command.
gladys.onSetValue(async (device, feature) => {
  throw new Error(`${feature.external_id} is read-only`);
});

// --- Configuration screen button ---------------------------------------------
gladys.onAction('test_connection', async () => {
  const config = normalizeConfig(await gladys.getConfig());
  const [code] = parseStations(config.stations);
  if (!config.username || !config.password) return TEXTS.noCredentials;
  if (!code) return TEXTS.noStations;
  try {
    const departures = await createClient(config).getDepartures(code);
    return TEXTS.connectionOk(departures.length);
  } catch (err) {
    logger.error(`test_connection failed: ${err.message}`);
    return TEXTS.apiUnreachable;
  }
});

for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, (fields) => handler(service, { fields }));
}

for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, () => widget.get(service));
  gladys.onWidgetAction(key, (actionKey, params, { settings }) =>
    widget.action(service, { actionKey, params, settings }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  service.setConfig(normalizeConfig(newConfig));
  await publishDevices();
  refreshWidgets(gladys);
});

gladys.on('connected', async () => {
  try {
    service.setConfig(normalizeConfig(await gladys.getConfig()));
    await publishDevices();
    refreshWidgets(gladys);
    // Credentials are optional until the user fills them in.
    await gladys.setConnectionStatus(service.hasClient() && service.codes().length > 0);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys.setConnectionStatus(false, TEXTS.initFailed).catch(() => {});
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the NJ Transit integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
