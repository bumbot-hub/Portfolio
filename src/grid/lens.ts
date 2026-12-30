// Renderer siatki: jeden trójkąt na cały ekran i shader, który dla każdego piksela liczy,
// co widać przez soczewkę. Cała siatka jest „wirtualna”: nie ma żadnych obiektów, tylko matematyka.
//
// Każdy projekt to prostokąt w świecie (uRect): w widoku siatki kafel, w widoku listy wiersz.
// Prostokąty liczy grid.ts w każdej klatce, więc przy zmianie widoku kafle same „przelatują” w wiersze.

import { TILE, type Atlas, type Rows } from './atlas'
import { STAGGER } from './math'

const VERT = /* glsl */ `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

/** Shader składamy dla konkretnej liczby projektów (N), bo pętla w WebGL 1 musi mieć stałą długość. */
const frag = (n: number) => /* glsl */ `
precision highp float;
#define N ${n}

uniform vec2 uRes;        // rozmiar canvasa (piksele urządzenia)
uniform float uDpr;       // gęstość pikseli
uniform vec2 uOffset;     // środek kadru w świecie (px CSS)
uniform float uZoom;      // przybliżenie
uniform float uLens;      // siła rybiego oka
uniform vec2 uCell;       // komórka siatki: kafel + margines (do linii w tle)
uniform float uTime;
uniform float uLight;     // 1 = jasny motyw: brzegi bledną do tła zamiast ciemnieć
uniform float uFocus;     // 0–1, jak mocno przygaszać brzegi kadru
uniform vec4 uRect[N];    // prostokąt każdego projektu w świecie: lewo, góra, prawo, dół
uniform float uHover;     // projekt pod kursorem (-1 = żaden)
uniform float uHoverAmt;  // 0–1, płynne podświetlenie
uniform float uMorph;     // 0 = siatka, 1 = lista (całe przejście)
uniform sampler2D uAtlas; // kafle
uniform vec2 uAtlasSize;
uniform vec2 uTileSize;
uniform float uCols;
uniform float uImgRatio;  // jaka część kafla to obrazek (reszta to podpis)
uniform sampler2D uRows;  // wiersze listy (przezroczyste tło)
uniform vec2 uRowsSize;
uniform vec2 uRowSize;
uniform float uRowCols;
uniform vec4 uThumb;      // miniatura w wierszu (0–1): lewo, góra, prawo, dół
uniform vec3 uBg;
uniform vec3 uAccent;
uniform vec3 uInk;
uniform sampler2D uPage;   // treść hero albo About (src/hero/layer.ts), kolory przemnożone przez alfę
uniform vec4 uPageBox;    // gdzie leży, zanim ją wygniemy: lewo, góra, szerokość, wysokość (px CSS od środka kadru)
uniform vec4 uPageLens;   // siła jej soczewki, skala, o ile px odjechała, 1 = widać ją
uniform vec4 uBall;       // lupa pod kursorem: środek (jak p), promień, siła

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float ease(float t) {
  float u = -2.0 * t + 2.0;
  return t < 0.5 ? 4.0 * t * t * t : 1.0 - u * u * u / 2.0;
}
// ile projekt i jest już wierszem (morphOf w math.ts)
float morphOf(float i) {
  return ease(clamp(uMorph * (1.0 + ${STAGGER.toFixed(3)}) - ${STAGGER.toFixed(3)} * i / max(1.0, float(N) - 1.0), 0.0, 1.0));
}

// ostrość: środek kadru w kolorze, brzegi ciemniejsze i odbarwione
// (w jasnym motywie odbarwione i wyblakłe do koloru tła; a = krycie, bo wiersze mają przezroczyste tło)
vec3 dim(vec3 c, float a, float f) {
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  vec3 g = mix(vec3(l), c, mix(0.1, 1.0, f));
  return mix(g * mix(0.5, 1.0, f), mix(uBg * a, g, mix(0.45, 1.0, f)), uLight);
}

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
  col += line * (0.03 + 0.17 * step(max(gd.x, gd.y), 6.0)) * mix(1.0, -1.5, uLight);

  // 4. Który projekt jest w tym miejscu (przy nakładaniu wygrywa późniejszy).
  float id = -1.0;
  vec4 b = vec4(0.0, 0.0, 1.0, 1.0);
  for (int k = 0; k < N; k++) {
    vec4 r = uRect[k];
    if (w.x >= r.x && w.x < r.z && w.y >= r.y && w.y < r.w) {
      id = float(k);
      b = r;
    }
  }
  float has = step(0.0, id);
  float i = max(id, 0.0);
  vec2 size = max(b.zw - b.xy, vec2(1e-3));
  vec2 t = clamp((w - b.xy) / size, 0.0, 1.0); // miejsce w prostokącie (0–1)
  float m = morphOf(i);
  float hv = abs(id - uHover) < 0.5 ? uHoverAmt : 0.0;

  // 5. Kafel. Przy przejściu w listę kurczy się do miniatury wiersza (i gubi podpis).
  vec4 sub = mix(vec4(0.0, 0.0, 1.0, 1.0), uThumb, m);
  vec2 st = (t - sub.xy) / max(sub.zw - sub.xy, vec2(1e-4));
  float inTile = step(0.0, st.x) * step(st.x, 1.0) * step(0.0, st.y) * step(st.y, 1.0);
  float span = mix(1.0, uImgRatio, m);
  vec2 tuv = (vec2(mod(i, uCols), floor(i / uCols)) + clamp(st, 0.0, 1.0) * vec2(1.0, span)) * uTileSize / uAtlasSize;
  vec3 tile = texture2D(uAtlas, tuv).rgb;

  // 6. Wiersz listy (tytuł i kategoria). Pojawia się pod koniec przejścia, kiedy ma już swój kształt.
  vec2 ruv = (vec2(mod(i, uRowCols), floor(i / uRowCols)) + t) * uRowSize / uRowsSize;
  vec4 row = texture2D(uRows, ruv, -0.5) * smoothstep(0.5, 1.0, m);

  float focus = max(hv, mix(1.0, smoothstep(1.3, 0.35, length(p)), uFocus));
  tile = dim(tile, 1.0, focus);
  row.rgb = dim(row.rgb, row.a, focus);

  // 7. Wiersz pod kursorem: tekst w kolorze akcentu i lekko jaśniejsze tło.
  float lum = dot(row.rgb, vec3(0.299, 0.587, 0.114)) / max(row.a, 1e-3);
  lum = mix(lum, 1.0 - lum, uLight); // w jasnym motywie tytuł jest ciemny
  row.rgb = mix(row.rgb, uAccent * row.a, hv * m * step(uThumb.z, t.x) * smoothstep(0.35, 0.75, lum));
  vec3 c = row.rgb + col * (1.0 - row.a) + hv * m * mix(0.025, -0.05, uLight);
  c = mix(c, tile, inTile);

  // 8. Kafel pod kursorem: obrys obrazka w kolorze akcentu.
  vec2 tsz = size * (sub.zw - sub.xy);
  vec2 lp = clamp(st, 0.0, 1.0) * tsz;
  float ih = tsz.y * uImgRatio / span;
  float edge = min(min(lp.x, tsz.x - lp.x), min(lp.y, ih - lp.y));
  c = mix(c, uAccent, hv * (1.0 - m) * inTile * step(lp.y, ih) * (1.0 - smoothstep(px * 2.0, px * 3.0, edge)));

  return mix(col, c, has);
}

// Treść strony w punkcie p. Ta sama soczewka co siatka, tylko łagodniejsza, żeby zdanie dało się przeczytać.
vec4 page(vec2 p) {
  vec2 d = p - uBall.xy;
  float br = length(d) / max(uBall.z, 1e-4);
  if (br < 1.0) p = uBall.xy + d * (1.0 - uBall.w * (1.0 - br * br));
  float r2 = dot(p, p);
  vec2 q = p * (1.0 + uPageLens.x * r2 + 0.35 * uPageLens.x * uPageLens.x * r2 * r2);
  float s = 0.5 * min(uRes.x, uRes.y) / uDpr;
  vec2 f = (vec2(q.x, -q.y) * s + vec2(0.0, uPageLens.z)) / uPageLens.y;
  vec2 uv = (f - uPageBox.xy) / uPageBox.zw;
  vec2 in2 = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  return texture2D(uPage, uv) * in2.x * in2.y;
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / (0.5 * min(uRes.x, uRes.y));
  // aberracja chromatyczna: czerwony próbkowany odrobinę dalej od środka, niebieski bliżej
  // (w liście słabsza, żeby litery nie miały kolorowych obwódek)
  float ab = 0.012 * dot(p, p) * (0.3 + uLens) * (1.0 - 0.75 * uMorph) * (1.0 - 0.65 * uLight);
  vec3 c = vec3(scene(p * (1.0 + ab)).r, scene(p).g, scene(p * (1.0 - ab)).b);
  float v = smoothstep(2.3, 0.6, length(p));                                // winieta
  c = mix(c * mix(0.12, 1.0, v), mix(uBg * 0.88, c, mix(0.3, 1.0, v)), uLight);
  // 23 px u góry zajmuje linijka: treść chowa się pod nią
  if (uPageLens.w > 0.5 && gl_FragCoord.y < uRes.y - 23.0 * uDpr) {
    // lekkie rozszczepienie kolorów na literach, mocniejsze przy brzegach i w lupie
    float ha = 0.001 * min(dot(p, p), 1.2) * (1.0 + 3.0 * uPageLens.x);
    vec4 hr = page(p * (1.0 + ha)), hg = page(p), hb = page(p * (1.0 - ha));
    c = c * (1.0 - vec3(hr.a, hg.a, hb.a)) + vec3(hr.r, hg.g, hb.b);
    float rim = abs(length(p - uBall.xy) - uBall.z) * 0.5 * min(uRes.x, uRes.y);
    c = mix(c, uInk, (1.0 - smoothstep(0.0, 1.6, rim)) * step(1e-3, uBall.z) * uBall.w * 1.4 * (1.0 - hg.a));
  }
  c += (hash(gl_FragCoord.xy + fract(uTime * 7.0) * 91.0) - 0.5) * 0.015;   // ziarno filmu (słabe: przy okazji maskuje schodki w ciemnych przejściach)
  gl_FragColor = vec4(c, 1.0);
}
`

export interface Palette {
  bg: [number, number, number]
  accent: [number, number, number]
  ink: [number, number, number]
  light: boolean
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
  rects: Float32Array // 4 liczby na projekt
  hover: number
  hoverAmt: number
  morph: number
  focus: number
  page: 'hero' | 'rest' // którą treść pokazać
  pageLens: [number, number, number, number]
  ball: [number, number, number, number]
}

export interface Renderer {
  draw(u: FrameUniforms): void
  resize(width: number, height: number): void
  /** Nowy atlas wierszy listy (po zmianie szerokości ekranu). */
  setRows(rows: Rows): void
  /** Obrazek z treścią i jego miejsce (px CSS od środka kadru). */
  setPage(id: 'hero' | 'rest', canvas: HTMLCanvasElement, box: [number, number, number, number]): void
  /** Nowe kolory i atlas kafli (po zmianie motywu). */
  setTheme(atlas: Atlas, colors: Palette): void
}

export function createRenderer(gl: WebGLRenderingContext, atlas: Atlas, rows: Rows, count: number, colors: Palette): Renderer {
  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type)!
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'Błąd shadera')
    return sh
  }
  const prog = gl.createProgram()!
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT))
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, frag(count)))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'Błąd programu')
  gl.useProgram(prog)

  // trójkąt większy niż ekran: pokrywa cały kadr jednym rysowaniem
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const aPos = gl.getAttribLocation(prog, 'aPos')
  gl.enableVertexAttribArray(aPos)
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

  const aniso = gl.getExtension('EXT_texture_filter_anisotropic')
  /** Tekstura z mipmapami (ostre miniatury przy oddaleniu). */
  function texture(unit: number, source: HTMLCanvasElement, premultiply: boolean) {
    const tex = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    // wiersze listy mają przezroczyste tło: z przemnożoną alfą mipmapy nie robią ciemnych obwódek wokół liter
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    if (aniso) {
      const max = gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number
      gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, max))
    }
    gl.activeTexture(gl.TEXTURE0)
    return tex
  }

  const u = (name: string) => gl.getUniformLocation(prog, name)
  let atlasTex: WebGLTexture | null = null
  function setTheme(a: Atlas, c: Palette) {
    if (atlasTex) gl.deleteTexture(atlasTex)
    atlasTex = texture(0, a.canvas, false)
    gl.uniform2f(u('uAtlasSize'), a.canvas.width, a.canvas.height)
    gl.uniform2f(u('uTileSize'), a.tileW, a.tileH)
    gl.uniform1f(u('uCols'), a.cols)
    gl.uniform3f(u('uBg'), ...c.bg)
    gl.uniform3f(u('uAccent'), ...c.accent)
    gl.uniform3f(u('uInk'), ...c.ink)
    gl.uniform1f(u('uLight'), c.light ? 1 : 0)
  }
  setTheme(atlas, colors)
  gl.uniform1i(u('uAtlas'), 0)
  gl.uniform1f(u('uImgRatio'), TILE.img / TILE.h)
  gl.uniform1i(u('uRows'), 1)

  let rowsTex: WebGLTexture | null = null
  function setRows(r: Rows) {
    if (rowsTex) gl.deleteTexture(rowsTex)
    rowsTex = texture(1, r.canvas, true)
    gl.uniform2f(u('uRowsSize'), r.canvas.width, r.canvas.height)
    gl.uniform2f(u('uRowSize'), r.rowW, r.rowH)
    gl.uniform1f(u('uRowCols'), r.cols)
    gl.uniform4f(u('uThumb'), ...r.thumb)
  }
  setRows(rows)

  // treść hero i About: osobne tekstury bez mipmap (dowolny rozmiar)
  const pageTex: Partial<Record<'hero' | 'rest', { tex: WebGLTexture | null; box: [number, number, number, number] }>> = {}
  gl.uniform1i(u('uPage'), 2)
  function setPage(id: 'hero' | 'rest', canvas: HTMLCanvasElement, box: [number, number, number, number]) {
    gl.activeTexture(gl.TEXTURE2)
    const old = pageTex[id]
    const tex = old ? old.tex : gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    if (!old) {
      for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR)
      for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE)
    }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.activeTexture(gl.TEXTURE0)
    pageTex[id] = { tex, box }
  }

  const loc = {
    res: u('uRes'), dpr: u('uDpr'), offset: u('uOffset'), zoom: u('uZoom'), lens: u('uLens'), cell: u('uCell'),
    time: u('uTime'), focus: u('uFocus'), rect: u('uRect'), hover: u('uHover'), hoverAmt: u('uHoverAmt'), morph: u('uMorph'),
    pageLens: u('uPageLens'), pageBox: u('uPageBox'), ball: u('uBall'),
  }

  return {
    setRows,
    setTheme,
    setPage,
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
      gl.uniform1f(loc.focus, f.focus)
      gl.uniform4fv(loc.rect, f.rects)
      gl.uniform1f(loc.hover, f.hover)
      gl.uniform1f(loc.hoverAmt, f.hoverAmt)
      gl.uniform1f(loc.morph, f.morph)
      const shown = pageTex[f.page]
      if (shown) {
        gl.activeTexture(gl.TEXTURE2)
        gl.bindTexture(gl.TEXTURE_2D, shown.tex)
        gl.activeTexture(gl.TEXTURE0)
        gl.uniform4f(loc.pageBox, ...shown.box)
      }
      gl.uniform4f(loc.pageLens, ...f.pageLens)
      gl.uniform4f(loc.ball, ...f.ball)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}
