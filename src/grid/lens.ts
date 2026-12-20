// Renderer siatki: jeden trójkąt na cały ekran i shader, który dla każdego piksela liczy,
// co widać przez soczewkę. Cała siatka jest „wirtualna”: nie ma żadnych obiektów, tylko matematyka.

import { TILE, type Atlas } from './atlas'

const VERT = /* glsl */ `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

const FRAG = /* glsl */ `
precision highp float;

uniform vec2 uRes;        // rozmiar canvasa (piksele urządzenia)
uniform float uDpr;       // gęstość pikseli
uniform vec2 uOffset;     // środek kadru w świecie (px CSS)
uniform float uZoom;      // przybliżenie
uniform float uLens;      // siła rybiego oka
uniform vec2 uCell;       // komórka siatki: kafel + margines
uniform float uTime;
uniform vec2 uHover;      // kolumna i rząd kafla pod kursorem
uniform float uHoverAmt;  // 0–1, płynne podświetlenie
uniform float uFocus;     // 0–1, jak mocno przygaszać brzegi kadru
uniform sampler2D uAtlas;
uniform vec2 uAtlasSize;  // atlas w px
uniform vec2 uTileSize;   // kafel w atlasie w px
uniform float uCols;      // kafli w rzędzie atlasu
uniform float uCount;     // liczba projektów
uniform float uImgRatio;  // jaka część kafla to obrazek (reszta to podpis)
uniform vec2 uBlock;      // kolumny i rzędy bloku z projektami (math.ts → blockSize)
uniform vec4 uSlots[16];  // kto stoi na danym miejscu bloku: indeks projektu albo -1 (math.ts → arrange), 4 miejsca na vec4
uniform vec3 uBg;
uniform vec3 uAccent;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

// Kolor sceny w punkcie p ekranu (p od -1 do 1 po krótszym boku).
vec3 scene(vec2 p) {
  // 1. Soczewka: im dalej od środka, tym dalej sięgamy w świat (lensScale w math.ts).
  float r2 = dot(p, p);
  vec2 q = p * (1.0 + uLens * r2 + 0.35 * uLens * uLens * r2 * r2);

  // 2. Ekran → świat (px CSS), oś Y w dół jak w DOM.
  float s = 0.5 * min(uRes.x, uRes.y) / uDpr;
  vec2 w = vec2(q.x, -q.y) * s / uZoom + uOffset;
  // ile świata przypada na jeden piksel ekranu (do wygładzania krawędzi)
  float px = (1.0 + 3.0 * uLens * r2) / (uZoom * uDpr);

  // 3. Tło: delikatna siatka, jaśniejsza przy krzyżykach.
  vec3 col = uBg;
  vec2 gs = vec2(uCell.x, uCell.y * 0.5);
  vec2 gd = abs(fract(w / gs + 0.5) - 0.5) * gs;
  float line = 1.0 - smoothstep(0.0, px * 1.5, min(gd.x, gd.y));
  col += line * (0.03 + 0.17 * step(max(gd.x, gd.y), 6.0));

  // 4. Która komórka? Co druga kolumna przesunięta o pół kafla.
  float cx = floor(w.x / uCell.x);
  float wy = w.y + mod(cx, 2.0) * uCell.y * 0.5;
  float cy = floor(wy / uCell.y);
  vec2 local = vec2(w.x - cx * uCell.x, wy - cy * uCell.y);

  // 5. Kafel wewnątrz komórki; ten pod kursorem lekko rośnie.
  float gap = uCell.x * 0.06;
  vec2 ts = uCell - 2.0 * gap;
  float hv = (cx == uHover.x && cy == uHover.y) ? uHoverAmt : 0.0;
  vec2 t = (local - 0.5 * uCell) / (1.0 + 0.04 * hv) + 0.5 * ts;

  // 6. Który projekt i gdzie leży w atlasie. Miejsce w bloku (rząd po rzędzie) → projekt z uSlots;
  //    poza blokiem i na pustych miejscach nie ma kafla.
  float slot = cy * uBlock.x + cx;
  float sv = floor(slot / 4.0); // który vec4 w uSlots
  float id = -1.0;
  for (int k = 0; k < 16; k++) {
    if (float(k) == sv) {
      vec4 v = uSlots[k];
      float r = slot - sv * 4.0;
      id = r < 0.5 ? v.x : r < 1.5 ? v.y : r < 2.5 ? v.z : v.w;
    }
  }
  float has = step(-0.5, cx) * step(cx, uBlock.x - 0.5) * step(-0.5, cy) * step(cy, uBlock.y - 0.5) * step(-0.5, id);
  id = clamp(id, 0.0, uCount - 1.0);
  vec2 tc = clamp(t / ts, 0.0, 1.0);
  vec2 uv = (vec2(mod(id, uCols), floor(id / uCols)) + tc) * uTileSize / uAtlasSize;
  vec3 c = texture2D(uAtlas, uv).rgb;
  float inside = has * step(0.0, t.x) * step(0.0, t.y) * step(t.x, ts.x) * step(t.y, ts.y);

  // 7. Ostrość: środek kadru w kolorze, brzegi ciemniejsze i odbarwione.
  float focus = max(hv, mix(1.0, smoothstep(1.3, 0.35, length(p)), uFocus));
  float luma = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(luma), c, mix(0.1, 1.0, focus)) * mix(0.5, 1.0, focus);

  // 8. Obrys w kolorze akcentu wokół obrazka pod kursorem.
  float ih = ts.y * uImgRatio;
  float edge = min(min(t.x, ts.x - t.x), min(t.y, ih - t.y));
  c = mix(c, uAccent, hv * step(t.y, ih) * (1.0 - smoothstep(px * 2.0, px * 3.0, edge)));

  return mix(col, c, inside);
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / (0.5 * min(uRes.x, uRes.y));
  // aberracja chromatyczna: czerwony próbkowany odrobinę dalej od środka, niebieski bliżej
  float ab = 0.012 * dot(p, p) * (0.3 + uLens);
  vec3 c = vec3(scene(p * (1.0 + ab)).r, scene(p).g, scene(p * (1.0 - ab)).b);
  c *= mix(0.12, 1.0, smoothstep(2.3, 0.6, length(p)));                     // winieta
  c += (hash(gl_FragCoord.xy + fract(uTime * 7.0) * 91.0) - 0.5) * 0.045;   // ziarno filmu
  gl_FragColor = vec4(c, 1.0);
}
`

export interface StaticUniforms {
  count: number
  block: [number, number]
  slots: number[] // miejsce w bloku → projekt (-1 = puste), najwyżej 64 miejsca
  bg: [number, number, number]
  accent: [number, number, number]
}

export interface FrameUniforms {
  ox: number
  oy: number
  zoom: number
  lens: number
  cellW: number
  cellH: number
  dpr: number
  time: number
  hover: [number, number]
  hoverAmt: number
  focus: number
}

export interface Renderer {
  draw(u: FrameUniforms): void
  resize(width: number, height: number): void
}

export function createRenderer(gl: WebGLRenderingContext, atlas: Atlas, s: StaticUniforms): Renderer {
  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type)!
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'Błąd shadera')
    return sh
  }
  const prog = gl.createProgram()!
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT))
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'Błąd programu')
  gl.useProgram(prog)

  // trójkąt większy niż ekran: pokrywa cały kadr jednym rysowaniem
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const aPos = gl.getAttribLocation(prog, 'aPos')
  gl.enableVertexAttribArray(aPos)
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

  // atlas jako tekstura z mipmapami (ostre miniatury przy oddaleniu)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas.canvas)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic')
  if (aniso) {
    const max = gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number
    gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, max))
  }

  const u = (name: string) => gl.getUniformLocation(prog, name)
  gl.uniform1i(u('uAtlas'), 0)
  gl.uniform2f(u('uAtlasSize'), atlas.canvas.width, atlas.canvas.height)
  gl.uniform2f(u('uTileSize'), atlas.tileW, atlas.tileH)
  gl.uniform1f(u('uCols'), atlas.cols)
  gl.uniform1f(u('uCount'), s.count)
  gl.uniform1f(u('uImgRatio'), TILE.img / TILE.h)
  gl.uniform2f(u('uBlock'), s.block[0], s.block[1])
  if (s.slots.length > 64) throw new Error('Siatka mieści najwyżej 64 miejsca (uSlots w shaderze)')
  const slots = new Float32Array(64).fill(-1)
  slots.set(s.slots)
  gl.uniform4fv(u('uSlots'), slots)
  gl.uniform3f(u('uBg'), ...s.bg)
  gl.uniform3f(u('uAccent'), ...s.accent)

  const loc = {
    res: u('uRes'), dpr: u('uDpr'), offset: u('uOffset'), zoom: u('uZoom'), lens: u('uLens'), cell: u('uCell'),
    time: u('uTime'), hover: u('uHover'), hoverAmt: u('uHoverAmt'), focus: u('uFocus'),
  }

  return {
    resize(width, height) {
      gl.viewport(0, 0, width, height)
      gl.uniform2f(loc.res, width, height)
    },
    draw(f) {
      gl.uniform1f(loc.dpr, f.dpr)
      gl.uniform2f(loc.offset, f.ox, f.oy)
      gl.uniform1f(loc.zoom, f.zoom)
      gl.uniform1f(loc.lens, f.lens)
      gl.uniform2f(loc.cell, f.cellW, f.cellH)
      gl.uniform1f(loc.time, f.time)
      gl.uniform2f(loc.hover, f.hover[0], f.hover[1])
      gl.uniform1f(loc.hoverAmt, f.hoverAmt)
      gl.uniform1f(loc.focus, f.focus)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}
