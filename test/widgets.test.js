import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { createService } from '../src/service.js';
import { NEXT_DEPARTURES_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { NOW, fakeFetch, item } from './helpers.js';

const widget = WIDGETS[NEXT_DEPARTURES_WIDGET];

function setup(stations = 'NY') {
  const gladys = createFakeGladys();
  const service = createService(gladys, {
    fetchImpl: fakeFetch({ NY: [item({ SEC_LATE: '300' })] }),
    now: () => NOW,
  });
  service.setConfig(normalizeConfig({ username: 'u', password: 'secret', stations }));
  return { gladys, service };
}

test('the widget content is valid, with and without data', async () => {
  const { service } = setup();
  assert.deepEqual(validateWidgetContent(await widget.get(service)), []);
  await service.refreshAll();
  const content = await widget.get(service);
  assert.deepEqual(validateWidgetContent(content), []);
  assert.match(content.components[0].items[0].value, /15 min → Trenton \(7\)/);
});

test('the widget invites to configure a station when there is none', async () => {
  const { service } = setup('');
  const content = await widget.get(service);
  assert.deepEqual(validateWidgetContent(content), []);
});

test('the refresh button refreshes the stations and toasts', async () => {
  const { service } = setup();
  const message = await widget.action(service, { actionKey: 'refresh' });
  assert.ok(message.en.length <= 200);
  assert.equal(service.nextOf('NY').trainId, '3845');
  await assert.rejects(widget.action(service, { actionKey: 'nope' }), /Unknown widget action/);
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
