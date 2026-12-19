'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { turn, watchHands } from '../lib/showcase-motion';
import { initialLevels, ShowcaseFaders, ShowcaseWheel } from './showcase-controls';

const motifs = ['wheel', 'watch', 'audio', 'docs'] as const;

const vertex = `
attribute vec2 p;
void main() { gl_Position = vec4(p,0.,1.); }
`;

const fragment = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 size;
uniform float kind, time, rotation;
uniform vec3 hands;
uniform float watchLight;
uniform float levels[6];
#define PI 3.14159265
float ink(float d, float w) { return 1. - smoothstep(w, w + .006, abs(d)); }
float disk(float d) { return 1. - smoothstep(0., .006, d); }
float box(vec2 p, vec2 b) { vec2 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x,q.y),0.); }
vec3 gold(float reflection) {
  vec3 dark = vec3(.21,.105,.046);
  vec3 warm = vec3(.73,.49,.24);
  vec3 champagne = vec3(1.,.93,.72);
  float t = clamp(reflection,0.,1.);
  return mix(mix(dark,warm,smoothstep(.02,.58,t)),champagne,smoothstep(.52,1.,t));
}
float squared(float v) { return v*v; }
float roundedBox(vec2 p, vec2 b, float radius) {
  return box(p,b-vec2(radius))-radius;
}
vec3 polishedHand(vec3 base, vec2 p, float angle, float reach, float tail, float width) {
  vec2 axis = vec2(sin(angle),cos(angle));
  vec2 local = vec2(dot(p,axis),dot(p,vec2(-axis.y,axis.x)));
  float taper = mix(1.,.35,smoothstep(reach*.68,reach,local.x));
  float silhouette = disk(box(local-vec2((reach-tail)*.5,0.),vec2((reach+tail)*.5,width*taper)));
  float bevel = .18 + .7*smoothstep(-.17,.21,local.y/(width*taper));
  bevel += .13*pow(max(0.,cos(angle-watchLight-.63)),12.);
  return mix(base,gold(bevel),silhouette);
}
vec2 rotateMaterial(vec2 p,float angle) {
  float si=sin(angle),co=cos(angle);
  return mat2(co,-si,si,co)*p;
}
vec3 nickel(float t) {
  t=clamp(t,0.,1.);
  vec3 soot=vec3(.10,.118,.142);
  vec3 steel=vec3(.45,.50,.56);
  vec3 silver=vec3(.91,.93,.98);
  return mix(mix(soot,steel,smoothstep(0.,.52,t)),silver,smoothstep(.48,1.,t));
}
vec3 folioPage(vec3 base,vec2 p,vec3 tint,float lamp) {
  vec2 bounds=vec2(.179,.218);
  float body=roundedBox(p,bounds,.027);
  float outer=roundedBox(p+vec2(-.005,.013),bounds,.029);
  base*=1.-.53*exp(-max(0.,outer)*40.);
  base=mix(base,nickel(.24+.29*lamp),disk(outer));
  float directional=smoothstep(-.20,.23,(p.x*.54+p.y*.75)+lamp*.022);
  float band=exp(-squared((p.y-p.x*.65-.136-lamp*.024)/.038));
  float brush=.022*cos(p.y*1780.)+.013*cos(p.y*3730.);
  base=mix(base,nickel(.56+.19*directional+.21*band+brush),disk(body));
  float bevel=ink(body,.0009);
  base=mix(base,nickel(.73+.19*band),bevel*(.32+.43*directional));
  float gasket=roundedBox(p,vec2(.169,.207),.022);
  base=mix(base,vec3(.075,.064,.10),disk(gasket));
  float display=roundedBox(p-vec2(0.,.002),vec2(.161,.198),.018);
  vec3 glass=tint*(.75+.37*smoothstep(-.197,.198,p.y)) + vec3(.029,.022,.043)*band;
  base=mix(base,glass,disk(display));
  return base;
}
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
    c = mix(c, mix(vec3(.14,.19,.32),vec3(.66,.74,.89),.46+.33*sin(a+rotation)), dial);
    c = mix(c, vec3(.085,.119,.215), disk(r-.185));
    c += vec3(.62,.74,.99)*(ink(r-.279,.004)+.5*ink(r-.186,.003));
    c += vec3(.49,.57,.77)*step(.968,cos((a+rotation)*36.))*smoothstep(.21,.22,r)*(1.-smoothstep(.243,.25,r));
    float sweep = step(.88, cos(a+rotation+1.57)) * ink(r-.269,.009);
    c += vec3(.52,.65,.88)*sweep;
  } else if (kind < 1.5) {
    // Soft studio light on the backing, then the shadow under the raised case.
    float studio = exp(-2.4*length((uv-vec2(.27,.81))*vec2(1.,.77)));
    c = mix(vec3(.055,.043,.039),vec3(.30,.225,.157),studio);
    float caseShadow = exp(-dot(p-vec2(.024,-.048),p-vec2(.024,-.048))*11.);
    c *= 1.-.48*caseShadow;
    // A polished sidewall and grooved crown, not a flat stroke.
    vec2 lug = vec2(abs(p.x)-.111,abs(p.y)-.266);
    lug.x += lug.y*.23;
    float lugStep = disk(roundedBox(lug,vec2(.037,.055),.015));
    float lugFace = .31 + .36*smoothstep(-.032,.023,lug.x) + .28*pow(max(0.,cos(lug.y*36.-.25)),9.);
    c = mix(c,gold(lugFace),lugStep*.95);
    float crownStem = disk(roundedBox(p-vec2(.3,0.),vec2(.021,.013),.004));
    c = mix(c,gold(.40+.35*smoothstep(-.01,.014,p.y)),crownStem);
    vec2 crown = p-vec2(.322,0.);
    float crownBody = disk(roundedBox(crown,vec2(.027,.025),.007));
    float knurl = .13*cos(crown.y*920.);
    float crownGlint = pow(max(0.,cos((crown.y-.005)*85.)),8.);
    c = mix(c,gold(.29+.32*crownGlint+knurl+.19*smoothstep(0.,.022,crown.x)),crownBody);

    float theta = a + watchLight;
    float key = pow(max(0.,cos(theta-2.07)),9.);
    float rimLight = pow(max(0.,cos(theta+.78)),12.);
    float bounce = pow(max(0.,cos(theta-.52)),3.);
    float broad = .31+.33*key+.21*rimLight+.15*bounce;
    // The radial profile models the face and both sloped bevels. Each bevel
    // bends the reflection differently, creating the contrasting metal bands.
    float body = disk(length(p-vec2(0.,-.007))-.299);
    c = mix(c,gold(.20+.44*rimLight+.22*bounce),body);
    float bezel = disk(r-.300);
    float outer = smoothstep(.286,.299,r);
    float inner = 1.-smoothstep(.270,.285,r);
    float crest = exp(-squared((r-.288)/.0034));
    float brushed = .042*cos(r*1580.) + .023*cos(r*4120.+sin(theta*7.));
    float glint = pow(max(0.,cos(theta-2.05)),28.) + .70*pow(max(0.,cos(theta+.86)),29.);
    vec3 ring = gold(broad + .24*crest + .25*glint - .32*outer - .22*inner + brushed);
    c = mix(c,ring,bezel);
    c = mix(c,gold(.43+.51*key+.22*rimLight),ink(r-.296,.0007)*.68);
    c = mix(c,gold(.52+.36*rimLight+.24*key),ink(r-.272,.0008)*.76);
    // Midnight enamel with subtle radial brushing under the crystal.
    float faceLight = max(0.,.68+.34*cos(theta-1.8));
    float rays = (.45*cos(a*115.)+.28*cos(a*217.)+.15*cos(a*341.))*smoothstep(.008,.13,r);
    vec3 enamel = mix(vec3(.043,.060,.046),vec3(.112,.142,.105),faceLight*.78+rays*.13);
    c = mix(c,enamel,disk(r-.266));
    c = mix(c,gold(.48+.21*key),ink(r-.252,.0005)*.44);
    float minute = smoothstep(.84,.96,cos(a*60.)) * smoothstep(.237,.240,r) * (1.-smoothstep(.248,.251,r));
    float hour = smoothstep(.94,.984,cos(a*12.)) * smoothstep(.216,.220,r) * (1.-smoothstep(.246,.250,r));
    float cardinal = smoothstep(.997,.999,cos(a*4.)) * smoothstep(.218,.222,r) * (1.-smoothstep(.245,.250,r));
    c = mix(c,gold(.57+.18*cos(theta-2.)),minute*.79);
    c = mix(c,gold(.74+.20*cos(theta-2.)),max(hour,cardinal));
    c = polishedHand(c,p,hands.x,.149,.021,.010);
    c = polishedHand(c,p,hands.y,.211,.027,.0066);
    float seconds = disk(box(vec2(dot(p,vec2(sin(hands.z),cos(hands.z))),dot(p,vec2(-cos(hands.z),sin(hands.z))))-vec2(.084,0.),vec2(.147,.0016)));
    c = mix(c,vec3(.92,.49,.30),seconds*.97);
    c = mix(c,gold(.37),disk(r-.015));
    c = mix(c,gold(.81),disk(r-.009));
    // A faint broad reflection finishes the crystal without veiling the dial.
    float crystal = exp(-squared((p.y-p.x*.62-.14)/.047))*disk(r-.258);
    c += vec3(.055,.047,.033)*crystal;
  } else if (kind < 2.5) {
    // Anodized alloy rim, graphite finish and machined fader caps.
    float bloom=exp(-3.7*length((uv-vec2(.44,.78))*vec2(1.,.83)));
    c=mix(vec3(.038,.047,.052),vec3(.17,.22,.228),bloom);
    p/= .93; // Share this scale with the HTML faders.
    vec2 chassis=p-vec2(0.,-.026);
    float rim=roundedBox(chassis,vec2(.386,.328),.064);
    float rimShadow=roundedBox(chassis+vec2(-.006,.021),vec2(.390,.331),.064);
    c*=1.-.65*exp(-max(0.,rimShadow)*42.);
    float brush=.022*cos(p.y*1900.)+.01*cos(p.y*3560.);
    float panelLight=smoothstep(-.31,.31,chassis.y);
    float panelSweep=exp(-squared((chassis.y+chassis.x*.45-.162)/.075));
    c=mix(c,nickel(.35+.35*panelLight+.23*panelSweep+brush),disk(rim));
    c=mix(c,nickel(.50+.44*panelLight),ink(rim,.0014)*.9);
    float inner=roundedBox(chassis,vec2(.369,.309),.052);
    vec3 plate=mix(vec3(.050,.060,.064),vec3(.145,.17,.169),panelLight)+brush*.55;
    c=mix(c,plate,disk(inner));
    c=mix(c,vec3(.018,.029,.027),ink(inner,.0010)*.84);
    vec2 screw=vec2(abs(chassis.x)-.335,abs(chassis.y)-.267);
    float bolt=length(screw);
    c=mix(c,nickel(.39+.32*smoothstep(-.010,.011,screw.y)),disk(bolt-.011));
    c=mix(c,vec3(.065,.080,.082),disk(box(rotateMaterial(screw,.46),vec2(.007,.0009)))*.9);
    float col=clamp(floor((p.x+.315)/.105),0.,5.);
    float x=p.x+.2625-col*.105;
    float level=0.;
    for (int i=0; i<6; i++) if(abs(float(i)-col)<.1) level=levels[i];
    float y=(level-.5)*.51;
    float bay=roundedBox(vec2(x-.011,p.y),vec2(.043,.265),.009);
    c=mix(c,mix(plate*.72,plate*1.03,panelLight),disk(bay)*.79);
    float ticks=step(.81,cos((p.y+.255)*123.2))*disk(box(vec2(x+.025,p.y),vec2(.007,.254)));
    c+=vec3(.35,.40,.39)*ticks*.68;
    float meterPos=clamp((p.y+.255)/.51,0.,1.);
    float led=step(.27,fract(meterPos*17.))*disk(box(vec2(x-.035,p.y),vec2(.006,.255)));
    float lit=step(meterPos,level);
    vec3 ledColor=mix(vec3(.43,.92,.76),vec3(.98,.69,.35),smoothstep(.72,.94,meterPos));
    c+=led*mix(vec3(.078,.105,.099),ledColor,lit)*.94;
    float rail=roundedBox(vec2(x,p.y),vec2(.009,.263),.007);
    c=mix(c,vec3(.018,.029,.029),disk(rail));
    c=mix(c,nickel(.39+.20*panelLight),ink(rail,.0008)*.52);
    vec2 cap=vec2(x,p.y-y);
    float capShadow=roundedBox(cap+vec2(-.002,.010),vec2(.028,.019),.006);
    c*=1.-.77*disk(capShadow);
    float capEdge=roundedBox(cap,vec2(.029,.019),.006);
    float capLight=smoothstep(-.02,.018,cap.y);
    float capCrest=exp(-squared((cap.y-.009)/.0027));
    c=mix(c,nickel(.29+.54*capLight+.26*capCrest+brush),disk(capEdge));
    c=mix(c,nickel(.90),ink(capEdge,.001)*capLight*.68);
    c=mix(c,vec3(.057,.083,.084),disk(box(cap,vec2(.023,.0017)))*.92);  } else {
    // A metal-bound open folio: the same content in two reading formats.
    float glow=exp(-3.2*length((p-vec2(0.,.105))*vec2(.92,1.12)));
    c=vec3(.066,.052,.089)+vec3(.303,.253,.40)*glow;
    float lamp=.5+.5*sin(time*.64+.65);
    float floorShadow=exp(-dot(p-vec2(.018,-.141),p-vec2(.018,-.141))*13.);
    c*=1.-.28*floorShadow;
    vec2 cover=p-vec2(0.,-.008);
    float spineBacking=roundedBox(cover,vec2(.367,.228),.036);
    c=mix(c,nickel(.17+.18*smoothstep(-.21,.21,p.y)),disk(spineBacking)*.9);
    vec2 web=rotateMaterial(p-vec2(-.178,.030),.066);
    vec2 md=rotateMaterial(p-vec2(.178,.030),-.066);
    c=folioPage(c,web,vec3(.775,.755,.855),lamp);
    c=folioPage(c,md,vec3(.151,.126,.206),1.-lamp);
    float crease=roundedBox(p-vec2(0.,.026),vec2(.009,.197),.007);
    float spineShade=.19+.42*exp(-squared((p.x+.003)/.0028));
    c=mix(c,nickel(spineShade),disk(crease)*.90);
    float clip=roundedBox(p+vec2(0.,.146),vec2(.025,.017),.006);
    c=mix(c,nickel(.45+.42*smoothstep(-.161,-.13,p.y)),disk(clip)*.93);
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

type Scene = { rotation: number; levels: Float32Array };
type InteractiveScene = { kind: number; slot: Element; scene: Scene; refresh: () => void; rotate: (angle: number, settle: boolean) => void; grab: () => number };


function mount(canvas: HTMLCanvasElement, kind: number, motion: MediaQueryList, scene: Scene) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return { refresh: () => {}, rotate: (angle: number) => { scene.rotation = angle; }, grab: () => scene.rotation, dispose: () => {} };
  const vs = shader(gl, gl.VERTEX_SHADER, vertex);
  const fs = shader(gl, gl.FRAGMENT_SHADER, fragment);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return { refresh: () => {}, rotate: (angle: number) => { scene.rotation = angle; }, grab: () => scene.rotation, dispose: () => {} };
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return { refresh: () => {}, rotate: (angle: number) => { scene.rotation = angle; }, grab: () => scene.rotation, dispose: () => {} };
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
  const hands = gl.getUniformLocation(program, 'hands');
  const watchLight = gl.getUniformLocation(program, 'watchLight');
  const levels = gl.getUniformLocation(program, 'levels[0]');
  gl.uniform1f(gl.getUniformLocation(program, 'kind'), kind);

  let snapFrame = 0;
  let frame = 0, elapsed = 0, last: number | undefined;
  let hovered = false, focused = false, lightAngle = 0;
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
    gl!.uniform1f(rotation, scene.rotation % turn);
    if (kind === 1) {
      gl!.uniform3f(hands, ...watchHands(elapsed));
      gl!.uniform1f(watchLight, lightAngle);
    }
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
  const relight = (event: PointerEvent) => {
    if (kind !== 1 || motion.matches) return;
    const bounds = tile.getBoundingClientRect();
    lightAngle = ((event.clientX-bounds.left)/bounds.width-.5)*.72;
  };
  const focus = () => { focused = true; sync(); };
  const blur = () => { focused = false; sync(); };
  const lost = () => { delete canvas.dataset.rendered; sync(); };
  const resize = new ResizeObserver(draw);
  resize.observe(canvas);
  tile.addEventListener('pointerenter', enter);
  tile.addEventListener('pointerleave', leave);
  if (kind === 1) tile.addEventListener('pointermove', relight);
  tile.addEventListener('focusin', focus);
  tile.addEventListener('focusout', blur);
  canvas.addEventListener('webglcontextlost', lost);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
  draw();
  function rotate(angle: number, settle: boolean) {
    cancelAnimationFrame(snapFrame);
    const start = scene.rotation;
    if (!settle || motion.matches || Math.abs(angle-start) < .001) {
      scene.rotation = angle;
      draw();
      return;
    }
    const begun = performance.now();
    function snap(now: number) {
      const delta = Math.min(1, (now-begun)/135);
      scene.rotation = start + (angle-start) * (1 - (1-delta)**3);
      draw();
      if (delta < 1) snapFrame = requestAnimationFrame(snap);
    }
    snapFrame = requestAnimationFrame(snap);
  }
  return { refresh: draw, rotate, grab: () => { cancelAnimationFrame(snapFrame); return scene.rotation; }, dispose: () => {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(snapFrame);
    resize.disconnect();
    tile.removeEventListener('pointerenter', enter);
    tile.removeEventListener('pointerleave', leave);
    if (kind === 1) tile.removeEventListener('pointermove', relight);
    tile.removeEventListener('focusin', focus);
    tile.removeEventListener('focusout', blur);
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
      const scene = { rotation: 0, levels: new Float32Array(initialLevels.map((level) => level / 100)) };
      const { dispose, refresh, rotate, grab } = mount(canvas, kind, motion, scene);
      const slot = tile.querySelector('.showcase-interaction-slot');
      if (slot) scenes.push({ kind, slot, scene, refresh, rotate, grab });
      return dispose;
    });
    setInteractive(scenes);
    return () => cleanups.forEach((dispose) => dispose());
  }, []);
  return interactive.map(({ kind, slot, scene, refresh, rotate, grab }) => createPortal(kind === 0
    ? <ShowcaseWheel onChange={rotate} onGrab={grab} />
    : <ShowcaseFaders onChange={(channel, value) => {
      scene.levels[channel] = value / 100;
      refresh();
    }} />,
    slot, motifs[kind]));
}
