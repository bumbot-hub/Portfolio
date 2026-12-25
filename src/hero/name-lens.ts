// Imię w hero oglądane przez szklaną kulę: pod kursorem litery się powiększają, a w spoczynku
// napis stoi płasko i wygląda jak zwykły tekst.
//
// Jak to działa: napis z HTML rysujemy raz na niewidocznym canvasie (litera po literze, dokładnie tam,
// gdzie ułożyła je przeglądarka). Shader WebGL pokazuje ten obrazek, a w kółku wokół kursora
// bierze piksele bliżej środka kółka, więc wszystko w nim rośnie. Tekst w HTML zostaje (przezroczysty)
// dla czytników ekranu, wyszukiwarek i zaznaczania.
// Bez WebGL albo przy ograniczeniu ruchu w systemie nic się nie dzieje: widać zwykły tekst.

import { reducedMotion as red } from '../lib/motion'
import { rgb01, token } from '../lib/tokens'

const ZOOM = 1.32 // powiększenie na środku kuli
const RADIUS = 0.62 // promień kuli jako część wielkości fontu
const FOLLOW = 0.22 // jak szybko kula dogania kursor (0–1 na klatkę)

const VERT = /* glsl */ `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uText;
uniform vec2 uRes;    // rozmiar canvasa (piksele urządzenia)
uniform vec2 uMouse;  // środek kuli (piksele urządzenia, oś Y od dołu)
uniform float uR;     // promień kuli
uniform float uK;     // siła: 0 = płasko, 1 - 1/ZOOM = pełne powiększenie
uniform vec3 uInk;
uniform vec3 uRim;

// w kuli bierzemy piksel bliżej środka: f < 1 na środku (powiększenie), f = 1 na brzegu (bez szwu)
float at(vec2 frag, float k) {
  vec2 d = frag - uMouse;
  float r = length(d) / max(uR, 1.0);
  float f = r < 1.0 ? 1.0 - k * (1.0 - r * r) : 1.0;
  return texture2D(uText, (uMouse + d * f) / uRes).a;
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  // lekkie rozszczepienie kolorów w szkle: czerwony powiększony odrobinę mocniej, niebieski słabiej
  float a = at(frag, uK);
  float ar = at(frag, uK * 1.04);
  float ab = at(frag, uK * 0.96);
  vec3 col = vec3(uInk.r * ar, uInk.g * a, uInk.b * ab);
  float alpha = max(a, max(ar, ab));

  // cienki brzeg kuli
  float r = length(frag - uMouse) / max(uR, 1.0);
  float rim = (1.0 - smoothstep(0.0, 1.6 / max(uR, 1.0), abs(r - 1.0))) * step(0.5, uR) * (uK / 0.25);
  col = mix(col, uRim, rim * 0.35 * (1.0 - alpha));
  alpha = max(alpha, rim * 0.35);
  gl_FragColor = vec4(col, alpha);
}
`

export interface NameLens {
  /** Klatka animacji; rysuje tylko wtedy, gdy coś się zmieniło. */
  frame(): void
  /** Po zmianie rozmiaru okna: ułóż napis od nowa. */
  layout(): void
  /** Po zmianie motywu: kolor napisu z tokenu. */
  setTheme(): void
}

export function createNameLens(el: HTMLElement): NameLens | null {
  if (red) return null
  const canvas = document.createElement('canvas')
  canvas.className = 'hn-lens'
  canvas.setAttribute('aria-hidden', 'true')
  const gl = canvas.getContext('webgl', { premultipliedAlpha: false, antialias: false })
  if (!gl) return null

  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type)!
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'Błąd shadera')
    return sh
  }
  const prog = gl.createProgram()!
  try {
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'Błąd programu')
  } catch (err) {
    console.error(err)
    return null
  }
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const aPos = gl.getAttribLocation(prog, 'aPos')
  gl.enableVertexAttribArray(aPos)
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true) // canvas ma oś Y w dół, WebGL w górę
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  const u = (n: string) => gl.getUniformLocation(prog, n)
  const loc = { res: u('uRes'), mouse: u('uMouse'), r: u('uR'), k: u('uK') }
  gl.uniform1i(u('uText'), 0)
  const ink = () => {
    gl.uniform3f(u('uInk'), ...rgb01(token('--ink')))
    gl.uniform3f(u('uRim'), ...rgb01(token('--ink')))
  }
  ink()

  el.append(canvas)
  el.classList.add('lensed') // CSS: tekst przezroczysty, widać canvas

  const text = document.createElement('canvas')
  const tg = text.getContext('2d')!
  let pad = 0, dpr = 1, size = 0
  // kula: gdzie jest (px CSS względem canvasa), dokąd zmierza, jak bardzo jest „włączona” (0–1)
  const s = { x: 0, y: 0, tx: 0, ty: 0, on: 0, want: 0, dirty: true, placed: false }

  /** Rysuje napis litera po literze w miejscach, które wyliczyła przeglądarka. */
  function layout() {
    const cs = getComputedStyle(el)
    size = parseFloat(cs.fontSize) || 100
    pad = Math.ceil(size * RADIUS * 1.2) // zapas: kula może wyjść poza napis
    dpr = Math.min(devicePixelRatio || 1, 2)
    const box = el.getBoundingClientRect()
    const w = box.width + pad * 2, h = box.height + pad * 2
    Object.assign(canvas.style, { left: `${-pad}px`, top: `${-pad}px`, width: `${w}px`, height: `${h}px` })
    canvas.width = text.width = Math.round(w * dpr)
    canvas.height = text.height = Math.round(h * dpr)

    tg.setTransform(dpr, 0, 0, dpr, 0, 0)
    tg.clearRect(0, 0, w, h)
    tg.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
    tg.fillStyle = '#fff'
    tg.textBaseline = 'alphabetic'
    const ascent = tg.measureText('Kg').fontBoundingBoxAscent || size * 0.9
    const node = Array.from(el.childNodes).find((c) => c.nodeType === Node.TEXT_NODE && c.textContent?.trim())
    const str = node?.textContent ?? ''
    const range = document.createRange()
    for (let i = 0; i < str.length; i++) {
      const ch = str[i]!
      if (!ch.trim() || !node) continue
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      const r = range.getBoundingClientRect()
      tg.fillText(ch, r.left - box.left + pad, r.top - box.top + pad + ascent)
    }

    gl!.viewport(0, 0, canvas.width, canvas.height)
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, text)
    gl!.uniform2f(loc.res, canvas.width, canvas.height)
    s.dirty = true
  }

  // kursor: kula włącza się tylko blisko napisu
  const near = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect()
    const x = e.clientX - b.left, y = e.clientY - b.top
    const inside = x > pad * 0.4 && y > pad * 0.4 && x < b.width - pad * 0.4 && y < b.height - pad * 0.4
    s.tx = x
    s.ty = y
    if (!s.placed || s.on < 0.02) {
      s.x = x
      s.y = y
      s.placed = true
    }
    s.want = inside ? 1 : 0
  }
  addEventListener('pointermove', near, { passive: true })
  addEventListener('pointerdown', near, { passive: true })
  const off = () => {
    s.want = 0
  }
  addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'mouse') off()
  })
  addEventListener('pointercancel', off)
  document.documentElement.addEventListener('mouseleave', off)
  addEventListener('scroll', off, { passive: true })

  return {
    layout,
    setTheme() {
      ink()
      s.dirty = true
    },
    frame() {
      const moving = Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) > 0.05 && s.on > 0
      const fading = Math.abs(s.want - s.on) > 0.002
      if (!moving && !fading && !s.dirty) return
      s.x += (s.tx - s.x) * FOLLOW
      s.y += (s.ty - s.y) * FOLLOW
      s.on += (s.want - s.on) * 0.16
      if (!fading) s.on = s.want
      s.dirty = false
      const e = 1 - (1 - s.on) ** 3 // kula „wyrasta” i znika płynnie
      gl!.clearColor(0, 0, 0, 0)
      gl!.clear(gl!.COLOR_BUFFER_BIT)
      gl!.uniform2f(loc.mouse, s.x * dpr, canvas.height - s.y * dpr)
      gl!.uniform1f(loc.r, size * RADIUS * dpr * e)
      gl!.uniform1f(loc.k, (1 - 1 / ZOOM) * e)
      gl!.drawArrays(gl!.TRIANGLES, 0, 3)
    },
  }
}
