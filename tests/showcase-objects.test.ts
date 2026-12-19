import { expect, it } from 'vitest';
import { clampLens, diceNormals, diceTumble, directionDot, faceBasis, maxLensOffset } from '../src/lib/showcase-objects';

it('puts each numbered face under the central camera ray and produces unit bases', () => {
  expect(new Set(diceNormals.map(String)).size).toBe(20);
  for(let face=1;face<=20;face++){
    const [x,y,z]=faceBasis(face);
    const facing=diceNormals.map((n)=>directionDot(n,z));
    expect(facing.indexOf(Math.max(...facing))+1).toBe(face);
    expect(directionDot(x,x)).toBeCloseTo(1,9);
    expect(directionDot(y,z)).toBeCloseTo(0,9);
  }
});

it('tumbles back to the chosen die face without drifting and clamps the lens travel', () => {
  const from=faceBasis(20),to=faceBasis(3);
  expect(directionDot(diceTumble(from,to,0)[2],from[2])).toBeCloseTo(1,9);
  expect(directionDot(diceTumble(from,to,1)[2],to[2])).toBeCloseTo(1,9);
  expect(directionDot(diceTumble(from,to,.37)[2],diceTumble(from,to,.37)[2])).toBeCloseTo(1,9);
  expect(clampLens(9)).toBe(maxLensOffset);
  expect(clampLens(-9)).toBe(-maxLensOffset);
});
