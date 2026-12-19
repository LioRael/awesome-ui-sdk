'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { initialLevels, ShowcaseFaders, ShowcaseWheel } from './showcase-controls';

const motifs = ['wheel', 'watch', 'audio', 'city'] as const;

const vertex = `
attribute vec2 p;
void main() { gl_Position = vec4(p,0.,1.); }
`;

const fragment = `
precision mediump float;
uniform vec2 size;
uniform float kind, time, rotation, track;
uniform float levels[6];
#define PI 3.14159265
float ink(float d, float w) { return 1. - smoothstep(w, w + .006, abs(d)); }
float disk(float d) { return 1. - smoothstep(0., .006, d); }
float box(vec2 p, vec2 b) { vec2 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x,q.y),0.); }
void main() {
  vec2 uv = gl_FragCoord.xy / size;
  vec2 p = (uv-vec2(.5,.58)) * size / min(size.x,size.y);
  float r = length(p), a = atan(p.y,p.x);
  float light = max(0., 1. - length((uv-vec2(.62,.76))*vec2(1.,.9)));
  float grain = fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*4378.55)*.028;
  vec3 c;
  if (kind < .5) {
    c = mix(vec3(.045,.068,.13),vec3(.24,.32,.54),light*light);
    float dial = disk(r-.285);
    c = mix(c, mix(vec3(.14,.19,.32),vec3(.66,.74,.89),.46+.33*sin(a+rotation+track*.29)), dial);
    c = mix(c, vec3(.085,.119,.215), disk(r-.185));
    c += vec3(.62,.74,.99)*(ink(r-.279,.004)+.5*ink(r-.186,.003));
    c += vec3(.49,.57,.77)*step(.968,cos((a+rotation)*36.))*smoothstep(.21,.22,r)*(1.-smoothstep(.243,.25,r));
    float sweep = step(.88, cos(a+rotation+1.57)) * ink(r-.269,.009);
    c += vec3(.52,.65,.88)*sweep;
  } else if (kind < 1.5) {
    c = mix(vec3(.08,.095,.092),vec3(.29,.24,.18),light);
    float bezel = disk(r-.3);
    c = mix(c, mix(vec3(.24,.17,.11),vec3(.88,.74,.49),.52+.36*sin(a*2.+.9)), bezel);
    c = mix(c, vec3(.085,.111,.107), disk(r-.28));
    c += vec3(.88,.72,.43)*step(.94,cos(a*60.))*smoothstep(.233,.24,r)*(1.-smoothstep(.266,.268,r));
    float ang = .74+time*.18, cs=cos(ang), sn=sin(ang);
    vec2 q = mat2(cs,sn,-sn,cs)*p;
    c = mix(c,vec3(.96,.85,.62),disk(box(q-vec2(0.,.07),vec2(.005,.08))));
    c = mix(c,vec3(.84,.72,.5),disk(box(p-vec2(.063,.026),vec2(.075,.006))));
    c += vec3(.74,.58,.33)*disk(r-.012);
  } else if (kind < 2.5) {
    c = mix(vec3(.025,.075,.063),vec3(.13,.31,.24),light);
    float col = clamp(floor((p.x+.32)/.105), 0., 5.);
    float x = p.x+.2625-col*.105;
    float level = 0.;
    for (int i=0; i<6; i++) {
      if (abs(float(i)-col)<.1) level = levels[i];
    }
    float y = (level-.5)*.51;
    c += vec3(.24,.52,.40)*disk(box(vec2(x,p.y),vec2(.002,.255)));
    c += vec3(.22,.63,.43)*disk(box(vec2(x,p.y-(y-.255)*.5),vec2(.003,(y+.255)*.5)));
    c += vec3(.56,.94,.72)*disk(box(vec2(x,p.y-y),vec2(.033,.018)));
    float dots = length(fract((p+vec2(.017,.019))*32.)-.5);
    c += vec3(.13,.23,.17)*(1.-smoothstep(.08,.15,dots));
  } else {
    c = mix(vec3(.13,.05,.16),vec3(.34,.10,.23),light);
    vec2 s = p - vec2(0.,.09);
    float stripe = step(.28,fract(s.y*29.));
    c += vec3(.9,.32,.26)*disk(length(s)-.23)*mix(stripe,1.,smoothstep(-.08,.14,s.y));
    float depth = max(.015, -.055-p.y);
    vec2 grid = vec2(p.x/depth, .49/depth+time*.42);
    float line = min(abs(fract(grid.x+.5)-.5),abs(fract(grid.y+.5)-.5));
    c += vec3(.67,.17,.57)*(1.-smoothstep(.025,.095,line))*smoothstep(.003,.12,depth);
  }
  gl_FragColor = vec4(clamp(c + grain,0.,1.),1.);
}
`;

function shader(gl: WebGLRenderingContext, type: number, source: string) {
  const compiled = gl.createShader(type);
  if (!compiled) return null;
  gl.shaderSource(compiled, source);
  gl.compileShader(compiled);
  if (gl.getShaderParameter(compiled, gl.COMPILE_STATUS)) return compiled;
  gl.deleteShader(compiled);
  return null;
}

type Scene = { track: number; rotation: number; levels: Float32Array };
type InteractiveScene = { kind: number; slot: Element; scene: Scene; refresh: () => void };

function mount(canvas: HTMLCanvasElement, kind: number, motion: MediaQueryList, scene: Scene) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return { refresh: () => {}, dispose: () => {} };
  const vs = shader(gl, gl.VERTEX_SHADER, vertex);
  const fs = shader(gl, gl.FRAGMENT_SHADER, fragment);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return { refresh: () => {}, dispose: () => {} };
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return { refresh: () => {}, dispose: () => {} };
  }

  const buffer = gl.createBuffer();
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const size = gl.getUniformLocation(program, 'size');
  const time = gl.getUniformLocation(program, 'time');
  const rotation = gl.getUniformLocation(program, 'rotation');
  const track = gl.getUniformLocation(program, 'track');
  const levels = gl.getUniformLocation(program, 'levels[0]');
  gl.uniform1f(gl.getUniformLocation(program, 'kind'), kind);

  let frame = 0, elapsed = 0, last: number | undefined;
  let hovered = false, focused = false;
  const tile = canvas.parentElement!;
  function draw() {
    const dpr = Math.min(devicePixelRatio, 1.5);
    const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl!.viewport(0, 0, width, height);
    gl!.uniform2f(size, width, height);
    gl!.uniform1f(time, elapsed);
    gl!.uniform1f(rotation, scene.rotation);
    gl!.uniform1f(track, scene.track);
    gl!.uniform1fv(levels, scene.levels);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    if (!gl!.isContextLost()) canvas.dataset.rendered = '';
  }
  function tick(now: number) {
    if (last !== undefined) elapsed += Math.min(0.05, (now - last) / 1000);
    last = now;
    draw();
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    if ((kind === 1 || kind === 3) && (hovered || focused) && !motion.matches && !document.hidden && !gl!.isContextLost()) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      last = undefined;
    }
  }
  const enter = () => { hovered = true; sync(); };
  const leave = () => { hovered = false; sync(); };
  const focus = () => { focused = true; sync(); };
  const blur = () => { focused = false; sync(); };
  const lost = () => { delete canvas.dataset.rendered; sync(); };
  const resize = new ResizeObserver(draw);
  resize.observe(canvas);
  tile.addEventListener('pointerenter', enter);
  tile.addEventListener('pointerleave', leave);
  tile.addEventListener('focus', focus);
  tile.addEventListener('blur', blur);
  canvas.addEventListener('webglcontextlost', lost);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
  draw();
  return { refresh: draw, dispose: () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    tile.removeEventListener('pointerenter', enter);
    tile.removeEventListener('pointerleave', leave);
    tile.removeEventListener('focus', focus);
    tile.removeEventListener('blur', blur);
    canvas.removeEventListener('webglcontextlost', lost);
    document.removeEventListener('visibilitychange', sync);
    motion.removeEventListener('change', sync);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    delete canvas.dataset.rendered;
  } };
}

export function LandingShaders() {
  const [interactive, setInteractive] = useState<InteractiveScene[]>([]);
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const scenes: InteractiveScene[] = [];
    const cleanups = Array.from(document.querySelectorAll<HTMLCanvasElement>('.resource-showcase canvas'), (canvas) => {
      const tile = canvas.parentElement!;
      const kind = motifs.findIndex((value) => value === tile.dataset.motif);
      const scene = { track: 0, rotation: 0, levels: new Float32Array(initialLevels.map((level) => level / 100)) };
      const { dispose, refresh } = mount(canvas, kind, motion, scene);
      const slot = tile.querySelector('.showcase-interaction-slot');
      if (slot) scenes.push({ kind, slot, scene, refresh });
      return dispose;
    });
    setInteractive(scenes);
    return () => cleanups.forEach((dispose) => dispose());
  }, []);
  return interactive.map(({ kind, slot, scene, refresh }) => createPortal(kind === 0
    ? <ShowcaseWheel onChange={(track, rotation) => {
      scene.track = track;
      scene.rotation = rotation;
      refresh();
    }} />
    : <ShowcaseFaders onChange={(channel, value) => {
      scene.levels[channel] = value / 100;
      refresh();
    }} />,
    slot, motifs[kind]));
}
