'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { bindDrag, dragThreshold } from '@ui-sdk/core';
import { Button } from '@ui-sdk/react/button';
import { clampLens, maxLensOffset } from '../lib/showcase-objects';
import type { CSSProperties } from 'react';

import { angleDelta, rotationForTrack, settleToTrack, trackAt, tracks, trackStep } from '../lib/showcase-motion';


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

export function ShowcaseLens({ onChange }: { onChange(offset: number): void }) {
  const [offset, setOffset] = useState(0);
  const current = useRef(0);
  const stop = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => stop.current?.(), []);
  function position(value: number) {
    const next = clampLens(value);
    current.current = next;
    setOffset(next);
    onChange(next);
  }
  return <div className="showcase-lens-control" tabIndex={0} role="slider" aria-label="Glass lens position"
    aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((offset/maxLensOffset+1)*50)}
    style={{ '--lens-offset': offset } as CSSProperties}
    onPointerDown={(event) => {
      if (event.button !== 0 || !event.isPrimary) return;
      const el=event.currentTarget;
      const tile=el.closest('.showcase-tile')!.getBoundingClientRect();
      const unit=Math.min(tile.width,tile.height);
      const from=current.current;
      const start=event.clientX;
      el.focus({preventScroll:true});
      stop.current?.();
      stop.current=bindDrag(el,event.nativeEvent,{
        threshold:dragThreshold,cancelOnEscape:true,
        onMove({ x }) { position(from+(x-start)/unit); },
        onEnd(_event,canceled) { stop.current=undefined; if(canceled)position(from); },
      });
    }}
    onKeyDown={(event) => {
      let next=current.current;
      switch(event.key){
        case 'ArrowRight': next+=.024; break;
        case 'ArrowLeft': next-=.024; break;
        case 'Home': next=-maxLensOffset; break;
        case 'End': next=maxLensOffset; break;
        default: return;
      }
      event.preventDefault();
      position(next);
    }} />;
}

export function ShowcaseDie({ roll }: { roll(result: number, announce: () => void): void }) {
  const [value,setValue]=useState(20);
  const [rolling,setRolling]=useState(false);
  return <>
    <Button className="showcase-die-control" aria-label="Roll a twenty-sided die" aria-disabled={rolling} onClick={() => {
      if (rolling) return;
      const result=1+Math.floor(Math.random()*20);
      setRolling(true);
      roll(result,()=>{setValue(result);setRolling(false);});
    }}>
      <span className="showcase-die-fallback" aria-hidden="true">{value}</span>
    </Button>
    <output className="showcase-visually-hidden" aria-live="polite">{rolling ? 'Rolling' : `Result: ${value}`}</output>
  </>;
}
