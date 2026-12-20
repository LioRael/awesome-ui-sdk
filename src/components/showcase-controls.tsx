'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { bindDrag, dragThreshold } from '@ui-sdk/core';
import { Button } from '@ui-sdk/react/button';
import type { Framework, ShowcaseProjections } from '../lib/showcase-reader';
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

export function ShowcaseReader({ projections }: { projections: ShowcaseProjections }) {
  const [display,setDisplay] = useState<{ frame: number; current: Framework; previous: Framework }>({
    frame: 0, current: 'react', previous: 'react',
  });
  const next=display.current==='react'?'solid':'react';
  const code=projections[display.current].code;
  const apiName=/import\s*\{\s*(\w+)/.exec(code)?.[1] ?? display.current;
  return <Button className="showcase-flap-switch" aria-label={`Flip to ${next==='react'?'React':'Solid'} documentation`}
    onClick={()=>setDisplay(d=>({frame:d.frame+1,current:d.current==='react'?'solid':'react',previous:d.current}))}>
    <span className="showcase-flap-plate" aria-hidden="true"><span>DOCS SDK</span><span>COUNTER.MDX</span></span>
    <span className="showcase-flaps" key={display.frame} data-flipping={display.frame!==0} aria-hidden="true">
      {Array.from(display.current.toUpperCase(),(glyph,i)=>(
        <span key={i} className="showcase-flap" style={{'--flap-delay': `${i*42}ms`} as CSSProperties}>
          <span className="showcase-flap-full">{glyph}</span>
          {display.frame>0&&<>
            <span className="showcase-flap-old" data-glyph={display.previous[i].toUpperCase()} />
            <span className="showcase-flap-old-bottom" data-glyph={display.previous[i].toUpperCase()} />
            <span className="showcase-flap-new" data-glyph={glyph} />
          </>}
        </span>
      ))}
    </span>
    <span className="showcase-flap-strip" aria-hidden="true"><i/><code>{apiName}()</code><span>↻</span></span>
    <span className="showcase-flap-live" aria-live="polite">{display.current==='react'?'React':'Solid'}: {apiName}()</span>
  </Button>;
}

export function ShowcaseModel({ onChange }: { onChange(progress: number): void }) {
  const [progress,setProgress]=useState(.5);
  const current=useRef(.5);
  const stop=useRef<(() => void) | undefined>(undefined);
  useEffect(()=>()=>stop.current?.(),[]);
  function extrude(value:number) {
    const next=Math.max(0,Math.min(1,value));
    current.current=next;
    setProgress(next);
    onChange(next);
  }
  return <div className="showcase-model-control" tabIndex={0} role="slider" aria-label="Concrete model viewing angle"
    aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress*100)}
    onPointerDown={(event) => {
      if(event.button!==0||!event.isPrimary)return;
      const el=event.currentTarget;
      const width=el.getBoundingClientRect().width;
      const from=current.current, start=event.clientX;
      el.focus({preventScroll:true});
      stop.current?.();
      stop.current=bindDrag(el,event.nativeEvent,{
        threshold:dragThreshold,cancelOnEscape:true,
        onMove({ x }) { extrude(from+(x-start)/width*1.65); },
        onEnd(_event,canceled) { stop.current=undefined; if(canceled)extrude(from); },
      });
    }}
    onKeyDown={(event) => {
      let next=current.current;
      switch(event.key){
        case 'ArrowRight': next+=.1; break;
        case 'ArrowLeft': next-=.1; break;
        case 'Home': next=0; break;
        case 'End': next=1; break;
        default: return;
      }
      event.preventDefault();
      extrude(next);
    }} />;
}
