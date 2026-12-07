import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateHoldingCandidates,
  validateImportedCsv,
  computeSyntheticDemoVehicles,
} from './regulationMath';
import { formatSecondsSinceMidnight, formatSimTime, hasNonMonotonicTimes } from './time';
import { PilotTrip, Stop } from '../types/transit';

test('holding calculator returns 0 when frontGap >= targetGap', () => {
  const res = evaluateHoldingCandidates({
    frontGapS: 620,
    rearGapS: 800,
    targetGapS: 600,
    hourlyDemand: 180,
    onboardLoad: 40,
  });
  assert.equal(res.recommendedHoldS, 0);
  assert.equal(res.actionRequired, false);
});

test('holding calculator returns 0 when rearGap <= frontGap', () => {
  const res = evaluateHoldingCandidates({
    frontGapS: 480,
    rearGapS: 450,
    targetGapS: 600,
    hourlyDemand: 180,
    onboardLoad: 30,
  });
  assert.equal(res.recommendedHoldS, 0);
  assert.equal(res.actionRequired, false);
});

test('holding calculator finds optimal positive hold in 5s steps respecting minRearGap=60s and maxHold=90s', () => {
  const res = evaluateHoldingCandidates({
    frontGapS: 240,
    rearGapS: 840,
    targetGapS: 540,
    hourlyDemand: 480,
    onboardLoad: 12,
    maxHoldS: 90,
    minRearGapS: 60,
  });
  assert.equal(res.actionRequired, true);
  assert.equal(res.recommendedHoldS % 5, 0);
  assert.ok(res.recommendedHoldS > 0 && res.recommendedHoldS <= 90);
  assert.ok(res.costAtRecommended < res.costAtZero);
});

test('holding calculator enforces minimum remaining rear gap of 60s', () => {
  const res = evaluateHoldingCandidates({
    frontGapS: 40,
    rearGapS: 80,
    targetGapS: 300,
    hourlyDemand: 600,
    onboardLoad: 5,
    maxHoldS: 90,
    minRearGapS: 60,
  });
  const feasibleHolds = res.candidates.filter((c) => c.feasible).map((c) => c.holdS);
  assert.ok(Math.max(...feasibleHolds) <= 20);
});

test('time utilities format GTFS >= 24:00 and simulation offsets correctly', () => {
  assert.equal(formatSecondsSinceMidnight(25200), '07:00');
  assert.equal(formatSecondsSinceMidnight(86400 + 3665, true), '25:01:05');
  assert.equal(formatSimTime(1800, true), '07:30:00');
  assert.equal(hasNonMonotonicTimes([25200, 21300]), true);
  assert.equal(hasNonMonotonicTimes([25200, 25500, 25800]), false);
});

test('CSV validator rejects raw SUMO x/y without lat/lon and accepts valid Casablanca telemetry', () => {
  const badSumo = 'timestamp_s,vehicle_id,trip_id,line_id,x,y\n1800,BUS-01,T1,L033,12450.2,8920.1';
  const badRes = validateImportedCsv(badSumo);
  assert.equal(badRes.ok, false);
  assert.ok(badRes.errors[0].includes('SUMO'));

  const goodCsv = 'timestamp_s,vehicle_id,trip_id,line_id,lat,lon,speed_kmh\n1800,BUS-01,T1,L033,33.59,-7.61,22';
  const goodRes = validateImportedCsv(goodCsv);
  assert.equal(goodRes.ok, true);
  assert.equal(goodRes.rowCount, 1);
});

test('synthetic demo interpolator produces deterministic bounded positions along active pilot trips', () => {
  const stops = new Map<string, Stop>([
    ['S1', { id: 'S1', name: 'A', lat: 33.58, lon: -7.60, code: '1' }],
    ['S2', { id: 'S2', name: 'B', lat: 33.60, lon: -7.58, code: '2' }],
  ]);
  const trips: PilotTrip[] = [
    {
      gtfs_trip_id: 'T1',
      pattern_id: 'L033_dir0_p0',
      headsign: 'B',
      stops: [
        { stop_id: 'S1', arrival_s: 0, departure_s: 0 },
        { stop_id: 'S2', arrival_s: 600, departure_s: 600 },
      ],
    },
  ];
  const patternMap = new Map([['L033_dir0_p0', { line: 'L033', direction: 0 as const, shapeId: 'SH1' }]]);
  const vehicles = computeSyntheticDemoVehicles(300, trips, stops, patternMap, new Map());
  assert.equal(vehicles.length, 1);
  assert.equal(vehicles[0].source, 'demo_synthetique');
  assert.ok(vehicles[0].lat > 33.58 && vehicles[0].lat < 33.60);
  assert.ok(Array.isArray(vehicles[0].upcomingStops) && vehicles[0].upcomingStops.length >= 1);
  assert.equal(vehicles[0].upcomingStops[0].stopId, 'S2');
});
