const assert = require('node:assert/strict');
require('./test-support/register-typescript.cjs');
const { estimateDrivingTime } = require('../src/infrastructure/location/geoapify-travel.ts');

(async () => {
  const oldFetch = global.fetch;
  const oldKey = process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY;
  process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY = 'test-key';
  try {
    global.fetch = async url => {
      const parsed = new URL(url);
      assert.equal(parsed.searchParams.get('waypoints'), '-21.45,47.09|-15.72,46.31');
      assert.equal(parsed.searchParams.get('mode'), 'drive');
      return { ok: true, json: async () => ({ features: [{ properties: { time: 40000, distance: 600000 } }] }) };
    };
    const origin = { latitude: -21.45, longitude: 47.09 };
    const destination = { latitude: -15.72, longitude: 46.31 };
    assert.deepEqual(await estimateDrivingTime(origin, destination), { seconds: 40000, meters: 600000 });
    global.fetch = async () => ({ ok: true, json: async () => ({ features: [] }) });
    await assert.rejects(estimateDrivingTime(origin, destination));
    global.fetch = async () => ({ ok: false });
    await assert.rejects(estimateDrivingTime(origin, destination));
    await assert.rejects(estimateDrivingTime({ latitude: 100, longitude: 0 }, destination));
  } finally {
    global.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY;
    else process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY = oldKey;
  }
  console.log('Travel estimate: route units, invalid coordinates and unavailable responses — OK');
})().catch(error => { console.error(error); process.exitCode = 1; });

// Realistic trip window: free-flow time stretched by Antananarivo traffic, shown in minutes or hours.
const { travelRange, formatTravelRange, formatDuration, assessTravel } = require('../src/domain/booking/travel-feasibility.ts');
const calm = new Date('2026-12-01T08:00:00Z'); // 11:00 in Madagascar
const rush = new Date('2026-12-01T14:00:00Z'); // 17:00 in Madagascar
assert.equal(formatTravelRange(travelRange(9 * 60, calm)), '10 à 15 min'); // Ankorondrano → Analakely
assert.equal(formatTravelRange(travelRange(9 * 60, rush)), '10 à 20 min');
assert.equal(formatTravelRange(travelRange(40000, calm)), '11 h 05 à 16 h 40'); // Fianarantsoa → Mahajanga
assert.equal(formatDuration(65 * 60), '1 h 05');
assert.equal(formatDuration(60 * 60), '1 h');
const tight = assessTravel(new Date(calm.getTime() + 20 * 60000), calm, 9 * 60);
assert.equal(tight.isTight, true); // 15 min trip + 10 min margin > 20 min
assert.equal(assessTravel(new Date(calm.getTime() + 30 * 60000), calm, 9 * 60).isTight, false);
assert.throws(() => travelRange(-1, calm));
console.log('Travel window: traffic factor, minutes and hours — OK');
