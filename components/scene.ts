import * as T from "three";
import { maakWarmte } from "./warmte";
import { maakOnderwater, type Poetser } from "./onderwater";
import { EIND } from "./stops";
import { maakVergelijk } from "./vergelijk";
import { maakDruppel } from "./druppel";
import { maakKijkers } from "./kijkers";
import { FOTO, kader as kaderFoto, maakTafel, TAFEL_Y } from "./tafel";
import { maakBodem, type Werk } from "./bodem";
import { rechtModel, rechtMuur } from "./muur";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { DIEREN, maakDieren, maakRegen, meetRand, type Dier } from "./leven";
import { HOEK, maakKringloop } from "./kringloop";
import { maakSchets } from "./schets";
import { maakBladval } from "./bladval";
import { maakWoorden } from "./woorden";
import { maakPlanten } from "./planten";
import { maakOnderkant } from "./onderkant";

/** Maat: de schijf heeft straal 1, het maaiveld ligt op y = 0, alles onder de grond heeft een negatieve y. */
export type Scene = {
  /** Waar het tekenvlak (vijf bij vijf keer de straal, gedraaid zoals de Ø) op de tafel ligt: vier hoeken in schermpunten. */
  opening(): [number, number][];
  /** Geeft terug hoe donker de lucht is door de regen (0 tot 1). */
  stap(p: number, dt: number, rondje?: number, nabij?: number, vel?: number, beurt?: number, buiten?: number, verhaal?: number): number;
  sleep(dx: number, dy: number): void;
  wijs(x: number, y: number): void;
  maat(): void;
  /** Eén bui van ongeveer tien seconden, of met `blijf` regen tot `droog()`. Bij aankomst op de regenplek valt er vanzelf een bui. */
  regen(blijf?: boolean): void;
  droog(): void;
  /** Laat onder de grond zien wie er aan het werk is. */
  werk(w: Werk | null): void;
  /** Wie er meehelpt om het vijverwater helder te maken. */
  poets(w: ReadonlySet<Poetser>): void;
  /** Waar de vensters in de strook staan (schermpunten, van boven); 1 = bloem, 2 = tak. */
  vensters(l: { n: number; x: number; y: number; b: number; h: number }[]): void;
  /** 0 = tegels, 1 = kunstgras, 2 = GRØNN. */
  /** Waar de schijf nu op het scherm ligt: midden en straal in px. Daar komen de foto's van kaal, half en vol overheen. */
  schijf(): { x: number; y: number; r: number };
  /** Telefoon: de hoogte (in px) waar het midden van de schijf moet hangen, of null. */
  midden(y: number | null, ruim?: number): void;
  vergelijk(n: number): void;
  /** Camera naar een dier, of terug met null. */
  volg(dier: Dier | null): void;
  /** Welk dier zit er onder deze plek op het scherm? */
  raak(x: number, y: number): Dier | null;
  /** Plek van het gekozen dier op het scherm, van -1 tot 1. */
  waar(): { x: number; y: number; sterk: number } | null;
  weg(): void;
};

const klem = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const vlak = (a: number, b: number, v: number) => { const t = klem((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const BODEM = -0.34; // onderkant van de schijf

const RUIS = "float ruis(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 a=fract(sin(vec4(dot(i,vec3(1.,57.,113.)),dot(i+vec3(1.,0.,0.),vec3(1.,57.,113.)),dot(i+vec3(0.,1.,0.),vec3(1.,57.,113.)),dot(i+vec3(1.,1.,0.),vec3(1.,57.,113.))))*43758.5),b=fract(sin(vec4(dot(i+vec3(0.,0.,1.),vec3(1.,57.,113.)),dot(i+vec3(1.,0.,1.),vec3(1.,57.,113.)),dot(i+vec3(0.,1.,1.),vec3(1.,57.,113.)),dot(i+1.,vec3(1.,57.,113.))))*43758.5);vec4 c=mix(a,b,f.z);vec2 d=mix(c.xy,c.zw,f.y);return mix(d.x,d.y,f.x);}";

/** Kringen van regendruppels op de vijver. */
const RINGEN = `uniform vec3 raak;float hh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
vec2 ringen(vec2 q,float t){vec2 c=floor(q),f=fract(q)-.5;float s=hh(c),b=t+s,a=fract(b);f-=(vec2(hh(c+floor(b)),hh(c+floor(b)+7.))-.5)*.45;float d=length(f),e=d-a*.4;return f/max(d,.02)*sin(e*70.)*smoothstep(.07,0.,abs(e))*(1.-a);}\n`;

/** Vast toeval: elke bezoeker ziet dezelfde wortels. */
function toeval(zaad: number) {
  let s = zaad;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Rimpels op het water; `nat` zegt hoeveel van het oppervlak water is. */
const GOLVEN = `{vec2 q=vW.xz*26.;vec2 n=vec2(sin(q.x*1.1+q.y*.6+tijd*1.1)+.6*sin(q.x*2.3-q.y*1.7-tijd*1.6),cos(q.y*1.2-q.x*.5+tijd*.9)+.6*sin(q.y*2.6+q.x*1.4+tijd*1.4));
            n+=(ringen(vW.xz*7.,klok*1.3)+ringen(vW.xz*10.+4.7,klok*1.7))*9.*regen;vec2 hv=vW.xz-raak.xy;float hd=length(hv);n+=hv/max(hd,.01)*sin(hd*62.-tijd*8.)*exp(-hd*7.)*9.*raak.z;vec3 wn=normalize(vec3(n.x*.022,1.,n.y*.022));normal=normalize(mix(normal,normalize((viewMatrix*vec4(wn,0.)).xyz),nat));}`;
/** Boven 1 komt de tuin terug: regen en daarna de dieren. */

/** Camerastanden: scroll, plek van de camera, waar hij naar kijkt. */
const BAAN: [number, [number, number, number], [number, number, number]][] = [
  [0, [0, 2.35, 5.3], [0, 0.34, 0]],
  [0.2, [0.05, 1.75, 4.15], [0.02, 0.08, 0]],
  // de schijf blijft altijd in beeld: de wortels groeien eronderuit terwijl de camera zakt
  [0.34, [0.35, 0.95, 4.1], [0, -0.1, 0]],
  [0.46, [0.25, 0.5, 4.3], [0, -0.34, 0]],
  [0.6, [-0.25, 0.2, 4.5], [0, -0.5, 0]],
  [0.8, [-0.35, 0.05, 4.5], [0, -0.55, 0]],
  [1, [0.3, 0.05, 4.4], [0, -0.55, 0]],
  [1.12, [0.2, 0.35, 4.2], [0, -0.3, 0]],
  [1.24, [0.25, 0.62, 3.95], [0.02, 0.06, 0]],
  [1.4, [0.1, 0.72, 3.85], [0.02, 0.07, 0]],
  [1.52, [0, 1.5, 4.2], [0.02, 0.1, 0]],
  [1.62, [0, 1.75, 4.45], [0.02, 0.06, 0]],
  [1.78, [0, 1.95, 4.3], [0.02, 0.08, 0]],
  [1.92, [0, 1.9, 4.1], [0.02, 0.08, 0]],
  [2.12, [0, 1.8, 4.2], [0, 0.1, 0]],
  [2.4, [0, 1.5, 4.4], [0, 0.2, 0]],
  [3.0, [0, 1.6, 4.4], [0, 0.1, 0]],
  [3.82, [0, 1.5, 4.4], [0, 0.1, 0]],
  [4.54, [0, 1.8, 4.4], [0, 0.04, 0]],
  [5.06, [0, 1.95, 4.4], [0, 0.04, 0]],
  [EIND, [0, 1.6, 4.3], [0, 0.08, 0]],
];

/** Waar het warme licht achter de schijf staat: plek in de scroll, opzij, omhoog (delen van het scherm) en sterkte. */
const GLOED: [number, number, number, number][] = [[0.4, -0.7, -0.6, 0.9], [0.7, 0.65, -0.6, 0.8], [0.95, 0, -0.7, 0.9], [1.3, 0, 0.7, 0.2], [1.62, -0.7, -0.55, 1], [1.92, 0.7, -0.5, 0.9], [2.5, 0.45, 0.35, 0.95], [2.9, -0.7, 0.3, 0.9], [3.3, 0.55, 0.45, 1], [3.7, -0.65, -0.5, 1], [4.54, -0.7, 0.5, 1.1], [4.65, 0, 0.75, 1], [5.06, -0.7, 0.6, 0.8], [EIND, 0, 0.7, 1.15]];

/** De schijf speelt met de ruimte: per plek in de scroll verschuiving (delen van het scherm), formaat, draaiing en extra kijkhoogte.
    Gemaakt voor een breed scherm; op een telefoon blijft hij in het midden en telt een deel mee. */
const REGIE: [number, number, number, number, number, number][] = [
  // plek, opzij, omlaag, formaat, draaiing, hoogte
  [0.2, 0, 0, 1, 0, 0], [0.36, 0.02, 0, 1.12, -0.5, 0.16],
  [0.5, 0.06, 0.07, 1.3, -0.3, 0], [0.7, -0.06, 0.07, 1.3, 0.35, 0.03], [0.86, 0.12, 0.03, 1.25, 0.05, 0], [0.98, 0.12, 0.03, 1.25, -0.3, 0], [1.13, 0, 0.05, 1.05, -0.9, 0.1],
  [1.3, 0, 0.06, 1.12, -0.4, 0.02], [1.46, 0, 0.04, 1.1, 0.5, 0.2], [1.62, 0.13, 0.04, 1.42, 0.2, 0.06], [1.92, 0, 0.04, 1.35, -0.35, 0.14],
  [2.2, 0, 0.04, 1.2, 0, 0.1], [2.42, 0, 0.04, 1.8, 0.05, 0.2], [3.0, 0, 0.03, 1.2, -1, 0.05], [3.75, 0, 0.03, 1.1, -5.4, 0.1],
  [4.54, 0.12, 0.02, 1.12, -5.6, 0.12], [4.65, -0.12, 0.02, 1.42, -5.75, 0.42], [5.06, 0, 0.07, 1.1, -6.6, 0.06], [5.265, 0, 0, 0.92, -6.4, 0.16], [EIND, 0, 0.3, 1.36, -6.65, 0.02],
];

export function maakScene(canvas: HTMLCanvasElement, opties: { licht: boolean; rustig: boolean; model: string; letters: HTMLElement; voortgang: (deel: number) => void; klaar: () => void; fout: () => void; weer: (regent: boolean) => void }): Scene {
  const { licht, rustig } = opties, kader = (a: number) => kaderFoto(a), rnd = toeval(7);
  const r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  r.toneMapping = T.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.08;
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.05, 40);
  const pm = new T.PMREMGenerator(r);
  // Buitenlucht: zacht licht van boven, een heldere plek van de zon en een aardse weerkaatsing van onder
  const hemel = new T.Scene(), bol = new T.Mesh(new T.SphereGeometry(10, 32, 24), new T.ShaderMaterial({
    side: T.BackSide, vertexShader: "varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec3 v;void main(){vec3 d=normalize(v);vec3 c=mix(vec3(.92,.95,1.),vec3(.55,.68,.9),smoothstep(0.,.9,d.y));c=mix(vec3(.30,.26,.21),c,smoothstep(-.12,.08,d.y));float z=max(0.,dot(d,normalize(vec3(-2.4,4.,2.6))));c+=vec3(1.,.9,.74)*(pow(z,6.)*.8+pow(z,90.)*7.);gl_FragColor=vec4(c,1.);}",
  }));
  hemel.add(bol); sc.environment = pm.fromScene(hemel, 0.01).texture; bol.geometry.dispose(); bol.material.dispose();
  const alles: { dispose(): void }[] = [r, pm, sc.environment];

  /* Achtergrond: mist boven de grond, bijna zwarte aarde eronder */
  const lucht = new T.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { d: { value: 0 }, a: { value: 1 }, g: { value: 0 }, gl: { value: new T.Vector3(-0.7, -0.5, 0) }, tijd: { value: 0 } },
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}",
    fragmentShader: `varying vec2 v;uniform float d,a,g,tijd;uniform vec3 gl;${RUIS}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      void main(){vec2 q=(v-.5)*vec2(a,1.);
        vec3 m=mix(vec3(.957,.953,.937),vec3(.905,.897,.875),smoothstep(-.75,.8,q.x-q.y*.45));
        float k=smoothstep(0.,1.,d*2.1-v.y*1.1);
        if(k<.99){ // op de lichte achtergrond bewegen bladschaduwen
        vec2 b=vec2(q.x*.8+q.y*.6,q.y*.8-q.x*.6)*vec2(2.6,7.)+vec2(sin(tijd*.31),cos(tijd*.23))*.16;float s=smoothstep(.42,.74,ruis(vec3(b,tijd*.06))*.6+ruis(vec3(b*2.3+4.,2.+tijd*.09))*.4)*smoothstep(-.5,.75,q.x+q.y*.5);m*=mix(vec3(1.),vec3(.86,.845,.815),s);}
        vec3 o=mix(vec3(.112,.104,.098),vec3(.062,.059,.057),smoothstep(0.,.95,length(q)));
        vec2 e=(q-gl.xy*vec2(a,1.)*.72);o+=vec3(.40,.185,.075)*exp(-dot(e,e)*mix(6.,2.6,smoothstep(.5,1.3,a)))*gl.z*mix(.8,1.,smoothstep(.5,1.3,a));
        o=mix(o,mix(vec3(.185,.19,.196),vec3(.082,.084,.09),smoothstep(-.6,.8,q.x-q.y*.6)),g*.85);
        gl_FragColor=vec4(mix(m,o,k)+(h(gl_FragCoord.xy)-.5)/170.,1.);}`,
  });
  const achter = new T.Mesh(new T.PlaneGeometry(2, 2), lucht);
  achter.frustumCulled = false; achter.renderOrder = -10; sc.add(achter);
  alles.push(lucht, achter.geometry);
  const woorden = maakWoorden(licht); sc.add(woorden.vlak); alles.push({ dispose: woorden.weg });

  const zon = new T.DirectionalLight("#fff4e2", 2.3); zon.position.set(-2.4, 4, 2.6); sc.add(zon);
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; zon.castShadow = true; zon.shadow.mapSize.setScalar(licht ? 1024 : 2048); zon.shadow.radius = 4; zon.shadow.bias = -0.0006; zon.shadow.normalBias = 0.006;
  Object.assign(zon.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 9 });
  const lamp = new T.PointLight("#ffd3a6", 0, 6, 1.6); sc.add(lamp);
  const gloed = new T.PointLight("#ffd9a0", 0, 5, 1.8); gloed.position.set(0, -2.6, 0.2); sc.add(gloed);

  const uni = { groei: { value: 0 }, tijd: { value: 0 }, wek: { value: 0 }, sp: { value: Array.from({ length: 10 }, () => new T.Vector3(9, 9, 0)) }, asp: { value: 1 }, breed: { value: 1 }, fel: { value: 1 } };
  const weer = { regen: { value: 0 }, vocht: { value: 0 }, klok: { value: 0 } };
  let bui = -1, gezakt = 0, blijf = false, gehad = false, regent = false, stond = 0, vooraf = 0, regen: ReturnType<typeof maakRegen> | null = null, dieren: ReturnType<typeof maakDieren> | null = null, kring: ReturnType<typeof maakKringloop> | null = null, gekozen: Dier | null = null, dichtbij = 0, leven = 0;
  let laatst = 9;
  const muis = new T.Vector2(), lijn = new T.Raycaster();
  const doelDier = new T.Vector3(), tv = new T.Vector3();
  const groen: T.MeshStandardMaterial[] = [];
  let flora: T.Group | null = null, geladen = 0, opkomst = -1, rust = 9;
  let gehaald = 0;
  const binnen = () => { opties.voortgang(Math.min(1, gehaald * 0.85 + (geladen + 1) * 0.075)); if (++geladen === 2) void warmOp(); }; // model en tafel zijn er allebei
  /** Zet alles alvast klaar achter het laadscherm (ook regen, dieren en bodem), zodat het scrollen later niet hapert. */
  let weggegooid = false;
  const warmOp = async () => {
    await woorden.klaar;
    try { await Promise.race([r.compileAsync(sc, cam), new Promise((k) => setTimeout(k, 6000))]); } catch { /* dan bij de eerste keer tekenen */ }
    if (weggegooid) return;
    const was: [T.Object3D, boolean, boolean][] = []; sc.traverse((o) => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    r.setScissorTest(true); r.setScissor(0, 0, 1, 1); r.shadowMap.needsUpdate = true;
    await schets.klaar; schets.maat(B, H);
    try { r.render(sc, cam); warmte.teken(r, 0.01, 0.5, 0.5, null, 0, 1); schets.teken(r, 0.001, 0.01, 0, 0, true, 1, 0); vijver.stap(0, 0.01, 0, 0, 0, 1, 100); druppel.vul(r, vijver.sc, vijver.cam, 0, 0, 0, 2, 2, 2, false); for (const kk of kijkers.lijst) { kk.stap(0.01, 0, 0, 0, true); druppel.venster(r, kk.sc, kk.cam, 0, 0, 2, 2); } } finally { r.setScissorTest(false); for (const [o, v, f] of was) { o.visible = v; o.frustumCulled = f; } }
    opkomst = -0.62; klok = 0; schaduwLicht = -1; maat(); opties.klaar();
  };
  const tafel = maakTafel({ ruis: RUIS, tijd: uni.tijd, letters: opties.letters, klaar: binnen });
  let klok = -1;
  sc.add(tafel.groep); alles.push({ dispose: tafel.weg });
  const snede = new T.Plane(new T.Vector3(0, 1, 0), 100); r.clippingPlanes = [snede]; // bij de opening rijst de tuin uit het papier
  const hand = { ro: { value: new T.Vector3() }, rd: { value: new T.Vector3(0, -1, 0) }, streel: { value: 0 } }, raak = { value: new T.Vector3(9, 9, 0) };
  let zaad = 7; // eigen toeval, zodat de tuin erboven niet verandert
  const vijver = maakOnderwater({ rnd: () => (zaad = (zaad * 16807) % 2147483647) / 2147483647, licht, rustig, env: sc.environment }); alles.push({ dispose: vijver.weg });
  const kijkers = maakKijkers({ rnd: toeval(23), licht, rustig, env: sc.environment }), druppel = maakDruppel(); alles.push({ dispose: kijkers.weg }, { dispose: druppel.weg });
  const BRON = [0.3, -0.03, 0.45]; // de vijver, waar de druppel vandaan komt
  const schets = maakSchets(licht, rustig), bladval = maakBladval(toeval(41), licht); alles.push({ dispose: schets.weg }, { dispose: bladval.weg }); sc.add(bladval.mesh, cam);
  let ruiten: { n: number; x: number; y: number; b: number; h: number }[] = [];
  const warmte = maakWarmte(), glas = { x: 0.65, y: 0.5, r: 0 }; alles.push({ dispose: warmte.weg });
  const wind = { value: rustig ? 0 : 1 };

  /* De tuin */
  const tuin = new T.Group(); sc.add(tuin);
  const echt = new T.Group(); tuin.add(echt); // de GRØNN-tuin; tegels en kunstgras liggen ernaast in dezelfde schijf
  const ander = maakVergelijk(toeval(5), licht); tuin.add(ander.tegels, ander.mat); ander.tegels.scale.setScalar(1.1); ander.mat.scale.setScalar(1.1); ander.tegels.visible = ander.mat.visible = false; alles.push({ dispose: ander.weg });
  const onderkant = maakOnderkant(licht, RUIS); echt.add(onderkant.groep); alles.push({ dispose: onderkant.weg }); let omslag = 0; const slag = new T.Quaternion(), dwars = new T.Vector3(), as_ = new T.Vector3();
  const vlakUni = { value: 0 }; let tuinWeg = false, proefScherp = 0, scherpKlaar = false;
  let mik: number | null = null, mikY = -1, mikW = 0, mikR = 999, mikZ = 1;
  let soort = 0, ligt = 2, wordt = 2, keer = -1;
  const schaduw = new T.Mesh(new T.PlaneGeometry(4.4, 3.4), new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { s: { value: 1 } },
    vertexShader: "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec2 v;uniform float s;void main(){gl_FragColor=vec4(.24,.29,.36,smoothstep(1.,.05,length(v))*.42*s);}",
  }));
  schaduw.rotation.x = -Math.PI / 2; schaduw.position.set(0.35, -0.95, 0.1); sc.add(schaduw);
  alles.push(schaduw.geometry, schaduw.material as T.Material);
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(opties.model, (g) => {
    const punten: Record<string, T.Vector3[]> = { blad: [], planten: [], water: [] }, wereld = new T.Group(), buiten: T.Object3D[] = [];
    wereld.scale.setScalar(2.175); wereld.rotation.y = -Math.PI / 2; wereld.position.y = 0.2; wereld.updateMatrix();
    g.scene.updateMatrixWorld(true); const terug = wereld.matrix.clone().invert(); // van scène naar model
    g.scene.traverse((o) => {
      const naam = o.name in punten ? o.name : (o.parent?.name ?? ""), q = o as T.Mesh;
      if ((o as T.Points).isPoints) { const a = q.geometry.attributes.position; for (let k = 0; k < a.count; k++) punten[naam]?.push(new T.Vector3().fromBufferAttribute(a, k).applyMatrix4(o.matrixWorld)); punten[naam]?.forEach((v) => rechtMuur(v.applyMatrix4(wereld.matrix)).applyMatrix4(terug)); buiten.push(o); q.geometry.dispose(); return; }
      if (!q.isMesh) return;
      rechtModel(q.geometry, new T.Matrix4().multiplyMatrices(wereld.matrix, o.matrixWorld));
      const m = q.material as T.MeshStandardMaterial; alles.push(q.geometry, m); if (m.map) { m.map.anisotropy = 8; alles.push(m.map); } if (m.normalMap) alles.push(m.normalMap);
      q.castShadow = q.receiveShadow = true; m.envMapIntensity = 0.9;
      const naarS = { value: new T.Matrix4().multiplyMatrices(wereld.matrix, o.matrixWorld) };
      m.onBeforeCompile = (h) => { // het blauwe deel van de kleurenkaart is water: donker, glad en in beweging
        h.uniforms.tijd = uni.tijd; h.uniforms.regen = weer.regen; h.uniforms.vocht = weer.vocht; h.uniforms.klok = weer.klok; h.uniforms.raak = raak; h.uniforms.plat = vlakUni; h.uniforms.nS = naarS;
        // van onderen gezien trekt de muur zich terug binnen de ronde rand, anders steken er losse blokken uit
        h.vertexShader = "varying vec3 vW,vWN;uniform float plat;uniform mat4 nS;\n" + h.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nif(plat>0.){vec3 s=(nS*vec4(transformed,1.)).xyz,n=s;n.xz*=mix(1.,min(1.,.95/max(length(s.xz),.01)),plat);transformed+=inverse(mat3(nS))*(n-s);}\nvW=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);");
        h.fragmentShader = "varying vec3 vW,vWN;uniform float tijd,regen,vocht,klok;float nat;\n" + RINGEN + h.fragmentShader
          .replace("#include <map_fragment>", "#include <map_fragment>\nnat=smoothstep(.012,.05,diffuseColor.b-diffuseColor.r)*smoothstep(.75,.95,vWN.y);diffuseColor.rgb*=1.-.3*vocht;diffuseColor.rgb=mix(diffuseColor.rgb*1.06,vec3(.018,.040,.034)+diffuseColor.rgb*.10,nat);")
          .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.42,vocht),.05,nat);")
          .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + GOLVEN);
      };
    });
    buiten.forEach((o) => o.removeFromParent());
    const pl = maakPlanten(punten as { blad: T.Vector3[]; planten: T.Vector3[]; water: T.Vector3[] }, rnd, licht, { tijd: uni.tijd, wind, hand }); alles.push({ dispose: pl.weg }); flora = pl.groep; flora.traverse((o) => { const m = (o as T.Mesh).material as T.MeshStandardMaterial | undefined; if (m?.color && !groen.includes(m)) groen.push(m); });
    wereld.add(g.scene, pl.groep);
    echt.add(wereld);
    // meet het model op, zodat water en dieren precies op de grond en langs de rand bewegen
    wereld.updateMatrix(); const grond: T.Mesh[] = []; g.scene.traverse((o) => { if ((o as T.Mesh).isMesh) grond.push(o as T.Mesh); });
    const draaiNu = tuin.rotation.clone(), yNu = tuin.position.y; tuin.rotation.set(0, 0, 0); tuin.position.y = 0; tuin.updateMatrixWorld(true);
    { // hoe breed en hoe diep is de onderkant? Losse uitschieters en de voet van de muur tellen niet mee
      const q = new T.Vector3(), l: [number, number][] = []; for (const o of grond) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { q.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); l.push([q.y, Math.hypot(q.x, q.z)]); } }
      const ys = l.filter((v) => v[1] < 0.9).map((v) => v[0]).sort((a, b) => a - b), laag = ys[Math.floor(ys.length * 0.004)], rs = l.filter((v) => v[0] < laag + 0.12 && v[1] > 0.6).map((v) => v[1]).sort((a, b) => a - b);
      onderkant.pas((rs[Math.floor(rs.length * 0.8)] ?? 0.95) * 0.995, laag - 0.014);
    }
    const rand = meetRand(grond[0], grond[0].matrixWorld), straal = new T.Raycaster(), naarScene = (l: T.Vector3[]) => l.map((q) => q.clone().applyMatrix4(wereld.matrix));
    // Tripo sneed de vijver recht af terwijl de schijf rond is: vul het water aan tot de ronde rand, met een heldere zijkant
    const diepte = [[0.06, 0.052], [0.1, 0.075], [0.15, 0.13], [0.2, 0.19], [0.26, 0.222], [0.64, 0.222], [0.7, 0.2], [0.75, 0.145], [0.8, 0.1], [0.86, 0.052]]; // hoek, diepte van de bodem
    const bodem = (h: number) => { let i = 0; while (i < diepte.length - 2 && h > diepte[i + 1][0]) i++; const [a, b] = [diepte[i], diepte[i + 1]]; return -(a[1] + (b[1] - a[1]) * klem((h - a[0]) / (b[0] - a[0]))); };
    const vlakke: number[] = [], zij: number[] = [], vi: number[] = [], zi: number[] = [], N = 48, WATER = -0.0512;
    for (let k = 0; k <= N; k++) {
      const h = 0.06 + (0.8 * k) / N, sx = Math.sin(h), cz = Math.cos(h), b = k * 2;
      vlakke.push(sx * 0.86, WATER, cz * 0.86, sx * 0.968, WATER, cz * 0.968); zij.push(sx * 0.968, WATER, cz * 0.968, sx * 0.968, bodem(h), cz * 0.968);
      if (k < N) { vi.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); zi.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const maak = (pos: number[], idx: number[], mat: T.Material) => { const q = new T.BufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); alles.push(q, mat); const o = new T.Mesh(q, mat); echt.add(o); return o; };
    const spiegel = new T.MeshStandardMaterial({ color: new T.Color(0.026, 0.052, 0.05), roughness: 0.05, envMapIntensity: 0.9 });
    spiegel.onBeforeCompile = (h) => {
      h.uniforms.tijd = uni.tijd; h.uniforms.regen = weer.regen; h.uniforms.klok = weer.klok; h.uniforms.raak = raak;
      h.vertexShader = "varying vec3 vW;\n" + h.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;");
      h.fragmentShader = "varying vec3 vW;uniform float tijd,regen,klok;const float nat=1.;\n" + RINGEN + h.fragmentShader.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + GOLVEN);
    };
    maak(vlakke, vi, spiegel).receiveShadow = true;
    const zijStof = new T.MeshStandardMaterial({ color: "#3c5a4c", transparent: true, opacity: 0.3, roughness: 0.06, envMapIntensity: 0.8, depthWrite: false, side: T.DoubleSide });
    maak(zij, zi, zijStof).renderOrder = 2;
    const hoogte = (x: number, z: number) => { straal.set(new T.Vector3(x, 0.12, z), new T.Vector3(0, -1, 0)); return straal.intersectObjects(grond, false)[0]?.point.y ?? -0.03; };
    regen = maakRegen(rand, rnd, licht); dieren = maakDieren({ rand, rnd, licht, hoogte, bloemen: naarScene(pl.bloemen), water: naarScene(punten.water), blad: naarScene(punten.blad.filter((_, k) => k % 12 === 0)) });
    kring = maakKringloop({ rand, rnd: toeval(31), licht, ruis: RUIS, px, kroon: naarScene(punten.blad) }); echt.add(kring.groep); alles.push({ dispose: kring.weg });
    tuin.rotation.copy(draaiNu); tuin.position.y = yNu; echt.add(regen.groep, dieren.groep); sc.add(regen.druppels); alles.push({ dispose: regen.weg }, { dispose: dieren.weg });
    binnen();
  }, (e) => { gehaald = Math.min(1, e.loaded / (e.total || (licht ? 712140 : 1818368))); opties.voortgang(gehaald * 0.85 + geladen * 0.07); }, opties.fout);

  /* Wortels: kromme buizen die uit de onderkant van de schijf groeien */
  type Lijn = { p: T.Vector3[]; r: number; t0: number };
  const wortels: Lijn[] = [];
  const groei = (start: T.Vector3, richting: T.Vector3, lengte: number, straal: number, t0: number, diep: number) => {
    const n = Math.max(6, Math.round(lengte * 13)), p = [start.clone()], d = richting.clone().normalize(), stap = lengte / n;
    for (let i = 1; i <= n; i++) {
      d.add(new T.Vector3((rnd() - 0.5) * 0.62, (rnd() - 0.62) * 0.3, (rnd() - 0.5) * 0.62)).normalize();
      p.push(p[i - 1].clone().addScaledVector(d, stap));
      if (diep < 2 && i > 1 && i < n - 1 && rnd() < (diep ? 0.13 : 0.3)) {
        const z = d.clone().add(new T.Vector3((rnd() - 0.5) * 2.1, -rnd() * 0.5, (rnd() - 0.5) * 2.1));
        groei(p[i], z, lengte * (1 - i / n) * (0.45 + rnd() * 0.4) + 0.16, straal * (1 - i / n) * 0.62 + 0.0016, t0 + i * stap, diep + 1);
      }
    }
    wortels.push({ p, r: straal, t0 });
  };
  const aantal = licht ? 9 : 13;
  for (let i = 0; i < aantal; i++) {
    const a = (i / aantal) * Math.PI * 2 + rnd() * 0.5, q = 0.12 + Math.sqrt(rnd()) * 0.66;
    groei(new T.Vector3(Math.cos(a) * q, BODEM + 0.05, Math.sin(a) * q), new T.Vector3(Math.cos(a) * 0.35, -1, Math.sin(a) * 0.35), 1.5 + rnd() * 1.5, 0.011 + Math.pow(rnd(), 2) * 0.024, 0, 0);
  }
  const zijden = licht ? 5 : 7, pos: number[] = [], nor: number[] = [], tt: number[] = [], as: number[] = [], ix: number[] = [];
  for (const w of wortels) {
    const c = new T.CatmullRomCurve3(w.p), n = w.p.length * 2, f = c.computeFrenetFrames(n), len = c.getLength(), b = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const u = i / n, m = c.getPoint(u), str = w.r * Math.pow(1 - u, 0.75) + 0.0012;
      for (let k = 0; k < zijden; k++) {
        const h = (k / zijden) * Math.PI * 2, v = f.normals[i].clone().multiplyScalar(Math.cos(h)).addScaledVector(f.binormals[i], Math.sin(h));
        const bult = str * (0.86 + 0.28 * Math.sin(i * 1.7 + k * 2.3));
        pos.push(m.x + v.x * bult, m.y + v.y * bult, m.z + v.z * bult); nor.push(v.x, v.y, v.z); as.push(m.x, m.y, m.z); tt.push(w.t0 + u * len);
        if (i < n) { const q = b + i * zijden + k, s = b + i * zijden + ((k + 1) % zijden); ix.push(q, s, q + zijden, s, s + zijden, q + zijden); }
      }
    }
  }
  const wg = new T.BufferGeometry();
  wg.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); wg.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); wg.setAttribute("tt", new T.Float32BufferAttribute(tt, 1)); wg.setAttribute("hart", new T.Float32BufferAttribute(as, 3)); wg.setIndex(ix);
  const wm = new T.MeshStandardMaterial({ color: "#8d745c", roughness: 0.9, envMapIntensity: 0.5, side: T.DoubleSide });
  wm.onBeforeCompile = (s) => {
    s.uniforms.groei = uni.groei;
    s.vertexShader = "attribute float tt;attribute vec3 hart;uniform float groei;varying float vT;varying vec3 vO;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvT=tt;vO=position;transformed=mix(transformed,hart,smoothstep(groei-.5,groei-.02,tt));transformed=mix(hart,transformed,smoothstep(.45,.85,-(modelViewMatrix*vec4(hart,1.)).z));");
    s.fragmentShader = "varying float vT;varying vec3 vO;uniform float groei;" + RUIS + "\n" + s.fragmentShader
      .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif(vT>groei)discard;")
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat sch=ruis(vO*vec3(190.,26.,190.))*.6+ruis(vO*vec3(60.,14.,60.))*.4;diffuseColor.rgb*=mix(.28,1.25,sch);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.62,.28)*smoothstep(.09,0.,groei-vT)*.12*step(groei,3.6);");
  };
  const wortel = new T.Mesh(wg, wm); sc.add(wortel); alles.push(wg, wm);

  /* Schimmeldraden: smalle linten die vanaf de wortels het donker in groeien en onderweg vertakken */
  const lp: number[] = [], lt: number[] = [], ls: number[] = [], li: number[] = [], kp: number[] = [], ks: number[] = [];
  const draad = (start: T.Vector3, d0: T.Vector3, stukken: number, t0: number, zaad: number, diep: number) => {
    const p = [start.clone()], d = d0.clone().normalize(), stap = 0.05 + rnd() * 0.02;
    for (let i = 1; i <= stukken; i++) {
      d.add(new T.Vector3((rnd() - 0.5) * 0.85, (rnd() - 0.52) * 0.6, (rnd() - 0.5) * 0.85)).normalize();
      p.push(p[i - 1].clone().addScaledVector(d, stap));
      if (diep < 3 && rnd() < 0.2 && i > 1) {
        draad(p[i], d.clone().add(new T.Vector3((rnd() - 0.5) * 2, (rnd() - 0.5) * 1.6, (rnd() - 0.5) * 2)), Math.round(stukken * (0.4 + rnd() * 0.45)), t0 + i * stap, zaad, diep + 1);
        kp.push(p[i].x, p[i].y, p[i].z); ks.push(t0 + i * stap, zaad);
      }
    }
    const b = lp.length / 3;
    p.forEach((m, i) => {
      const a = p[Math.max(0, i - 1)], e = p[Math.min(p.length - 1, i + 1)], v = e.clone().sub(a).normalize(), dun = 1 - (i / p.length) * 0.75;
      for (const z of [-1, 1]) { lp.push(m.x, m.y, m.z); lt.push(v.x, v.y, v.z); ls.push(z, t0 + i * stap, zaad, dun * (1 - diep * 0.17)); }
      if (i < p.length - 1) { const q = b + i * 2; li.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    });
  };
  const bronnen = wortels.flatMap((w) => w.p.filter((q, i) => i > 2 && q.y < -1).map((q) => ({ q, t: w.t0 })));
  const draden = licht ? 130 : 300;
  for (let i = 0; i < draden; i++) {
    const b = bronnen[Math.floor(rnd() * bronnen.length)], a = rnd() * Math.PI * 2;
    draad(b.q, new T.Vector3(Math.cos(a), (rnd() - 0.55) * 0.8, Math.sin(a)), 9 + Math.floor(rnd() * 13), 0, rnd(), 0);
  }
  const PULS = `uniform float tijd,wek,groei,asp,fel;uniform vec3 sp[10];
    float muis(vec4 c){vec2 n=c.xy/c.w;float s=0.;for(int i=0;i<10;i++){vec2 e=(n-sp[i].xy)*vec2(asp,1.);s+=sp[i].z*exp(-dot(e,e)*16.);}return 1.-exp(-s*.9);}
    float puls(float t,float z){float r=z>.5?1.:-1.;float f=fract(t*.95-r*tijd*(.16+z*.14)+z*17.);return smoothstep(.80,.96,f)*smoothstep(1.,.965,f);}
    vec3 kleur(float z){return z>.5?vec3(1.,.66,.27):vec3(.66,.86,.78);}`;
  const lg = new T.BufferGeometry();
  lg.setAttribute("position", new T.Float32BufferAttribute(lp, 3)); lg.setAttribute("ri", new T.Float32BufferAttribute(lt, 3)); lg.setAttribute("st", new T.Float32BufferAttribute(ls, 4)); lg.setIndex(li);
  const lm = new T.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: `attribute vec3 ri;attribute vec4 st;varying float vS,vL,vP;varying vec3 vK;uniform float breed;${PULS}
      void main(){vec4 m=modelViewMatrix*vec4(position,1.);vec4 c=projectionMatrix*m;float w=muis(c);
        vP=puls(st.y,st.z);vL=smoothstep(st.y,st.y+.12,wek*1.9)*(.15+.5*w)*st.w;vP*=smoothstep(st.y,st.y+.1,wek*1.9)*(.5+.75*w);
        vec3 t=normalize((modelViewMatrix*vec4(ri,0.)).xyz);vec3 n=normalize(cross(t,normalize(m.xyz)));
        m.xyz+=n*st.x*(.0036+.0052*vP+.0016*w)*st.w*breed*max(1.,-m.z*.45);
        vS=st.x;vK=kleur(st.z);vL*=mix(1.,fel,.5);vP*=fel;vL*=smoothstep(.25,.9,-m.z)*smoothstep(10.,4.,-m.z);vP*=smoothstep(.25,.9,-m.z)*smoothstep(10.,4.,-m.z);gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying float vS,vL,vP;varying vec3 vK;void main(){float k=1.-abs(vS);k*=k;gl_FragColor=vec4(vec3(.93,.84,.7)*vL*k+vK*vP*k*1.05,1.);}`,
  });
  const net = new T.Mesh(lg, lm); net.frustumCulled = false; sc.add(net); alles.push(lg, lm);

  /* Knopen in het netwerk en zwevend stof */
  const stof = licht ? 260 : 620, sp: number[] = [...kp], ss: number[] = [];
  for (let i = 0; i < ks.length; i += 2) ss.push(ks[i], ks[i + 1], 1);
  for (let i = 0; i < stof; i++) { sp.push((rnd() - 0.5) * 6, -0.9 - rnd() * 3.6, (rnd() - 0.5) * 5); ss.push(0, rnd(), 0); }
  const pg = new T.BufferGeometry();
  pg.setAttribute("position", new T.Float32BufferAttribute(sp, 3)); pg.setAttribute("st", new T.Float32BufferAttribute(ss, 3));
  const px = { value: 1 };
  const pt = new T.ShaderMaterial({
    uniforms: { ...uni, px }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 st;varying vec3 vK;uniform float px;${PULS}
      void main(){vec3 q=position;q+=(1.-st.z)*.06*vec3(sin(tijd*.3+st.y*40.),cos(tijd*.23+st.y*70.),sin(tijd*.27+st.y*90.));
        vec4 m=modelViewMatrix*vec4(q,1.);vec4 c=projectionMatrix*m;float w=muis(c),aan=smoothstep(st.x,st.x+.1,wek*1.9);
        float l=mix(.14+.25*w,(.16+.7*puls(st.x,st.y)+.42*w)*aan,st.z);
        vK=mix(vec3(.9,.72,.5),kleur(st.y),st.z)*l*mix(1.,fel,.6)*smoothstep(.0,.25,wek)*smoothstep(.2,.8,-m.z)*smoothstep(10.,4.,-m.z);
        gl_PointSize=px*mix(.010+.012*st.y,.018+.022*l,st.z)/-m.z;gl_Position=c;}`,
    fragmentShader: "varying vec3 vK;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vK*pow(max(0.,1.-d),2.),1.);}",
  });
  const punten = new T.Points(pg, pt); punten.frustumCulled = false; sc.add(punten); alles.push(pg, pt);

  const bodem = maakBodem({ wortels, uni, px, puls: PULS, ruis: RUIS, rnd: toeval(19), licht }); sc.add(bodem.groep); alles.push({ dispose: bodem.weg });
  let aanHetWerk: Werk | null = null, dal = 0, dichterbij = 0;
  const doelWerk = new T.Vector3(0, -2, 0);

  /* Stenen in de aarde geven diepte */
  const sg = mergeVertices(new T.IcosahedronGeometry(1, 5).deleteAttribute("uv").deleteAttribute("normal")), sa = sg.attributes.position as T.BufferAttribute, v = new T.Vector3();
  for (let i = 0; i < sa.count; i++) { v.fromBufferAttribute(sa, i); const h = Math.max(Math.abs(v.x * 0.9 + v.y * 0.3), Math.abs(v.y * 1.05 - v.z * 0.25), Math.abs(v.z * 0.95 + v.x * 0.28)), k = (0.62 + 0.38 * Math.min(1, 0.74 / h)) * (1 + 0.035 * Math.sin(v.x * 7 + v.y * 5) + 0.02 * Math.sin(v.z * 17)); sa.setXYZ(i, v.x * k, v.y * k * 0.72, v.z * k); }
  sg.computeVertexNormals();
  const sm = new T.MeshStandardMaterial({ color: "#4d443b", roughness: 1, envMapIntensity: 0.4 }), sn = licht ? 26 : 52, stenen = new T.InstancedMesh(sg, sm, sn), dm = new T.Object3D();
  for (let i = 0; i < sn; i++) {
    const a = rnd() * Math.PI * 2, q = 0.95 + rnd() * 2.1;
    dm.position.set(Math.cos(a) * q, -1.25 - rnd() * 3, Math.min(-0.5, Math.sin(a) * q - 1.1)); dm.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); dm.scale.setScalar(0.018 + Math.pow(rnd(), 3) * 0.13); dm.updateMatrix(); stenen.setMatrixAt(i, dm.matrix);
  }
  sm.onBeforeCompile = (h) => {
    h.vertexShader = "varying vec3 vO;\n" + h.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvO=position+instanceMatrix[3].xyz*9.;");
    h.fragmentShader = "varying vec3 vO;" + RUIS + "\n" + h.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb*=.45+.5*ruis(vO*3.)+.45*ruis(vO*16.)+.3*ruis(vO*46.);");
  };
  sc.add(stenen); alles.push(sg, sm, stenen);

  /* Beweging */
  const cp = new T.CatmullRomCurve3(BAAN.map((b) => new T.Vector3(...b[1])), false, "centripetal"), kp2 = new T.CatmullRomCurve3(BAAN.map((b) => new T.Vector3(...b[2])), false, "centripetal");
  let draai = 0, vaart = 0, kantel = 0, tijd = 0, mx = 0, my = 0, zx = 0, zy = 0, scherp = 1, traag = 0, tel = 0, schaduwHoek = 9, spoor = 0, sx = 9, sy = 9, B = 1, H = 1, zichtH = 1, gemeten = 0, schaduwLicht = -1;
  let tanBasis = 0.268, peil: HTMLElement | undefined;
  const oog = new T.Vector3(), naar = new T.Vector3();
  const maat = () => {
    const b = canvas.clientWidth || 1, h = canvas.clientHeight || 1, dpr = Math.min(devicePixelRatio, licht ? 1.5 : 1.5) * scherp;
    peil ??= Object.assign(canvas.parentElement!.appendChild(document.createElement("i")), { className: "peil" }); zichtH = peil.offsetHeight || h; // hoogte met de adresbalk in beeld
    if (b === B && h === H && dpr === gemeten) return; // de adresbalk van een telefoon schuift weg: niets opnieuw opbouwen
    B = b; H = h; gemeten = dpr;
    r.setPixelRatio(dpr); r.setSize(B, H, false); cam.aspect = B / H; uni.asp.value = lucht.uniforms.a.value = cam.aspect;
    cam.fov = cam.aspect < 1.25 ? T.MathUtils.radToDeg(2 * Math.atan((Math.tan(T.MathUtils.degToRad(15)) * 1.25) / Math.max(0.52, cam.aspect))) : 30; tanBasis = Math.tan(T.MathUtils.degToRad(cam.fov / 2)); tafel.maat(B, H, dpr, kader(cam.aspect).smal);
    px.value = (H * dpr) / (2 * Math.tan(T.MathUtils.degToRad(cam.fov / 2))); uni.breed.value = licht ? 1.5 : 1; cam.updateProjectionMatrix(); if (regen) regen.u.px.value = px.value;
  };
  maat();

  return {
    maat,
    sleep(dx, dy) { rust = 0; vaart = dx * 0.0062; draai += vaart; kantel = klem(kantel + dy * 0.0022, -0.28, 0.34); },
    wijs(x, y) { hand.streel.value = Math.min(1, hand.streel.value + Math.hypot(x - mx, y - my) * 7); mx = x; my = y; laatst = 0; },
    regen(door = false) { gehad = true; blijf = door; vooraf = 0.35; },
    werk(w) { aanHetWerk = w; },
    poets(w) { vijver.zet(w); },
    schijf() {
      tv.set(0, -0.03, 0).project(cam); const x = ((tv.x + 1) / 2) * B, y = ((1 - tv.y) / 2) * H;
      tv.set(1, 0, 0).applyQuaternion(cam.quaternion).add(as_.set(0, -0.03, 0)).project(cam); return { x, y, r: ((tv.x + 1) / 2) * B - x };
    },
    midden(y, ruim = 999) { mik = y; if (y !== null) mikR = ruim; },
    vergelijk(n) { soort = n; },
    vensters(l) { ruiten = l; },
    opening() {
      const a = 0.3194, mx0 = 0.046, mz0 = -0.178, r = 1.34, c = Math.cos(a), s = Math.sin(a);
      return [[-2.6, 2.6], [2.6, 2.6], [2.6, -2.6], [-2.6, -2.6]].map(([x, y]) => { tv.set(mx0 + r * (x * c + y * s), TAFEL_Y, mz0 + r * (x * s - y * c)).project(cam); return [((tv.x + 1) / 2) * B, ((1 - tv.y) / 2) * H]; });
    },
    droog() { gehad = true; blijf = false; vooraf = 0; if (bui >= 0) bui = Math.max(bui, 8.6); },
    volg(d) { gekozen = d; },
    waar() {
      if (!dieren || !gekozen) return null;
      tv.copy(dieren.plekken[gekozen]).applyMatrix4(tuin.matrixWorld).project(cam);
      return { x: tv.x, y: tv.y, sterk: vlak(0.45, 0.9, dichtbij) };
    },
    raak(x, y) {
      if (!dieren || leven < 0.5) return null;
      let best: Dier | null = null, min = licht ? 0.16 : 0.1;
      for (const d of DIEREN) { tv.copy(dieren.plekken[d]).applyMatrix4(tuin.matrixWorld).project(cam); const a = Math.hypot((tv.x - x) * cam.aspect, tv.y - y); if (tv.z < 1 && a < min) { min = a; best = d; } }
      return best;
    },
    stap(p, dt, rondje = 0, nabij = 0, schetsen = 1, beurt = 0, buiten = 0, verhaal = 1) {
      { const weg = verhaal > 0.075 && verhaal < 0.955 && p < 0.33; if (weg !== tuinWeg) { tuinWeg = weg; tuin.visible = !weg; schaduwHoek = 9; } } // onder de foto's hoeft het model niet getekend te worden
      tijd += rustig ? 0 : dt;
      const op = vlak(1.06, 1.2, p), diep = vlak(0.33, 0.5, p) * (1 - op), onder = vlak(0.4, 0.56, p) * (1 - vlak(1.02, 1.14, p));
      vaart *= Math.exp(-dt * 2.6); rust += dt;
      if (!rustig) draai += vaart * dt * 30;
      kantel *= Math.exp(-dt * 0.5);
      // op weg naar beneden draait de tuin rustig terug naar voren
      const foto = 1 - vlak(0.2, 0.33, p), thuis = Math.round(draai / (Math.PI * 2)) * Math.PI * 2;
      if (foto > 0.5 && rust > 1.4) draai += (thuis - draai) * (1 - Math.exp(-dt * 1.5)); // na het loslaten draait hij terug, zodat de tekening weer klopt
      const stil = vlak(0.05, 0.16, p) * (1 - vlak(1.2, 1.28, p)) + vlak(1.95, 2.08, p) * (1 - vlak(4.0, 4.4, p)); // bij de druppel ligt de vijver recht voor je
      if (stil > 0.999) { draai = thuis; vaart = 0; }
      tuin.rotation.y = draai + (thuis - draai) * stil;
      if (!rustig) draai += dt * 0.09 * vlak(4.44, 4.6, p) * (omslag > 0 ? 0 : 1);
      // vergelijken: de schijf klapt om, als een onderzetter
      const wil = p > 4.88 && p < 5.22 ? soort : 2; if (wil !== ligt && keer < 0) { keer = 0; wordt = wil; }
      if (keer >= 0) { keer += dt / (rustig ? 0.01 : 0.85); if (keer > 0.5 && ligt !== wordt) { ligt = wordt; schaduwHoek = 9; } if (keer >= 1) keer = -1; }
      const om = keer < 0 ? 0 : (keer < 0.5 ? vlak(0, 0.5, keer) * 0.5 : 0.5 * vlak(0.5, 1, keer) - 0.5) * Math.PI;
      echt.visible = ligt === 2; ander.tegels.visible = ligt === 0; ander.mat.visible = ligt === 1;
      // tussen de delen tuimelt de schijf, en na de kringloop slaat hij één keer helemaal over de kop
      const hop = (a: number, b: number) => Math.sin(Math.PI * vlak(a, b, p)), los = rustig ? 0 : 1, zweef = los * vlak(1.4, 1.55, p) * (1 - vlak(3.84, 3.98, p) + vlak(4.6, 4.7, p));
      tuin.rotation.x = kantel * (1 - stil) + om + los * (0.34 * hop(1.4, 1.6) - 0.42 * hop(1.7, 1.88) + 0.5 * hop(3.05, 3.3) - 0.55 * hop(3.3, 3.55) + 0.4 * hop(3.55, 3.8) + 0.5 * hop(4.74, 4.98) - 0.5 * hop(5.18, 5.42));
      tuin.rotation.z = los * (0.3 * hop(1.4, 1.6) - 0.34 * hop(1.7, 1.88) - 0.4 * hop(3.05, 3.3) + 0.45 * hop(3.3, 3.55) - 0.35 * hop(3.55, 3.8) + 0.4 * hop(4.74, 4.98) - 0.4 * hop(5.18, 5.42)) + zweef * 0.05 * Math.sin(tijd * 0.55);
      if (buiten > 0 && buiten < 1) { const e = Math.sqrt(Math.sin(Math.PI * buiten)); tuin.rotation.x += los * 0.95 * e; tuin.rotation.y += los * Math.PI * 2 * buiten; tuin.rotation.z += los * (0.3 * e + 0.4 * Math.sin(Math.PI * 2 * buiten)); } // langs het echte werk draait de schijf mee met de scroll
      tuin.position.y = rustig ? 0 : Math.sin(tijd * 0.7) * 0.014 * (1 - diep) * (1 - foto);
      if (opkomst > -1 && opkomst < 1) { opkomst = rustig || p > 0.15 ? 1 : Math.min(1, opkomst + dt / 3); const k = vlak(0.22, 1, opkomst); tuin.position.y -= (1 - k) * 1.3; snede.constant = opkomst < 1 ? -TAFEL_Y : 100; }

      // de bui: valt, zakt door de lagen en trekt weg
      // Bij elke aankomst op de regenplek: eerst even droog, dan gaat de schakelaar aan, daarna begint de bui
      if (p < 1.15 || p > 1.44) { gehad = false; stond = 0; vooraf = 0; blijf = false; if (bui >= 0) bui = Math.max(bui, 8.6); }
      else if (!gehad && !rustig && regen) { stond = Math.abs(p - 1.3) < 0.02 ? stond + dt : 0; if (stond > 0.9) { gehad = true; vooraf = 0.8; } }
      if (p < 1.05) bui = -1;
      if (vooraf > 0) { vooraf -= dt; if (vooraf <= 0 && (bui < 0 || bui > 7.5)) { bui = 0; gezakt = 0; } }
      if (bui >= 0) { bui += dt; if (blijf) bui = Math.min(bui, 7.4); if (bui > 17) bui = -1; }
      if ((vooraf > 0 || (bui >= 0 && bui < 8.6)) !== regent) { regent = !regent; opties.weer(regent); }
      const nat = bui < 0 ? 0 : vlak(0, 1.3, bui) * (1 - vlak(7.5, 10, bui)); gezakt = bui < 0 ? 0 : Math.min(1.15, gezakt + dt / 8);
      weer.regen.value += (nat - weer.regen.value) * (1 - Math.exp(-dt * 4)); weer.vocht.value += ((bui >= 0 ? 1 : 0) - weer.vocht.value) * (1 - Math.exp(-dt * (bui >= 0 ? 0.6 : 0.2))); weer.klok.value += dt;
      const grijs = weer.regen.value; lucht.uniforms.g.value = grijs;
      // de wereld is donker met één warme gloed die meeloopt; alleen bij het optellen wordt het licht
      const nacht = klem(vlak(0.33, 0.46, p) * (1 - vlak(4.56, 4.64, p)) + vlak(4.76, 4.92, p)), gl = lucht.uniforms.gl.value as T.Vector3; let gi = 0; while (gi < GLOED.length - 2 && p > GLOED[gi + 1][0]) gi++;
      { const a = GLOED[gi], b = GLOED[gi + 1], f = vlak(a[0], b[0], p); gl.set(a[1] + (b[1] - a[1]) * f + zx * 0.05, a[2] + (b[2] - a[2]) * f + zy * 0.04, a[3] + (b[3] - a[3]) * f); lucht.uniforms.tijd.value = tijd; }
      if (regen) { const q = regen.u; q.regen.value = grijs; q.klok.value = weer.klok.value; if (bui >= 0) q.zak.value = gezakt; q.na.value += ((bui >= 0 && bui < 14 ? 1 : 0) - q.na.value) * (1 - Math.exp(-dt * 1.4)); regen.druppels.visible = grijs > 0.01; regen.groep.visible = q.na.value > 0.01 && p > 1; }
      leven += ((p > 1.4 ? 1 : p > 1.15 ? 0.42 : 0) - leven) * (1 - Math.exp(-dt * 0.9));
      if (dieren) { dieren.groep.visible = p > 1.1 && leven > 0.01; if (dieren.groep.visible) dieren.stap(tijd, dt, leven, grijs); }
      zx += (mx - zx) * (1 - Math.exp(-dt * 3)); zy += (my - zy) * (1 - Math.exp(-dt * 3));

      let i = 0; while (i < BAAN.length - 2 && p > BAAN[i + 1][0]) i++;
      const u = (i + klem((p - BAAN[i][0]) / (BAAN[i + 1][0] - BAAN[i][0]))) / (BAAN.length - 1);
      cp.getPoint(u, oog); kp2.getPoint(u, naar);
      if (cam.aspect < 1) { naar.y += 0.3 * vlak(0.36, 0.48, p) * (1 - vlak(1.0, 1.12, p)); oog.multiplyScalar(1 + 0.16 * vlak(4.4, 4.56, p)); }
      if (cam.aspect < 1) naar.y -= 0.8 * vlak(4.4, 4.56, p); // op een telefoon staat de tekst onder de schijf
      const h = foto, kd = kader(cam.aspect);
      let ri = 0; while (ri < REGIE.length - 2 && p > REGIE[ri + 1][0]) ri++;
      const ra = REGIE[ri], rb = REGIE[ri + 1], rf = vlak(ra[0], rb[0], p), spel = (n: number) => ra[n] + (rb[n] - ra[n]) * rf, breed = cam.aspect > 1;
      const groter = breed ? 1 + (spel(3) * Math.min(1.05, Math.pow(cam.aspect / 1.68, 1.25)) - 1) * vlak(0.2, 0.36, p) : 1 + (spel(3) - 1) * 0.06, rust1 = 1 - dichtbij, wend = spel(4) * rust1, til = spel(5) * (breed ? 1 : 0.4) * rust1;
      const rond = wend + (rustig ? 0 : Math.sin(tijd * 0.16) * 0.2 * vlak(0.62, 0.9, p) * (1 - vlak(1.95, 2.1, p)) + zx * (0.05 + 0.13 * onder)), co = Math.cos(rond), si = Math.sin(rond);
      cam.position.set(oog.x * co + oog.z * si, oog.y + (rustig ? 0 : zy * 0.12), oog.z * co - oog.x * si);
      if (breed) cam.position.multiplyScalar(1 + 0.4 * vlak(0.28, 0.42, p));
      { // dichterbij is groter; optillen laat je van boven op de tuin kijken
        tv.copy(cam.position).sub(naar); const plat = Math.hypot(tv.x, tv.z), r3 = tv.length() / groter, hk = Math.min(1.35, Math.atan2(tv.y, plat) + til); cam.position.set(naar.x + (tv.x / plat) * Math.cos(hk) * r3, naar.y + Math.sin(hk) * r3, naar.z + (tv.z / plat) * Math.cos(hk) * r3);
      }
      if (p < 1.42 || p > 1.72) gekozen = null;
      dichtbij += ((gekozen ? 1 : 0) - dichtbij) * (1 - Math.exp(-dt * 2.2));
      if (dieren && gekozen) { // draai het dier naar voren en kom dichterbij
        const q = dieren.plekken[gekozen], hoek = -Math.atan2(q.x, q.z) + 0.12; let v = (hoek - draai) % (Math.PI * 2); if (v > Math.PI) v -= Math.PI * 2; if (v < -Math.PI) v += Math.PI * 2;
        if (!rustig) draai += v * (1 - Math.exp(-dt * 1.7)); else draai += v; vaart = 0; tuin.updateMatrixWorld(); tv.copy(q).applyMatrix4(tuin.matrixWorld); doelDier.lerp(tv, dichtbij < 0.02 ? 1 : 1 - Math.exp(-dt * 5));
      }
      if (dichtbij > 0.001) { const smal = cam.aspect < 1 ? 1.25 : 1; tv.set(doelDier.x * 1.05, Math.max(0.55, doelDier.y + 0.85), doelDier.z + (cam.aspect > 1 ? 2.35 : 1.8 * smal)); cam.position.lerp(tv, dichtbij); naar.lerp(doelDier, dichtbij); }
      // onder de grond: dichter naar de plek waar gewerkt wordt
      if (p < 0.84 || p > 1.01) aanHetWerk = null;
      const bij = aanHetWerk ? bodem.plek[aanHetWerk] : null;
      dal += ((bij ? 1 : 0) - dal) * (1 - Math.exp(-dt * (bij ? 1.6 : 5))); if (bij) doelWerk.lerp(bij, dal < 0.02 ? 1 : 1 - Math.exp(-dt * 2.2));
      if (dal > 0.001) { // de schijf blijft erboven in beeld
        const smal = cam.aspect < 1, k = dal * (1 - vlak(0.985, 1.05, p)), mid = doelDier.set(doelWerk.x * 0.1, smal ? -0.42 : -0.56, 0);
        tv.copy(cam.position).sub(mid).setY(0).normalize().multiplyScalar(smal ? 3.6 : 3.8 / Math.min(1, cam.aspect / 1.68)).add(mid); tv.y += 0.14 + (rustig ? 0 : zy * 0.08); cam.position.lerp(tv, k); naar.lerp(mid, k); dichterbij = k;
      } else dichterbij = 0; // laat los zodra je verder scrolt
      bodem.groep.visible = p > 0.6 && p < 1.1; if (bodem.groep.visible) bodem.stap(aanHetWerk, dt);
      // de kringloop: dichtbij, op de rand van de schijf; de camera volgt het blad omlaag en de voeding weer omhoog
      kring?.stap(rondje, vlak(0, 0.7, nabij), dt, rustig);
      if (nabij > 0.001) {
        const om2 = vlak(0.16, 0.42, rondje) * (1 - vlak(0.56, 0.95, rondje)), smal = cam.aspect < 1, w2 = HOEK + 0.02 + zx * 0.1 + (rustig ? 0 : Math.sin(tijd * 0.22) * 0.05), af = (smal ? 2.0 : 2.4 / Math.min(1.05, cam.aspect / 1.68)) * (1 - 0.1 * om2), hk = 0.2 + zy * 0.05;
        tv.set(Math.sin(HOEK) * 0.95, 0.14 - (smal ? 0.03 : 0.17) * om2 + (smal ? 0.1 : 0), Math.cos(HOEK) * 0.95); naar.lerp(tv, nabij);
        tv.x += Math.sin(w2) * Math.cos(hk) * af; tv.y += Math.sin(hk) * af; tv.z += Math.cos(w2) * Math.cos(hk) * af; cam.position.lerp(tv, nabij);
      }
      // de opening staat precies op het standpunt van de foto en komt langzaam dichterbij
      if (h > 0) { tv.copy(FOTO.pos).addScaledVector(FOTO.kijk, vlak(0, 0.2, p) * 0.7); if (!rustig) { const los2 = h * (1 - vlak(0, 0.05, verhaal) * (1 - vlak(0.95, 1, verhaal))); tv.x += zx * 0.24 * los2; tv.y += zy * 0.13 * los2; } cam.position.lerp(tv, h); tv.copy(FOTO.pos).addScaledVector(FOTO.kijk, 8.9); naar.lerp(tv, h); }
      const tan = tanBasis + (kd.tan - tanBasis) * h; cam.fov = T.MathUtils.radToDeg(2 * Math.atan(tan)); cam.updateProjectionMatrix();
      if (klok >= 0) klok += dt; tafel.stap(p, h, rustig ? 1 : vlak(1.7, 2.9, klok));
      cam.lookAt(naar);
      { // het merk op de onderkant: tijdens het scrollen slaat de schijf om, blijft even naar je toe staan en slaat dan door
        const aan = p > 4.4 && p < 4.64 && beurt > 0.001 && beurt < 0.999, op = vlak(0.02, 0.4, beurt), door = vlak(0.62, 0.98, beurt); omslag = aan ? op * (1 - door) : 0; onderkant.groep.visible = aan; vlakUni.value = aan ? vlak(0.04, 0.24, beurt) * (1 - vlak(0.74, 0.94, beurt)) : 0;
        if (aan) {
          tv.copy(cam.position).sub(naar); const az = Math.atan2(tv.x, tv.z), naarJe = Math.PI / 2 + Math.atan2(tv.y, Math.hypot(tv.x, tv.z)) + 0.34 - 0.5 * klem((beurt - 0.3) / 0.42), mee = rustig ? 0 : omslag;
          onderkant.groep.rotation.y = az - tuin.rotation.y; dwars.set(Math.cos(az), 0, -Math.sin(az));
          slag.setFromAxisAngle(as_.set(0, 1, 0), zx * 0.22 * mee); tuin.quaternion.premultiply(slag); slag.setFromAxisAngle(dwars, -(naarJe * op + (Math.PI * 2 - naarJe) * door) - zy * 0.16 * mee); tuin.quaternion.premultiply(slag);
          tuin.position.y += (breed ? 0.16 : -0.3) * omslag + 0.3 * (Math.sin(Math.PI * op) + Math.sin(Math.PI * door)); schaduwHoek = 9;
        }
      }
      if (onderkant.groep.visible) onderkant.kant(tv.set(0, -1, 0).applyQuaternion(tuin.quaternion).dot(dwars.copy(cam.position).sub(naar).normalize()));
      // bij regen en dieren staat de tekst links, dus schuift de tuin naar rechts
      let ox = kd.x * h * B - (breed ? (spel(1) + (0.2 - spel(1)) * nabij) * B * (1 - h) : 0), oy = kd.y * h * H + ((H - zichtH) / 2) * (1 - h) - (breed ? spel(2) * (1 - nabij) * H * (1 - h) : 36 * vlak(5.2, 5.45, p)); // op een telefoon maakt hij aan het eind plaats voor de kop van twee regels
      let zoom = 1; if (!breed) {
        const w0 = mik !== null && p > 1.2 ? 1 : 0; mikW += (w0 - mikW) * (1 - Math.exp(-dt * 3)); if (mik !== null) mikY = mikY < 0 || mikW < 0.02 ? mik : mikY + (mik - mikY) * (1 - Math.exp(-dt * 4));
        const w = mikW * vlak(1.2, 1.3, p) * (1 - h) * (1 - nabij) * (1 - dichtbij) * (buiten > 0 && buiten < 1 ? 0 : 1);
        if (w > 0.001) { if (cam.view?.enabled) cam.clearViewOffset(); cam.updateMatrixWorld(); tuin.updateMatrixWorld(); tv.set(0, 0.1, 0).applyMatrix4(tuin.matrixWorld).project(cam); const nx = ((tv.x + 1) / 2) * B, ny = ((1 - tv.y) / 2) * H;
          tv.set(1, 0, 0).applyQuaternion(cam.quaternion).add(as_.set(0, 0.1, 0).applyMatrix4(tuin.matrixWorld)).project(cam); const straalPx = ((tv.x + 1) / 2) * B - nx; // past hij niet tussen de teksten, dan krimpt hij een beetje
          mikZ += (klem(mikR / Math.max(1, straalPx * 1.85), 0.55, 1) - mikZ) * (1 - Math.exp(-dt * 4)); zoom = 1 + (mikZ - 1) * w; ox += (nx - B / 2 / zoom - ox) * w; oy += (ny - mikY / zoom - oy) * w; }
      }
      if (ox || oy) cam.setViewOffset(B, H, ox, oy, B / zoom, H / zoom); else if (cam.view?.enabled) cam.clearViewOffset();
      cam.updateMatrixWorld();

      lucht.uniforms.d.value = nacht; woorden.stap(p, B, H, zichtH, 1 - nacht);
      sc.environmentIntensity = (0.85 - 0.34 * h) * (1 - 0.66 * diep) * (1 - 0.55 * grijs) * (1 - 0.26 * nacht * (1 - diep)) + 0.07; zon.intensity = (2.6 + 0.9 * h) * (1 - 0.6 * diep) * (1 - 0.86 * grijs) + 0.03; zon.position.set(-2.4 - 0.9 * h, 4 - 0.7 * h, 2.6 - 3.1 * h); zon.color.setRGB(1, 0.905 - 0.11 * h, 0.76 - 0.24 * h); 
      const hoek = tuin.rotation.y + tuin.rotation.x * 3 + tuin.rotation.z * 5; tel++;
      if ((p < 0.46 || p > 1.1) && (Math.abs(hoek - schaduwHoek) > 0.012 || Math.abs(h - schaduwLicht) > 0.02 || (opkomst > -1 && opkomst < 1) || (!licht && tel % 9 === 0))) { r.shadowMap.needsUpdate = true; schaduwHoek = hoek; schaduwLicht = opkomst === 1 ? h : -1; } // op een telefoon niet om de zoveel beelden: dat geeft schokjes
      r.toneMappingExposure = 1.08 - 0.12 * h; groen.forEach((m) => m.color.setRGB(1 - 0.2 * h, 1 - 0.36 * h, 1 - 0.42 * h)); // in het ochtendlicht is het groen dieper
      
      traag = traag * 0.97 + dt * 0.03;
      // te traag? Dan iets minder scherp. Helpt dat niet (batterijstand houdt alles op 30 beelden), dan gaat de scherpte terug en blijft hij zo.
      if (tel > 90 && !scherpKlaar && !location.search.includes("proef")) {
        if (proefScherp && traag > proefScherp * 0.9) { scherp = Math.min(1, scherp / 0.84); scherpKlaar = true; proefScherp = 0; maat(); }
        else if (traag > 0.0205 && scherp > 0.72) { proefScherp = traag; scherp *= 0.84; tel = 0; maat(); } else proefScherp = 0;
      }
      lamp.position.set(cam.position.x * 0.55 + zx * 0.9, cam.position.y + 0.35 + zy * 0.5, cam.position.z * 0.62); lamp.intensity = (6.5 - 4 * dichterbij) * onder; if (omslag > 0) { lamp.position.copy(naar).addScaledVector(dwars, -1.7); lamp.position.y += 1.5; tv.copy(cam.position).sub(naar).normalize(); lamp.position.addScaledVector(tv, 0.75); lamp.intensity = 1.5 * omslag; } // van ver heeft de aarde meer licht nodig
      if (p < 1.12) { gloed.position.set(0, -2.6, 0.2); gloed.color.set("#ffd9a0"); gloed.intensity = 2.2 * vlak(0.6, 0.85, p) * (1 - vlak(1.04, 1.12, p)) * (0.85 + 0.15 * Math.sin(tijd * 1.3)); }
      else { tv.copy(cam.position).sub(naar).setY(0).normalize(); gloed.position.set(-tv.x * 2 + tv.z * 1.5, 1.35, -tv.z * 2 - tv.x * 1.5); gloed.color.set("#ff9a5c"); gloed.intensity = 13 * nacht * (1 - 0.6 * grijs); } // boven de grond: warm licht van achteren, zodat de schijf loskomt van het donker
      (schaduw.material as T.ShaderMaterial).uniforms.s.value = vlak(1.4, 1.54, p) * (1 - 0.5 * nabij) * (1 - nacht); schaduw.visible = p > 1.4;
      wortel.visible = net.visible = punten.visible = p > 0.3 && p < 1.17; stenen.visible = p > 0.44 && p < 1.1;
      uni.groei.value = vlak(0.38, 0.72, p) * (1 - vlak(1.0, 1.16, p)) * 4.2; uni.wek.value = vlak(0.52, 0.86, p) * (1 - vlak(1.0, 1.1, p)); uni.tijd.value = tijd;

      // het spoor van de muis blijft even nagloeien
      const a = uni.sp.value;
      for (const s of a) s.z *= Math.exp(-dt * 0.85);
      if (Math.hypot(mx - sx, my - sy) > 0.07) { a[spoor = (spoor + 1) % a.length].set(mx, my, 1); sx = mx; sy = my; }
      // de hand: planten buigen opzij en het water rimpelt waar je wijst
      laatst += dt; hand.streel.value *= Math.exp(-dt * 1.5); raak.value.z = hand.streel.value;
      if (flora?.visible && !rustig) {
        lijn.setFromCamera(muis.set(mx, my), cam); const { origin, direction } = lijn.ray;
        const k = (-0.05 - origin.y) / Math.min(-0.01, direction.y); raak.value.x = origin.x + direction.x * k; raak.value.y = origin.z + direction.z * k;
        hand.ro.value.copy(origin); flora.worldToLocal(hand.ro.value); hand.rd.value.copy(origin).add(direction); flora.worldToLocal(hand.rd.value); hand.rd.value.sub(hand.ro.value).normalize();
      }
      // andere werelden: het schetsboek, de vijver van binnen en de muur vullen het scherm; dan hoeft de tuin niet getekend te worden
      const vel = vlak(1.99, 2.07, p) * (1 - vlak(2.13, 2.21, p)), water = p < 2.9 ? vlak(2.23, 2.42, p) : 0, kier = vlak(2.68, 2.84, p) * (1 - vlak(3.0, 3.13, p)), half = Math.hypot(B, H) * 0.6;
      bladval.stap(p > 5.3, dt, mx, my, cam, tuin.position, rustig);
      if (vel < 0.999 && water < 0.999 && kier < 0.999) r.render(sc, cam);
      if (water > 0.004 && kier < 0.999) {
        tv.set(BRON[0], BRON[1], BRON[2]).applyMatrix4(tuin.matrixWorld).project(cam); const x = T.MathUtils.lerp(((tv.x + 1) / 2) * B, B / 2, water), y = T.MathUtils.lerp(((tv.y + 1) / 2) * H, H / 2, water);
        vijver.stap(1, dt, mx, my, hand.streel.value, cam.aspect, H * gemeten); druppel.vul(r, vijver.sc, vijver.cam, tijd, x, y, Math.pow(water, 1.6) * half * 1.15, B, H, water > 0.999);
      }
      if (kier > 0.004) { // de zaklamp: je hand is de lichtbundel
        const kk = kijkers.lijst[0], a = cam.aspect; druppel.pas(kk.cam, a); kk.stap(dt, (mx * 1.03 * a) / Math.max(1, a), (my * 1.03) / Math.max(1, a), hand.streel.value, laatst > 2.5); druppel.vul(r, kk.sc, kk.cam, tijd, B / 2, H / 2, Math.pow(kier, 1.6) * half * 1.15, B, H, kier > 0.999);
      }
      if (p > 3.1 && p < 3.8) for (const w of ruiten) { const kk = kijkers.lijst[w.n]; kk.stap(dt, ((((mx + 1) / 2) * B - w.x) / w.b) * 2 - 1, 1 - ((((1 - my) / 2) * H - w.y) / w.h) * 2, hand.streel.value, laatst > 2.5); druppel.venster(r, kk.sc, kk.cam, w.x, H - w.y - w.h, w.b, w.h); }
      // de warmtecamera volgt je hand en groeit tot hij het hele scherm vult
      const allesWarm = Math.hypot(cam.aspect, 1) * 1.05, kleinW = cam.aspect < 1 ? 0.155 : 0.3; glas.r += ((p > 1.78 && p < 2.02 ? kleinW + (allesWarm - kleinW) * vlak(1.83, 1.9, p) : 0) - glas.r) * (1 - Math.exp(-dt * 5));
      if (glas.r > 0.004 && vel < 0.999) {
        const zelf = laatst > 2.5 && !rustig, gx = zelf ? 0.5 + Math.sin(tijd * 0.45) * (cam.aspect > 1 ? 0.085 : 0.14) : (mx + 1) / 2, gy = zelf ? (cam.aspect < 1 ? 0.565 : 0.5) + Math.sin(tijd * 0.7) * (cam.aspect < 1 ? 0.025 : 0.09) : (my + 1) / 2, s = 1 - Math.exp(-dt * (zelf ? 1.6 : 9));
        glas.x += (gx - glas.x) * s; glas.y += (gy - glas.y) * s;
        let warm: T.Vector3 | null = null; if (dieren) { tv.copy(dieren.plekken.egel).applyMatrix4(tuin.matrixWorld); tv.y += 0.03; tv.project(cam); warm = tv.set((tv.x + 1) / 2, (tv.y + 1) / 2, 0.021); }
        warmte.teken(r, glas.r, glas.x, glas.y, warm, tijd, cam.aspect);
      }
      if (vel > 0.002) { schets.maat(B, H); schets.teken(r, vel, dt, mx, my, laatst > 2.5, cam.aspect, schetsen); }
      return grijs;
    },
    weg() { peil?.remove(); weggegooid = true; for (const d of alles) d.dispose(); },
  };
}
