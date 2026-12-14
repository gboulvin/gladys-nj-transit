// Shared fixtures: a fake NJ Transit API (no network) and its answers.
export const NOW = Date.UTC(2026, 11, 14, 22, 0, 0); // 5:00 PM in New York (EST)

export function item(overrides = {}) {
  return {
    TRAIN_ID: '3845',
    LINE: 'Northeast Corridor',
    DESTINATION: 'Trenton',
    TRACK: '7',
    STATUS: 'ON TIME',
    SEC_LATE: '0',
    SCHED_DEP_DATE: '14-Dec-2026 05:10:00 PM',
    ...overrides,
  };
}

/** fetch stub: answers the token, then the given items per station. */
export function fakeFetch(itemsByStation, calls = []) {
  return async (url, options) => {
    const path = new URL(url).pathname.split('/').pop();
    const body = Object.fromEntries(options.body);
    calls.push({ path, body });
    if (path === 'getToken') {
      return Response.json(body.password === 'secret' ? { UserToken: 'tok' } : {}, { status: 200 });
    }
    return Response.json({
      STATION: { STATIONCD: body.station },
      ITEMS: itemsByStation[body.station] ?? [],
    });
  };
}
