import { expect, it } from 'vitest';
import { angleDelta, rotationForTrack, settleToTrack, trackAt, trackStep, turn, watchHands } from '../src/lib/showcase-motion';

it('unwraps the dial at the angle seam and loops through the last track', () => {
  expect(angleDelta(-Math.PI + .02, Math.PI - .02)).toBeCloseTo(.04);
  expect(angleDelta(Math.PI - .02, -Math.PI + .02)).toBeCloseTo(-.04);
  expect(trackAt(-trackStep)).toBe(4);
  expect(trackAt(turn)).toBe(0);
  expect(trackAt(turn + trackStep)).toBe(1);
  expect(settleToTrack(1.2 * trackStep)).toBeCloseTo(trackStep);
  expect(rotationForTrack(0, 4 * trackStep)).toBeCloseTo(turn);
});

it('aligns all three hands to the same 10:08:32 dial with correct ratios', () => {
  const [hour, minute, second] = watchHands(0).map((angle) => angle / turn);
  expect(hour).toBeCloseTo((10 + 8/60 + 32/3600) / 12);
  expect(minute).toBeCloseTo((8 + 32/60) / 60);
  expect(second).toBeCloseTo(32/60);
  const step = watchHands(1).map((angle, i) => (angle - watchHands(0)[i]) / turn);
  expect(step[0]).toBeCloseTo(1/43200, 9);
  expect(step[1]).toBeCloseTo(1/3600, 9);
  expect(step[2]).toBeCloseTo(1/60, 9);
});
