'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { bindDrag, dragThreshold } from '@ui-sdk/core';
import { Slider, SliderControl, SliderThumb, SliderTrack } from '@ui-sdk/react/slider';

const tracks = ['Night Drive', 'Soft Focus', 'After Hours', 'Blue Hour', 'Side B'];
const stepAngle = Math.PI / 3;
export const initialLevels = [55, 74, 67, 43, 29, 49];

export function ShowcaseWheel({ onChange }: { onChange(index: number, rotation: number): void }) {
  const [track, setTrack] = useState(0);
  const angle = useRef(0);
  const stop = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => stop.current?.(), []);
  function select(index: number, rotation = index * stepAngle) {
    setTrack(index);
    angle.current = rotation;
    onChange(index, rotation);
  }
  function drag(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    const el = event.currentTarget;
    el.focus({ preventScroll: true });
    stop.current?.();
    const { x, y, width, height } = el.getBoundingClientRect();
    const bearing = (px: number, py: number) => Math.atan2(py - y - height / 2, px - x - width / 2);
    const initial = angle.current;
    let previous = bearing(event.clientX, event.clientY);
    let current = initial;
    stop.current = bindDrag(el, event.nativeEvent, {
      threshold: dragThreshold,
      cancelOnEscape: true,
      onMove({ x: px, y: py }) {
        const next = bearing(px, py);
        const change = next - previous;
        previous = next;
        current = Math.max(0, Math.min((tracks.length - 1) * stepAngle,
          current + Math.atan2(Math.sin(change), Math.cos(change))));
        select(Math.round(current / stepAngle), current);
      },
      onEnd(_event, canceled) {
        stop.current = undefined;
        if (canceled) select(track, initial);
      },
    });
  }
  return <>
    <div className="showcase-wheel-control" role="slider" tabIndex={0} aria-label="Clickwheel track"
      aria-valuemin={1} aria-valuemax={tracks.length} aria-valuenow={track + 1} aria-valuetext={tracks[track]}
      onPointerDown={drag} onKeyDown={(event) => {
        let next = track;
        switch (event.key) {
          case 'ArrowRight': case 'ArrowUp': next += 1; break;
          case 'ArrowLeft': case 'ArrowDown': next -= 1; break;
          case 'Home': next = 0; break;
          case 'End': next = tracks.length - 1; break;
          default: return;
        }
        event.preventDefault();
        select(Math.max(0, Math.min(tracks.length - 1, next)));
      }}>
      <span className="showcase-wheel-number" aria-hidden="true">{String(track + 1).padStart(2, '0')}</span>
    </div>
    <span className="showcase-track-name" aria-hidden="true">{tracks[track]}</span>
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
      </Slider>
    ))}
  </div>;
}
