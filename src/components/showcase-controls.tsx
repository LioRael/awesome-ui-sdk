'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { bindDrag, dragThreshold } from '@ui-sdk/core';
import { Button } from '@ui-sdk/react/button';
import { readerDocument, readerMarkdown } from '../lib/showcase-reader';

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

export function ShowcaseReader({ onChange }: { onChange(markdown: boolean): void }) {
  const [markdown,setMarkdown]=useState(false);
  return <div className="showcase-reader" data-format={markdown ? 'markdown' : 'web'}>
    <div className="showcase-reader-screen" aria-live="polite">
      {markdown
        ? <pre>{readerMarkdown()}</pre>
        : <div className="showcase-reader-page"><small>Components</small><strong>{readerDocument.title}</strong><span>{readerDocument.description}</span><code>{readerDocument.code}</code></div>}
    </div>
    <Button className="showcase-reader-switch" aria-label="Show Markdown" aria-pressed={markdown} onClick={() => {
      const next=!markdown;
      setMarkdown(next);
      onChange(next);
    }}>
      <span data-current={!markdown}>Web</span><span data-current={markdown}>Markdown</span>
    </Button>
  </div>;
}

const maxTurn=.72;
export function ShowcaseModel({ onChange }: { onChange(angle: number): void }) {
  const [angle,setAngle]=useState(0);
  const current=useRef(0);
  const stop=useRef<(() => void) | undefined>(undefined);
  useEffect(()=>()=>stop.current?.(),[]);
  function rotate(value:number) {
    const next=Math.max(-maxTurn,Math.min(maxTurn,value));
    current.current=next;
    setAngle(next);
    onChange(next);
  }
  return <div className="showcase-model-control" tabIndex={0} role="slider" aria-label="Level model rotation"
    aria-valuemin={-41} aria-valuemax={41} aria-valuenow={Math.round(angle*180/Math.PI)}
    onPointerDown={(event) => {
      if(event.button!==0||!event.isPrimary)return;
      const el=event.currentTarget;
      const width=el.getBoundingClientRect().width;
      const from=current.current, start=event.clientX;
      el.focus({preventScroll:true});
      stop.current?.();
      stop.current=bindDrag(el,event.nativeEvent,{
        threshold:dragThreshold,cancelOnEscape:true,
        onMove({ x }) { rotate(from+(x-start)/width*1.9); },
        onEnd(_event,canceled) { stop.current=undefined; if(canceled)rotate(from); },
      });
    }}
    onKeyDown={(event) => {
      let next=current.current;
      switch(event.key){
        case 'ArrowRight': next+=.10; break;
        case 'ArrowLeft': next-=.10; break;
        case 'Home': next=-maxTurn; break;
        case 'End': next=maxTurn; break;
        default: return;
      }
      event.preventDefault();
      rotate(next);
    }} />;
}
