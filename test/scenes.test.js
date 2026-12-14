import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { createService } from '../src/service.js';
import { NOW, fakeFetch, item } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const declared = (key) =>
  manifest.scene_actions.find((a) => a.key === key).outputs.map((o) => o.key);

function setup(items) {
  const gladys = createFakeGladys();
  const service = createService(gladys, { fetchImpl: fakeFetch({ NY: items }), now: () => NOW });
  service.setConfig(normalizeConfig({ username: 'u', password: 'secret', stations: 'NY' }));
  return { gladys, service };
}

test('get_next_departure returns the declared outputs', async () => {
  const { service } = setup([item({ SEC_LATE: '60' })]);
  const outputs = await SCENE_ACTIONS.get_next_departure(service, {
    fields: { station: service.ids('NY').device },
  });
  assert.deepEqual(outputs, {
    found: true,
    minutes: 11,
    delay_minutes: 1,
    destination: 'Trenton',
    track: '7',
  });
  assert.deepEqual(Object.keys(outputs).sort(), declared('get_next_departure').sort());
});

test('get_next_departure answers found=false without a train, and rejects unknown stations', async () => {
  const { service } = setup([]);
  const outputs = await SCENE_ACTIONS.get_next_departure(service, {
    fields: { station: service.ids('NY').device },
  });
  assert.equal(outputs.found, false);
  assert.deepEqual(Object.keys(outputs).sort(), declared('get_next_departure').sort());
  await assert.rejects(
    SCENE_ACTIONS.get_next_departure(service, { fields: { station: 'nope' } }),
    /Unknown station/,
  );
});

test('refresh_departures reports the number of stations read', async () => {
  const { service } = setup([item()]);
  const outputs = await SCENE_ACTIONS.refresh_departures(service);
  assert.deepEqual(outputs, { stations: 1 });
  assert.deepEqual(Object.keys(outputs), declared('refresh_departures'));
});
