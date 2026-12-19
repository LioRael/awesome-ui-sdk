'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { bindDrag, dragThreshold } from '@ui-sdk/core';
import { Slider, SliderControl, SliderThumb, SliderTrack } from '@ui-sdk/react/slider';

import { angleDelta, rotationForTrack, settleToTrack, trackAt, tracks, trackStep } from '../lib/showcase-motion';
export const initialLevels = [55, 74, 67, 43, 29, 49];

export function ShowcaseWheel({ onChange, onGrab }: {
  onChange(rotation: number, settling: boolean): void;
  onGrab(): number;
}) {
  const [track, setTrack] = useState(0);
  const angle = useRef(0);
  const selected = useRef(0);
  const stop = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => stop.current?.(), []);
  function rotate(rotation: number, settling = false) {
    const index = trackAt(rotation);
    angle.current = rotation;
    if (index !== selected.current) {
      selected.current = index;
      setTrack(index);
    }
    onChange(rotation, settling);
  }
  function drag(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    const el = event.currentTarget;
    const { x, y, width, height } = el.getBoundingClientRect();
    const centerX = x + width / 2;
    const centerY = y + height / 2;
    const bearing = (px: number, py: number) => Math.atan2(py - centerY, px - centerX);
    const insideDeadZone = (px: number, py: number) => Math.hypot(px - centerX, py - centerY) < width * .15;
    if (insideDeadZone(event.clientX, event.clientY)) return;
    el.focus({ preventScroll: true });
    stop.current?.();
    const initial = onGrab();
    rotate(initial);
    let previous: number | undefined = bearing(event.clientX, event.clientY);
    let current = initial;
    stop.current = bindDrag(el, event.nativeEvent, {
      threshold: dragThreshold,
      cancelOnEscape: true,
      onMove({ x: px, y: py }) {
        if (insideDeadZone(px, py)) {
          previous = undefined;
          return;
        }
        const next = bearing(px, py);
        if (previous !== undefined) current += angleDelta(next, previous);
        previous = next;
        rotate(current);
      },
      onEnd(_event, canceled) {
        stop.current = undefined;
        rotate(canceled ? initial : settleToTrack(current), true);
      },
    });
  }
  return <>
    <div className="showcase-wheel-control" role="slider" tabIndex={0} aria-label="Clickwheel track"
      aria-valuemin={1} aria-valuemax={tracks.length} aria-valuenow={track + 1} aria-valuetext={tracks[track]}
      onPointerDown={drag} onKeyDown={(event) => {
        const current = settleToTrack(angle.current);
        let target: number;
        switch (event.key) {
          case 'ArrowRight': case 'ArrowUp': target = current + trackStep; break;
          case 'ArrowLeft': case 'ArrowDown': target = current - trackStep; break;
          case 'Home': target = rotationForTrack(0, current); break;
          case 'End': target = rotationForTrack(tracks.length - 1, current); break;
          default: return;
        }
        event.preventDefault();
        rotate(target, true);
      }}>
      <span className="showcase-wheel-number" aria-hidden="true">{String(track + 1).padStart(2, '0')}</span>
    </div>
    <span className="showcase-track-name" aria-hidden="true" key={track}>{tracks[track]}</span>
  </>;
}

export function ShowcaseFaders({ onChange }: { onChange(channel: number, value: number): void }) {
  return <div className="showcase-faders" role="group" aria-label="Audio mixer faders">
    {initialLevels.map((level, channel) => (
      <Slider key={channel} defaultValue={level} min={0} max={100} step={1} orientation="vertical"
        thumbAlignment="center" className="showcase-fader"
        onValueChange={(value) => onChange(channel, value)}>
        <SliderControl className="showcase-fader-control">
          <SliderTrack className="showcase-fader-track">
            <SliderThumb className="showcase-fader-thumb" aria-label={`Channel ${channel + 1} level`} />
          </SliderTrack>
        </SliderControl>
        <span className="showcase-channel-label" aria-hidden="true">{String(channel + 1).padStart(2, '0')}</span>
      </Slider>
    ))}
  </div>;
}
