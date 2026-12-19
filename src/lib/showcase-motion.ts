export const tracks = ['Night Drive', 'Soft Focus', 'After Hours', 'Blue Hour', 'Side B'] as const;
export const turn = Math.PI * 2;
export const trackStep = turn / tracks.length;

/** Shortest signed angle: crossing 12 o'clock does not introduce a full turn. */
export function angleDelta(next: number, previous: number) {
  const diff = next - previous;
  return Math.atan2(Math.sin(diff), Math.cos(diff));
}

export function trackAt(rotation: number) {
  const index = Math.round(rotation / trackStep);
  return ((index % tracks.length) + tracks.length) % tracks.length;
}

export function settleToTrack(rotation: number) {
  return Math.round(rotation / trackStep) * trackStep;
}

export function rotationForTrack(target: number, rotation: number) {
  return rotation + angleDelta(target * trackStep, rotation);
}

/** 10:08:32 showcase pose, then advance all hands from the same elapsed seconds. */
export function watchHands(elapsed: number) {
  const time = 10 * 3600 + 8 * 60 + 32 + elapsed;
  return [
    (time % 43200) / 43200 * turn,
    (time % 3600) / 3600 * turn,
    (time % 60) / 60 * turn,
  ] as const;
}
