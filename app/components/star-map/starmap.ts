// @ts-nocheck
// 移植自原型 starmap.js；Three.js uniforms/attributes 在运行时由 three 保证存在
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import type { UniverseData, UniversePlanet } from "../../types/universe";

/* CSM 星图：three.js 渲染的 3D 星系。Vue 组件通过 initStarMap(ctx) 初始化。 */

const VERT = `varying vec3 vP; varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){ vP=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz;
    vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz);
    gl_Position=projectionMatrix*viewMatrix*w; }`;

const NOISE = `float hh(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
    return mix(mix(mix(hh(i),hh(i+vec3(1.,0.,0.)),f.x),mix(hh(i+vec3(0.,1.,0.)),hh(i+vec3(1.,1.,0.)),f.x),f.y),
               mix(mix(hh(i+vec3(0.,0.,1.)),hh(i+vec3(1.,0.,1.)),f.x),mix(hh(i+vec3(0.,1.,1.)),hh(i+vec3(1.,1.,1.)),f.x),f.y),f.z); }
  float fbm(vec3 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*n3(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; } return v; }`;

const PLANET_FRAG = NOISE + `uniform float t, seed, dim, hi, kind; uniform vec3 c1, c2, c3, glow;
  varying vec3 vP; varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){ vec3 p=normalize(vP); vec3 c;
    if(kind<.5){
      float w=fbm(p*2.2+seed+vec3(t*.05,0.,0.));
      float b=sin((p.y*4.6+w*2.6)*3.14159);
      c=mix(c3,c2,.5+.5*b);
      c=mix(c,c1,smoothstep(.56,.84,fbm(p*5.+seed*2.-vec3(0.,0.,t*.04))));
    } else if(kind<1.5){
      float n=fbm(p*3.2+seed+vec3(0.,t*.02,0.));
      c=mix(c3,c2,smoothstep(.28,.62,n));
      c=mix(c,c1,smoothstep(.6,.78,n));
      c+=c1*.35*smoothstep(.75,.95,abs(p.y));
    } else {
      float lon=atan(p.z,p.x)/6.28318+.5; float lat=acos(clamp(p.y,-1.,1.))/3.14159;
      float gx=abs(fract(lon*18.+t*.02)-.5), gy=abs(fract(lat*10.)-.5);
      float line=1.-smoothstep(0.,.07,min(gx,gy));
      float scan=sin(t*.9+seed*3.)*.95;
      float s=smoothstep(.25,0.,abs(p.y-scan));
      c=vec3(.035,.04,.06)+c2*(line*(.18+s*1.5)+s*.1);
    }
    float L=clamp(dot(vN,normalize(-vW)),0.,1.);
    if(kind<1.5) c*=.12+1.1*L;
    float f=pow(1.-max(dot(vN,vV),0.),2.4);
    c+=glow*f*(.42+hi*1.4);
    float g=dot(c,vec3(.3,.59,.11));
    c=mix(c,vec3(g)*.3,dim*.88);
    gl_FragColor=vec4(c,1.); }`;

const SUN_FRAG = NOISE + `uniform float t, dim, hi; varying vec3 vP; varying vec3 vN; varying vec3 vV;
  void main(){ vec3 p=normalize(vP)*2.2;
    float n=fbm(p+vec3(0.,t*.12,t*.05));
    float n2=fbm(p*2.4-vec3(t*.18,0.,t*.09)+n*1.6);
    vec3 c=mix(vec3(.01,.2,.18),vec3(.16,.9,.75),smoothstep(.22,.68,n2));
    c=mix(c,vec3(.88,1.,.96),smoothstep(.6,.88,n2));
    float f=pow(1.-max(dot(vN,vV),0.),2.);
    c+=vec3(.25,1.,.85)*f*(.9+hi);
    c*=mix(1.,.45,dim);
    gl_FragColor=vec4(c*1.25,1.); }`;

const ATMO_FRAG = `uniform vec3 col; uniform float dim, hi; varying vec3 vN; varying vec3 vV;
  void main(){ float s=clamp(-dot(vN,vV)*1.8,0.,1.); float i=s*s*(.75+hi*1.2)*(1.-dim*.85); gl_FragColor=vec4(col*i,i); }`;

const radialTex = (stops: [number, string][], size = 256) => {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => grd.addColorStop(o, col));
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
};

const raysTex = () => {
  const size = 512, c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.translate(size / 2, size / 2);
  for (let k = 0; k < 28; k++) {
    g.rotate((Math.PI * 2) / 28 + Math.random() * 0.08);
    const len = size * (0.28 + Math.random() * 0.2);
    const grd = g.createLinearGradient(0, 0, len, 0);
    grd.addColorStop(0, "rgba(140,255,225,.5)");
    grd.addColorStop(1, "rgba(140,255,225,0)");
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(0, -2);
    g.lineTo(len, 0);
    g.lineTo(0, 2);
    g.fill();
  }
  return new THREE.CanvasTexture(c);
};

export interface StarMapCtx {
  universe: UniverseData;
  reduceMotion: boolean;
  canvas: HTMLCanvasElement;
  hero: HTMLElement;
  card: HTMLElement;
  live: HTMLElement;
  pcGo: HTMLAnchorElement;
  pcNote: HTMLElement;
  labelsRoot: HTMLElement;
  legend: HTMLElement;
  esc: (s: unknown) => string;
}

export interface StarMapHandle {
  locate: (id: string) => void;
  dispose: () => void;
}

export function initStarMap(ctx: StarMapCtx): StarMapHandle {
  const { universe, reduceMotion, canvas, hero, card, live, pcGo, pcNote, labelsRoot, legend, esc } = ctx;
  const { sectors, planets } = universe;
  const fallback = (msg?: string) => {
    const fb = document.getElementById("map-fallback") as HTMLElement | null;
    if (fb) {
      if (msg) fb.textContent = msg;
      fb.hidden = false;
    }
    document.querySelectorAll(".map-hint, #map-legend").forEach((el) => {
      (el as HTMLElement).hidden = true;
    });
    canvas.hidden = true;
    return { locate() { document.getElementById("tools")?.scrollIntoView(); }, dispose() {} };
  };
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch {
    return fallback();
  }
  renderer.setClearColor(0x07090c, 1);

  const TAU = Math.PI * 2;
  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const angDiff = (a: number, b: number) => ((((a - b + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  const col = (hex: string) => new THREE.Color(hex);
  const lighten = (hex: string, k: number) => col(hex).lerp(new THREE.Color(1, 1, 1), k);
  const darken = (hex: string, k: number) => col(hex).multiplyScalar(k);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 3000);
  scene.add(camera);

  /* -- warp streaks -- */
  const WARP_N = 600, WARP_DEPTH = 140, WARP_MS = 1300;
  const warpPos = new Float32Array(WARP_N * 6), warpCol = new Float32Array(WARP_N * 6);
  const warpSeed = Array.from({ length: WARP_N }, () => {
    const a = Math.random() * Math.PI * 2, r = 0.6 + Math.pow(Math.random(), 0.6) * 9;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, z: -Math.random() * WARP_DEPTH, v: 0.6 + Math.random() * 0.8, white: Math.random() < 0.55 };
  });
  const warpGeo = new THREE.BufferGeometry();
  warpGeo.setAttribute("position", new THREE.BufferAttribute(warpPos, 3));
  warpGeo.setAttribute("color", new THREE.BufferAttribute(warpCol, 3));
  const warpMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
  const warpLines = new THREE.LineSegments(warpGeo, warpMat);
  warpLines.frustumCulled = false;
  warpLines.renderOrder = 10;
  warpLines.visible = false;
  camera.add(warpLines);
  let warp: { t0: number } | null = null;
  const warpTint = new THREE.Color();
  const startWarp = (hex: string) => {
    if (reduceMotion) return;
    warpTint.set(hex);
    warpSeed.forEach((s, i) => {
      const c = s.white ? [1, 1, 1] : [warpTint.r, warpTint.g, warpTint.b];
      warpCol.set(c, i * 6);
      warpCol.set([0, 0, 0], i * 6 + 3);
    });
    warpGeo.attributes.color.needsUpdate = true;
    warp = { t0: performance.now() };
    warpLines.visible = true;
    hero.classList.add("is-warping");
  };
  const endWarp = () => {
    warp = null;
    warpLines.visible = false;
    warpMat.opacity = 0;
    hero.classList.remove("is-warping");
  };
  const warpIntensity = (now: number) => {
    const p = Math.min(1, (now - warp!.t0) / WARP_MS);
    return { p, k: Math.pow(Math.sin(Math.PI * p), 1.4) };
  };

  /* -- sky -- */
  const sky = new THREE.Group();
  scene.add(sky);
  let starMat: THREE.ShaderMaterial;
  {
    const N = 2200, pos = new Float32Array(N * 3), size = new Float32Array(N), ph = new Float32Array(N), cl = new Float32Array(N * 3);
    const tints = [[1, 1, 1], [0.72, 0.95, 1], [0.7, 1, 0.92], [1, 0.9, 0.8]];
    for (let i = 0; i < N; i++) {
      const u = Math.random() * 2 - 1, th = Math.random() * TAU, R = 260 + Math.random() * 420, q = Math.sqrt(1 - u * u);
      pos.set([q * Math.cos(th) * R, u * R, q * Math.sin(th) * R], i * 3);
      size[i] = Math.random() < 0.06 ? 3.2 + Math.random() * 2 : 1 + Math.random() * 1.6;
      ph[i] = Math.random();
      cl.set(tints[(Math.random() * tints.length) | 0], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("size", new THREE.BufferAttribute(size, 1));
    geo.setAttribute("ph", new THREE.BufferAttribute(ph, 1));
    geo.setAttribute("color", new THREE.BufferAttribute(cl, 3));
    starMat = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, pr: { value: 1 } },
      vertexShader: `attribute float size; attribute float ph; attribute vec3 color; uniform float t; uniform float pr; varying vec3 vc; varying float va;
        void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*pr*(340./-mv.z); va=.5+.5*sin(t*(.5+ph*1.6)+ph*40.); vc=color; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vc; varying float va; void main(){ float r=length(gl_PointCoord-.5); float a=smoothstep(.5,0.,r); gl_FragColor=vec4(vc,a*(.35+.65*va)); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    sky.add(new THREE.Points(geo, starMat));
  }

  /* -- the system -- */
  const system = new THREE.Group();
  scene.add(system);
  const SUN_R = 3;
  const sunMat = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, dim: { value: 0 }, hi: { value: 0 } }, vertexShader: VERT, fragmentShader: SUN_FRAG });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(SUN_R, 96, 96), sunMat);
  system.add(sun);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex([[0, "rgba(220,255,245,.95)"], [0.18, "rgba(46,242,201,.5)"], [0.45, "rgba(46,242,201,.12)"], [1, "rgba(46,242,201,0)"]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.set(24, 24, 1);
  system.add(glow);
  const raysMap = raysTex();
  const rays = new THREE.Sprite(new THREE.SpriteMaterial({ map: raysMap, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending }));
  rays.scale.set(32, 32, 1);
  system.add(rays);
  const rays2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: raysMap, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }));
  rays2.scale.set(40, 40, 1);
  system.add(rays2);
  const sunHit = new THREE.Mesh(new THREE.SphereGeometry(SUN_R * 1.25, 16, 16), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  sunHit.userData.idx = -2;
  system.add(sunHit);

  const atmoMat = (hex: string) =>
    new THREE.ShaderMaterial({
      uniforms: { col: { value: col(hex) }, dim: { value: 0 }, hi: { value: 0 } },
      vertexShader: VERT,
      fragmentShader: ATMO_FRAG,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

  const hitTargets: THREE.Object3D[] = [sunHit];
  const extras: Array<(t: number) => void> = [];
  const orbitMats: THREE.ShaderMaterial[] = [];
  interface Body {
    idx: number;
    tool: UniversePlanet;
    holder: THREE.Group;
    mesh: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
    mat: THREE.ShaderMaterial;
    atmo: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial> | null;
    r: number;
    o: { sector: (typeof sectors)[number]; color: string; radius: number; og: THREE.Group; speed: number };
    phase: number;
    world: THREE.Vector3;
    dim: number;
    hi: number;
    ringMat?: THREE.ShaderMaterial;
  }
  const bodies: Body[] = [];

  const SIZE = { s: 0.85, m: 1.17, l: 1.49 } as const;
  const GAP = 3.8, BELT_GAP = 4.4, beltAfter = Math.ceil(sectors.length / 2) - 1;
  const orbits = planets.length === 0 ? [] : sectors.map((sector, si) => {
    const { color } = sector;
    const radius = 9 + si * GAP + (si > beltAfter ? BELT_GAP : 0);
    const og = new THREE.Group();
    system.add(og);
    const N = 400, pts = new Float32Array(N * 3), u = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU;
      pts.set([Math.cos(a) * radius, 0, Math.sin(a) * radius], i * 3);
      u[i] = i / N;
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    lg.setAttribute("u", new THREE.BufferAttribute(u, 1));
    const lm = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, col: { value: col(color) }, base: { value: 0.16 }, sp: { value: 0.05 + si * 0.012 }, dash: { value: si % 2 }, dim: { value: 0 } },
      vertexShader: `attribute float u; varying float vu; void main(){ vu=u; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform vec3 col; uniform float t,base,sp,dash,dim; varying float vu;
        void main(){ float h=fract(vu*2.-t*sp); float a=base+pow(h,16.)*.85; if(dash>.5){ a*=step(.42,fract(vu*110.)); } gl_FragColor=vec4(col,a*(1.-dim*.7)); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    og.add(new THREE.LineLoop(lg, lm));
    orbitMats.push(lm);
    return { sector, color, radius, og, speed: 0.05 / (1 + si * 0.45) };
  });
  const BELT_R = orbits.length ? orbits[Math.min(beltAfter, orbits.length - 1)].radius + (GAP + BELT_GAP) / 2 : 9 + GAP * 2;
  const OUTER_R = orbits.length ? Math.max(orbits[orbits.length - 1].radius, BELT_R) : BELT_R;

  planets.forEach((tool, idx) => {
    const si = sectors.indexOf(universe.sector(tool.sectorId)!);
    const o = orbits[si];
    const siblings = universe.planetsIn(tool.sectorId);
    const k = siblings.indexOf(tool);
    const color = o.color;
    const kind = tool.status === "maintenance" ? 2 : tool.look.type === "rocky" ? 1 : 0;
    const r = SIZE[tool.look.size];
    const seed = tool.look.seed;
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        t: { value: 0 }, seed: { value: seed }, dim: { value: 0 }, hi: { value: 0 }, kind: { value: kind },
        c1: { value: lighten(color, 0.65) }, c2: { value: col(color) }, c3: { value: darken(color, 0.22) }, glow: { value: col(color) },
      },
      vertexShader: VERT,
      fragmentShader: PLANET_FRAG,
    });
    const holder = new THREE.Group();
    o.og.add(holder);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 64), mat);
    mesh.rotation.z = 0.25 + k * 0.1;
    holder.add(mesh);
    let atmo: Body["atmo"] = null;
    if (kind !== 2) {
      atmo = new THREE.Mesh(new THREE.SphereGeometry(r * 1.22, 48, 48), atmoMat(color));
      holder.add(atmo);
    }
    const hit = new THREE.Mesh(new THREE.SphereGeometry(r * 2.1, 12, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hit.userData.idx = idx;
    holder.add(hit);
    hitTargets.push(hit);
    const body: Body = {
      idx, tool, holder, mesh, mat, atmo, r, o,
      phase: (k / siblings.length) * TAU + si * 0.9,
      world: new THREE.Vector3(),
      dim: 0, hi: 0,
    };

    if (kind === 2) {
      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(r * 1.38, 1)),
        new THREE.LineBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      holder.add(wire);
      const drones = [0, 1, 2].map((d) => {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.12, 0.12),
          new THREE.MeshBasicMaterial({ color: d === 1 ? 0xf97316 : 0xfde047 })
        );
        holder.add(m);
        return m;
      });
      extras.push((t) => {
        wire.rotation.y = t * 0.25 + seed;
        wire.rotation.x = t * 0.12;
        drones.forEach((d, n) => {
          const a = t * (1.1 + n * 0.35) + n * 2.1, rr = r * (1.75 + n * 0.12);
          d.position.set(Math.cos(a) * rr, Math.sin(a * 1.3 + n) * r * 0.6, Math.sin(a) * rr);
          d.rotation.set(t * 2, t * 3, 0);
        });
      });
    } else if (tool.look.ring) {
      const rg = new THREE.Group();
      rg.rotation.x = -Math.PI / 2 + 0.5;
      rg.rotation.y = 0.2;
      holder.add(rg);
      const rc = lighten(color, 0.4);
      const ringMat = new THREE.ShaderMaterial({
        uniforms: { dim: { value: 0 }, rc: { value: rc } },
        vertexShader: `varying float vr; void main(){ vr=length(position.xy); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform float dim; uniform vec3 rc; varying float vr; void main(){ float s=.55+.45*sin(vr*38.);
          float e=smoothstep(${(r * 1.45).toFixed(2)},${(r * 1.6).toFixed(2)},vr)*smoothstep(${(r * 2.3).toFixed(2)},${(r * 2.05).toFixed(2)},vr);
          gl_FragColor=vec4(rc*s, .55*e*s*(1.-dim*.8)); }`,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      rg.add(new THREE.Mesh(new THREE.RingGeometry(r * 1.45, r * 2.3, 128), ringMat));
      body.ringMat = ringMat;
    }
    bodies.push(body);
  });

  /* -- asteroid belt + comet -- */
  if (orbits.length) {
    const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
    const BELT_N = 900, BELT_W = 1.3;
    const belt = new THREE.Group();
    system.add(belt);
    const rockGeo = new THREE.IcosahedronGeometry(1, 0).scale(1, 0.68, 0.84);
    const spin = new Float32Array(BELT_N * 2);
    const rockMat = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, dim: { value: 0 } },
      vertexShader: `attribute vec2 spin; uniform float t; varying vec3 vN; varying vec3 vW; varying float vS;
        vec3 tumble(vec3 p, vec2 a){ float c=cos(a.x), s=sin(a.x); p.yz=mat2(c,-s,s,c)*p.yz; c=cos(a.y); s=sin(a.y); p.xz=mat2(c,-s,s,c)*p.xz; return p; }
        void main(){ vec2 a=spin*(t+9.); mat4 m=modelMatrix*instanceMatrix; vec4 w=m*vec4(tumble(position,a),1.);
          vW=w.xyz; vN=normalize(mat3(m)*tumble(normal,a)); vS=fract(abs(spin.x)*17.); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float dim; varying vec3 vN; varying vec3 vW; varying float vS;
        void main(){ float L=clamp(dot(normalize(vN),normalize(-vW)),0.,1.);
          vec3 c=mix(vec3(.46,.42,.38),vec3(.42,.6,.58),vS)*(.07+L*1.05); gl_FragColor=vec4(c*(1.-dim*.6),1.); }`,
    });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, BELT_N);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
    for (let i = 0; i < BELT_N; i++) {
      const a = Math.random() * TAU, rr = BELT_R + gauss() * BELT_W;
      p.set(Math.cos(a) * rr, gauss() * 0.6, Math.sin(a) * rr);
      s.setScalar(0.03 + Math.pow(Math.random(), 5) * 0.16);
      q.setFromEuler(eu.set(Math.random() * TAU, Math.random() * TAU, 0));
      rocks.setMatrixAt(i, m4.compose(p, q, s));
      spin.set([(Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.6], i * 2);
    }
    rockGeo.setAttribute("spin", new THREE.InstancedBufferAttribute(spin, 2));
    rocks.frustumCulled = false;
    belt.add(rocks);

    const DUST_N = 3200, dp = new Float32Array(DUST_N * 3), ds = new Float32Array(DUST_N);
    for (let i = 0; i < DUST_N; i++) {
      const a = Math.random() * TAU, rr = BELT_R + gauss() * BELT_W * 1.4;
      dp.set([Math.cos(a) * rr, gauss() * 0.45, Math.sin(a) * rr], i * 3);
      ds[i] = 0.4 + Math.random() * 0.8;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dp, 3));
    dustGeo.setAttribute("size", new THREE.BufferAttribute(ds, 1));
    belt.add(new THREE.Points(dustGeo, new THREE.ShaderMaterial({
      uniforms: { pr: starMat.uniforms.pr, dim: rockMat.uniforms.dim },
      vertexShader: `attribute float size; uniform float pr; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*pr*(110./-mv.z); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float dim; void main(){ float a=smoothstep(.5,0.,length(gl_PointCoord-.5)); gl_FragColor=vec4(vec3(.7,.86,.82),a*.32*(1.-dim*.7)); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    })));

    const C_A = 30, C_E = 0.55, C_B = C_A * Math.sqrt(1 - C_E * C_E), TAIL_N = 160;
    const comet = new THREE.Group();
    comet.rotation.set(0.42, 0.9, -0.18);
    system.add(comet);
    const head = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow.material.map, color: 0xd8fff6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    head.scale.set(1.8, 1.8, 1);
    comet.add(head);
    const tf = new Float32Array(TAIL_N), tj = new Float32Array(TAIL_N * 3);
    for (let i = 0; i < TAIL_N; i++) {
      tf[i] = Math.pow(Math.random(), 1.6);
      tj.set([gauss(), gauss(), gauss()], i * 3);
    }
    const tailGeo = new THREE.BufferGeometry();
    tailGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(TAIL_N * 3), 3));
    tailGeo.setAttribute("f", new THREE.BufferAttribute(tf, 1));
    tailGeo.setAttribute("jit", new THREE.BufferAttribute(tj, 3));
    const tailMat = new THREE.ShaderMaterial({
      uniforms: { head: { value: new THREE.Vector3() }, dir: { value: new THREE.Vector3() }, len: { value: 6 }, pr: starMat.uniforms.pr, dim: rockMat.uniforms.dim },
      vertexShader: `attribute float f; attribute vec3 jit; uniform vec3 head, dir; uniform float len, pr; varying float vf;
        void main(){ vf=f; vec3 p=head+dir*f*len+jit*f*len*.09; vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=(1.-f*.7)*3.2*pr*(140./-mv.z); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float dim; varying float vf; void main(){ float a=smoothstep(.5,0.,length(gl_PointCoord-.5))*(1.-vf)*.55*(1.-dim*.7);
        gl_FragColor=vec4(mix(vec3(.85,1.,.96),vec3(.18,.95,.8),vf),a); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const tail = new THREE.Points(tailGeo, tailMat);
    tail.frustumCulled = false;
    comet.add(tail);

    extras.push((t) => {
      const dim = sunMat.uniforms.dim.value;
      belt.rotation.y = -orbitT * 0.01;
      rockMat.uniforms.t.value = t;
      rockMat.uniforms.dim.value = dim;
      const M = orbitT * 0.03 + 2;
      let E = M;
      for (let n = 0; n < 5; n++) E = M + C_E * Math.sin(E);
      head.position.set(C_A * (Math.cos(E) - C_E), 0, C_B * Math.sin(E));
      head.material.opacity = 1 - dim * 0.7;
      tailMat.uniforms.head.value.copy(head.position);
      tailMat.uniforms.dir.value.copy(head.position).normalize();
      tailMat.uniforms.len.value = 3 + 70 / head.position.length();
    });
  }

  /* -- labels -- */
  labelsRoot.innerHTML = bodies
    .map((b) => `<span class="map-label" data-label="${b.idx}" style="--sector:${b.o.color}">${esc(b.tool.name)}</span>`)
    .join("");
  const labelEls = Array.from(labelsRoot.querySelectorAll<HTMLElement>(".map-label"));

  /* -- post: bloom -- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.95, 0.6, 0.24);
  composer.addPass(bloom);

  /* -- camera rig -- */
  let w = 1, h = 1, wide = true, raf = 0, visible = true, last = performance.now(), time = 0, orbitT = 0;
  let hover = -1, focusIdx = -1, landed = -1, closeT = 0, openT = 0;
  const overviewDist = () => (wide ? 80 : 116) * Math.max(1, (OUTER_R + 1.9) / 30.5);
  const PITCH = (40 * Math.PI) / 180;
  const cam = { yaw: 0.6, pitch: PITCH, dist: 66, ox: 0, oy: 0, target: new THREE.Vector3() };
  const goal = { yaw: 0.6, pitch: PITCH, dist: 66, ox: 0, oy: 0, target: new THREE.Vector3() };
  const offsets = () =>
    landed >= 0
      ? wide
        ? { ox: -0.14, oy: 0 }
        : { ox: 0, oy: -0.2 }
      : wide
        ? { ox: 0.16, oy: 0 }
        : { ox: 0, oy: 0.15 };
  const clampDist = (d: number) => clamp(d, 6, overviewDist() * 1.6);

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    wide = w >= 1024;
    const pr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    bloom.resolution.set(w, h);
    starMat.uniforms.pr.value = pr;
    camera.aspect = w / h;
    if (landed < 0) {
      goal.dist = overviewDist();
      if (reduceMotion) cam.dist = goal.dist;
    }
    Object.assign(goal, offsets());
    schedule();
  };

  const applyCamera = () => {
    const cp = Math.cos(cam.pitch);
    camera.position.set(
      cam.target.x + cam.dist * cp * Math.sin(cam.yaw),
      cam.target.y + cam.dist * Math.sin(cam.pitch),
      cam.target.z + cam.dist * cp * Math.cos(cam.yaw)
    );
    camera.lookAt(cam.target);
    camera.setViewOffset(w, h, -cam.ox * w, -cam.oy * h, w, h);
    camera.updateProjectionMatrix();
  };

  const tmp = new THREE.Vector3();
  const updateLabels = () => {
    const focus = landed >= 0 ? landed : hover;
    bodies.forEach((b, i) => {
      const el = labelEls[i];
      tmp.copy(b.world);
      tmp.y += b.r * 1.6;
      tmp.project(camera);
      const behind = tmp.z > 1 || Math.abs(tmp.x) > 1.1 || Math.abs(tmp.y) > 1.1;
      const d = camera.position.distanceTo(b.world);
      const near = clamp((150 - d) / 90, 0, 1);
      const op = behind ? 0 : focus < 0 ? 0.35 + near * 0.6 : i === focus ? 1 : 0.18;
      el.style.opacity = op.toFixed(2);
      el.style.transform = `translate(${((tmp.x + 1) / 2) * w}px, ${((1 - tmp.y) / 2) * h}px) translate(-50%, -100%)`;
      el.classList.toggle("is-focus", i === focus);
    });
  };

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!reduceMotion) {
      time += dt;
      if (landed < 0 && hover < 0) orbitT += dt;
      if (!dragging && landed < 0) goal.yaw += dt * 0.035;
    }
    bodies.forEach((b) => {
      const a = b.phase + orbitT * b.o.speed;
      b.holder.position.set(Math.cos(a) * b.o.radius, 0, Math.sin(a) * b.o.radius);
      b.mesh.rotation.y = time * 0.18 + b.idx;
      b.holder.updateMatrixWorld();
      b.holder.getWorldPosition(b.world);
    });
    if (landed >= 0) goal.target.copy(bodies[landed].world);
    const k = reduceMotion ? 1 : 1 - Math.pow(0.0025, dt);
    cam.yaw += angDiff(goal.yaw, cam.yaw) * k;
    cam.pitch += (goal.pitch - cam.pitch) * k;
    cam.dist += (goal.dist - cam.dist) * k;
    cam.ox += (goal.ox - cam.ox) * k;
    cam.oy += (goal.oy - cam.oy) * k;
    cam.target.lerp(goal.target, k);
    let warpK = 0;
    if (warp) {
      const { p, k: wk } = warpIntensity(now);
      warpK = wk;
      const len = 0.4 + wk * 26, speed = 40 + wk * 260;
      warpSeed.forEach((s, i) => {
        s.z += speed * s.v * dt;
        if (s.z > -1) s.z -= WARP_DEPTH;
        warpPos.set([s.x, s.y, s.z, s.x, s.y, s.z - len * s.v], i * 6);
      });
      warpGeo.attributes.position.needsUpdate = true;
      warpMat.opacity = wk;
      if (p >= 1) endWarp();
    }
    bloom.strength = 0.95 + warpK * 0.9;
    applyCamera();

    const focus = landed >= 0 ? landed : hover;
    const ek = reduceMotion ? 1 : 1 - Math.pow(0.002, dt);
    bodies.forEach((b, i) => {
      b.dim += ((focus >= 0 && i !== focus ? 1 : 0) - b.dim) * ek;
      b.hi += ((i === focus ? 1 : 0) - b.hi) * ek;
      b.mat.uniforms.t.value = time;
      b.mat.uniforms.dim.value = b.dim;
      b.mat.uniforms.hi.value = b.hi;
      if (b.atmo) {
        b.atmo.material.uniforms.dim.value = b.dim;
        b.atmo.material.uniforms.hi.value = b.hi;
      }
      if (b.ringMat) b.ringMat.uniforms.dim.value = b.dim;
    });
    const sunDim = focus >= 0 ? 0.6 : 0;
    sunMat.uniforms.t.value = time;
    sunMat.uniforms.dim.value += (sunDim - sunMat.uniforms.dim.value) * ek;
    sunMat.uniforms.hi.value += ((hover === -2 ? 1 : 0) - sunMat.uniforms.hi.value) * ek;
    orbitMats.forEach((m) => {
      m.uniforms.t.value = time;
      m.uniforms.dim.value = sunMat.uniforms.dim.value;
    });
    starMat.uniforms.t.value = time;
    (rays.material as THREE.SpriteMaterial).rotation = time * 0.02;
    (rays2.material as THREE.SpriteMaterial).rotation = -time * 0.014;
    sky.rotation.y = time * 0.004;
    extras.forEach((fn) => fn(time));

    composer.render();
    updateLabels();
    schedule();
  };
  function schedule() {
    if (raf || !visible || document.hidden) return;
    if (reduceMotion && !dragging && settled()) return;
    raf = requestAnimationFrame(frame);
  }
  let settleFrames = 0;
  const settled = () => {
    const s =
      Math.abs(angDiff(goal.yaw, cam.yaw)) < 1e-4 &&
      Math.abs(goal.dist - cam.dist) < 1e-3 &&
      cam.target.distanceTo(goal.target) < 1e-3;
    settleFrames = s ? settleFrames + 1 : 0;
    return settleFrames > 2;
  };
  const kick = () => {
    settleFrames = 0;
    schedule();
  };

  /* -- picking -- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pick = (x: number, y: number) => {
    ndc.set((x / w) * 2 - 1, -(y / h) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(hitTargets, false);
    return hits.length ? (hits[0].object.userData.idx as number) : -1;
  };
  const setHover = (i: number) => {
    if (i === hover) return;
    hover = i;
    canvas.classList.toggle("is-hover", i !== -1);
    kick();
  };

  /* -- landing card -- */
  const fillCard = (t: UniversePlanet) => {
    const sec = universe.sector(t.sectorId)!;
    card.style.setProperty("--sector", sec.color);
    card.querySelector("#pc-sector")!.textContent = `${sec.name}星区${sec.en ? ` · ${sec.en}` : ""}`;
    card.querySelector("#pc-name")!.textContent = t.name;
    card.querySelector("#pc-desc")!.textContent = t.desc;
    card.querySelector("#pc-status")!.innerHTML = `<span class="status" data-status="${t.status}">${universe.statusText(t)}</span>`;
    const sampleEl = card.querySelector("#pc-sample") as HTMLElement;
    sampleEl.hidden = !t.sample;
    pcNote.hidden = true;
    if (t.url) {
      pcGo.href = t.url;
      pcGo.target = "_blank";
      pcGo.rel = "noopener noreferrer";
      delete pcGo.dataset.unset;
    } else {
      pcGo.href = "#tools";
      pcGo.removeAttribute("target");
      pcGo.dataset.unset = t.sample ? "这是示例星球，真实链接尚未配置。" : "这颗星球的链接尚未配置。";
    }
    pcGo.setAttribute("aria-label", `前往${t.name}`);
  };
  const faceYaw = (v: THREE.Vector3) => Math.atan2(v.x, v.z);

  const land = (i: number, focusCard = true) => {
    if (!bodies.length) return;
    const b = bodies[(i + bodies.length) % bodies.length];
    landed = focusIdx = b.idx;
    goal.yaw = cam.yaw;
    goal.dist = b.r * (wide ? 9 : 11);
    Object.assign(goal, offsets());
    clearTimeout(closeT);
    clearTimeout(openT);
    hero.classList.add("is-landed");
    live.textContent = `正在跃迁至 ${b.tool.name}…`;
    startWarp(b.o.color);
    const open = () => {
      if (landed !== b.idx) return;
      fillCard(b.tool);
      card.hidden = false;
      requestAnimationFrame(() => card.classList.add("is-open"));
      live.textContent = `已降落：${b.tool.name}，${b.o.sector.name}星区，${universe.statusText(b.tool)}`;
      if (focusCard) pcGo.focus({ preventScroll: true });
    };
    if (warp) {
      card.classList.remove("is-open");
      openT = window.setTimeout(open, WARP_MS * 0.78);
    } else open();
    kick();
  };
  const overview = () => {
    goal.target.set(0, 0, 0);
    goal.dist = overviewDist();
  };
  const unland = (focusCanvas: boolean) => {
    if (landed < 0) return;
    landed = -1;
    clearTimeout(openT);
    if (warp) endWarp();
    overview();
    Object.assign(goal, offsets());
    card.classList.remove("is-open");
    hero.classList.remove("is-landed");
    closeT = window.setTimeout(() => {
      if (landed < 0) card.hidden = true;
    }, reduceMotion ? 0 : 240);
    live.textContent = "已返回星图";
    if (focusCanvas) canvas.focus({ preventScroll: true });
    kick();
  };

  /* -- input -- */
  let dragging = false, moved = 0;
  let lastPt: { x: number; y: number } | null = null;
  let pinch0 = 0, dist0 = 0;
  const pts = new Map<number, { x: number; y: number }>();
  const local = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  canvas.addEventListener("pointerdown", (e) => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pinch0 = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      dist0 = goal.dist;
    }
    dragging = true;
    moved = 0;
    lastPt = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) {
      const l = local(e);
      setHover(pick(l.x, l.y));
      return;
    }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      goal.dist = clampDist(dist0 * (pinch0 / (Math.hypot(a.x - b.x, a.y - b.y) || 1)));
      moved += 10;
      kick();
      return;
    }
    const dx = e.clientX - lastPt!.x, dy = e.clientY - lastPt!.y;
    lastPt = { x: e.clientX, y: e.clientY };
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved < 6) return;
    if (landed >= 0) unland(false);
    canvas.classList.add("is-dragging");
    goal.yaw -= dx * 0.005;
    cam.yaw = goal.yaw;
    kick();
  });
  const endDrag = (e: PointerEvent, click: boolean) => {
    pts.delete(e.pointerId);
    if (pts.size) return;
    dragging = false;
    canvas.classList.remove("is-dragging");
    if (!click || moved >= 6) return;
    const l = local(e);
    const i = pick(l.x, l.y);
    if (i >= 0) land(i, e.pointerType !== "mouse");
    else if (i === -2) {
      unland(false);
      overview();
      kick();
    } else unland(false);
  };
  canvas.addEventListener("pointerup", (e) => endDrag(e, true));
  canvas.addEventListener("pointercancel", (e) => endDrag(e, false));
  canvas.addEventListener("pointerleave", () => {
    if (!dragging) setHover(-1);
  });

  const preview = (i: number) => {
    if (!bodies.length) return;
    const b = bodies[(i + bodies.length) % bodies.length];
    focusIdx = b.idx;
    hover = b.idx;
    goal.yaw = cam.yaw + angDiff(faceYaw(b.world), cam.yaw);
    live.textContent = `${b.tool.name}，${b.o.sector.name}星区，${universe.statusText(b.tool)}。回车降落`;
    kick();
  };
  canvas.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const dir = e.key === "ArrowRight" ? 1 : -1;
      const from = landed >= 0 ? landed : focusIdx < 0 ? (dir > 0 ? -1 : 0) : focusIdx;
      if (landed >= 0) land(from + dir, false);
      else preview(from + dir);
    } else if ((e.key === "Enter" || e.key === " ") && landed < 0) {
      e.preventDefault();
      land(focusIdx < 0 ? 0 : focusIdx);
    } else if (e.key === "Escape") {
      unland(true);
    }
  });
  canvas.addEventListener("focus", () => {
    if (focusIdx < 0) preview(0);
  });
  canvas.addEventListener("blur", () => {
    if (landed < 0) setHover(-1);
  });
  card.addEventListener("keydown", (e) => {
    if (e.key === "Escape") unland(true);
  });
  card.querySelector("#pc-close")?.addEventListener("click", () => unland(true));
  card.querySelector("#pc-prev")?.addEventListener("click", () => land(landed - 1, false));
  card.querySelector("#pc-next")?.addEventListener("click", () => land(landed + 1, false));
  pcGo.addEventListener("click", (e) => {
    if (!pcGo.dataset.unset) return;
    e.preventDefault();
    pcNote.textContent = pcGo.dataset.unset;
    pcNote.hidden = false;
  });

  document.querySelectorAll<HTMLElement>(".map-hint, #map-legend").forEach((el) => {
    el.hidden = orbits.length === 0;
  });
  legend.innerHTML = orbits
    .map((o) => {
      const { id, name } = o.sector;
      const n = universe.planetsIn(id).length;
      return `<li><button class="legend-btn" type="button" data-sector="${esc(id)}" style="--sector:${o.color}" aria-label="${esc(name)}星区，${n} 颗星球，飞往该星区"><span class="dot"></span>${esc(name)}<span class="n">${n}</span></button></li>`;
    })
    .join("");
  legend.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>("[data-sector]");
    if (!btn) return;
    const list = bodies.filter((b) => b.tool.sectorId === btn.dataset.sector);
    if (!list.length) return;
    unland(false);
    const c = new THREE.Vector3();
    list.forEach((b) => c.add(b.world));
    c.divideScalar(list.length);
    goal.target.copy(c).multiplyScalar(0.6);
    goal.yaw = cam.yaw + angDiff(faceYaw(c), cam.yaw);
    goal.dist = list[0].o.radius * 1.7 + 14;
    live.textContent = `正在飞往${list[0].o.sector.name}星区`;
    kick();
  });

  let resizeT = 0;
  const onResize = () => {
    clearTimeout(resizeT);
    resizeT = window.setTimeout(() => {
      resize();
      kick();
    }, 120);
  };
  window.addEventListener("resize", onResize);
  const onVis = () => {
    last = performance.now();
    kick();
  };
  document.addEventListener("visibilitychange", onVis);
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    fallback();
  });
  let io: IntersectionObserver | null = null;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        last = performance.now();
        kick();
      },
      { threshold: 0 }
    );
    io.observe(hero);
  }
  cam.dist = goal.dist = overviewDist();
  resize();
  Object.assign(cam, offsets());
  kick();

  return {
    locate: (id) => {
      const i = planets.indexOf(universe.planet(id)!);
      if (i >= 0) land(i);
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVis);
      io?.disconnect();
      renderer.dispose();
      composer.dispose();
    },
  };
}
