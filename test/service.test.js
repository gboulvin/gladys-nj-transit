import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import {
  SCENE_TRIGGER_KEYS,
  TRAIN_CANCELLED_TRIGGER,
  TRAIN_DELAYED_TRIGGER,
  createService,
} from '../src/service.js';
import { NOW, fakeFetch, item } from './helpers.js';

const config = normalizeConfig({ username: 'u', password: 'secret', stations: 'ny, np' });

function setup(itemsByStation, extra = {}) {
  const gladys = createFakeGladys();
  const clock = { now: NOW };
  const service = createService(gladys, {
    fetchImpl: fakeFetch(itemsByStation),
    now: () => clock.now,
  });
  service.setConfig({ ...config, ...extra });
  return { gladys, service, clock, itemsByStation };
}

test('one device per station, accepted by Gladys, with complete features', async () => {
  const { gladys, service } = setup({});
  const devices = service.buildDevices();
  assert.equal(devices.length, 2);
  await gladys.publishDiscoveredDevices(devices);
  for (const device of devices) {
    for (const f of device.features) {
      for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(f[key], undefined, `${f.external_id} lacks ${key}`);
      }
      assert.ok(f.min <= f.max);
    }
  }
});

test('polling publishes the next departure of the station', async () => {
  const { gladys, service } = setup({ NY: [item({ SEC_LATE: '120' })] });
  const [device] = service.buildDevices();
  assert.equal(await service.poll(device), true);
  const states = Object.fromEntries(
    gladys.fake.states.map((s) => [
      s.device_feature_external_id.split(':').pop(),
      s.state ?? s.text,
    ]),
  );
  assert.equal(states.next_departure_minutes, 12);
  assert.equal(states.next_delay_minutes, 2);
  assert.equal(states.next_destination, 'Trenton');
});

test('polls are skipped until the user interval has elapsed', async () => {
  const { service, clock } = setup({ NY: [item()] }, { poll_frequency: 300 });
  const [device] = service.buildDevices();
  assert.equal(await service.poll(device), true);
  clock.now += 60_000;
  assert.equal(await service.poll(device), false);
  clock.now += 250_000;
  assert.equal(await service.poll(device), true);
});

test('triggers: baseline silent, then one event per delay / cancellation', async () => {
  const { gladys, service, itemsByStation } = setup({ NY: [item()] });
  await service.refreshStation('NY');
  assert.equal(gladys.fake.sceneEvents.length, 0);

  itemsByStation.NY = [item({ SEC_LATE: '600', STATUS: 'LATE' })];
  await service.refreshStation('NY');
  await service.refreshStation('NY'); // same delay: no duplicate
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [TRAIN_DELAYED_TRIGGER],
  );
  assert.equal(gladys.fake.sceneEvents[0].data.delay_minutes, 10);
  assert.equal(gladys.fake.sceneEvents[0].data.station, service.ids('NY').device);

  itemsByStation.NY = [item({ STATUS: 'CANCELLED' })];
  await service.refreshStation('NY');
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [TRAIN_DELAYED_TRIGGER, TRAIN_CANCELLED_TRIGGER],
  );
  assert.deepEqual(SCENE_TRIGGER_KEYS, [TRAIN_DELAYED_TRIGGER, TRAIN_CANCELLED_TRIGGER]);
});

test('refreshAll survives one failing station but fails when all fail', async () => {
  const { service } = setup({ NY: [item()] });
  assert.equal(await service.refreshAll(), 2);
  service.setConfig({ ...config, password: 'wrong' });
  await assert.rejects(service.refreshAll(), /refused/);
});

test('without credentials a refresh is refused', async () => {
  const { service } = setup({}, { username: '' });
  await assert.rejects(service.refreshStation('NY'), /not configured/);
});
