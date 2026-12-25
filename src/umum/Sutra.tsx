import { useEffect, useRef } from 'react'
import type { Jalur } from '../risiko/jenis'

const VERTEKS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'

// Tiap lembar kain punya tepi melengkung yang menangkap cahaya dan lipatan di dalamnya.
const KAIN = `
precision highp float;
uniform vec2 u; uniform float t;
vec3 lembar(vec3 latar, vec2 p, float letak, float fase, vec3 dasar, vec3 kilau, float skala){
  float tepi = letak + skala*(.30*sin(p.y*2.3 + fase + t*.10) + .10*sin(p.y*4.7 - fase*1.7 - t*.07));
  float d = (tepi - p.x)/skala;
  float dalam = smoothstep(0., .006, d);
  latar *= 1. - .6*exp(min(d,0.)*9.)*(1.-dalam);
  d = max(d, 0.);
  float g = d*7.5 + sin(p.y*2.1 + fase*2. + t*.09)*1.5 + p.y*1.4;
  float lipat = .5 + .5*sin(g);
  float halus = pow(lipat, 7.);
  float sorot = .55 + .45*sin(p.y*3.1 + fase*3. - t*.12);
  vec3 c = dasar*(.16 + .75*lipat*lipat);
  c += kilau*halus*.36*sorot;
  c += kilau*(exp(-d*85.)*.85 + exp(-d*13.)*.20)*sorot;
  return mix(latar, c, dalam);
}`

// Hero: tiga lembar di tiap sisi.
const HERO = `
void main(){
  vec2 s = gl_FragCoord.xy/u;
  float rasio = u.x/u.y;
  float skala = clamp(rasio*.62, .3, 1.);
  vec3 malam = vec3(.078,.086,.059), hijau = vec3(.40,.45,.27), tua = vec3(.24,.27,.17), semangka = vec3(.62,.20,.28);
  vec3 pasir = vec3(.95,.90,.80), muda = vec3(.76,.81,.58), pink = vec3(1.,.50,.58);
  vec3 c = malam;
  float y = s.y - .5;
  vec2 kiri = vec2(s.x*rasio, y), kanan = vec2((1.-s.x)*rasio, -y*.9 + .2);
  c = lembar(c, kiri, .50*skala, .4, tua, muda, skala);
  c = lembar(c, kiri, .27*skala, 2.3, semangka, pink, skala);
  c = lembar(c, kiri, .06*skala, 4.2, hijau, pasir, skala);
  c = lembar(c, kanan, .44*skala, 3.4, tua, pasir, skala);
  c = lembar(c, kanan, .22*skala, 5.6, hijau, muda, skala);
  c = lembar(c, kanan, .02*skala, 1.1, semangka, pink, skala);
  float jauh = length((s-vec2(.5,.45))*vec2(1.,.62));
  c = mix(malam, c, smoothstep(.20,.42,jauh));
  c = mix(malam, c, smoothstep(0.,.14,s.y));
  gl_FragColor = vec4(c,1.);
}`

// Hasil: sutra sewarna putusan membingkai piringan di kanan. Sisi kiri tetap gelap untuk teks.
const HASIL = `
uniform vec3 dasar; uniform vec3 kilau;
void main(){
  vec2 s = gl_FragCoord.xy/u;
  float rasio = u.x/u.y;
  float lebar = smoothstep(.9, 1.4, rasio);
  float skala = mix(.42, 1., lebar);
  vec3 malam = vec3(.078,.086,.059);
  vec3 c = malam;
  float y = s.y - .5;
  vec2 kanan = vec2((1.-s.x)*rasio, -y*.9 + .2);
  c = lembar(c, kanan, .86*skala, 3.0, dasar*.75, kilau*.8, skala);
  c = lembar(c, kanan, .50*skala, 5.2, dasar*1.25, kilau*1.15, skala);
  c = lembar(c, kanan, .10*skala, 1.3, dasar, kilau, skala);
  vec2 pusat = mix(vec2(.5,.52), vec2(.745,.585), lebar);
  float jauh = length((s - pusat)*vec2(rasio, 1.));
  c = mix(malam, c, mix(.55, 1., lebar)*smoothstep(.27, .50, jauh));
  c = mix(malam, c, smoothstep(.16, .38, s.y));
  gl_FragColor = vec4(c,1.);
}`

const WARNA: Record<Jalur, [dasar: number[], kilau: number[]]> = {
  setujui: [[.40, .45, .27], [.76, .81, .58]],
  tinjau: [[.52, .45, .33], [.95, .90, .80]],
  tolak: [[.66, .20, .29], [1, .50, .58]],
}

function siapkan(gl: WebGLRenderingContext, jalur?: Jalur) {
  const program = gl.createProgram()
  for (const [jenis, sumber] of [[gl.VERTEX_SHADER, VERTEKS], [gl.FRAGMENT_SHADER, KAIN + (jalur ? HASIL : HERO)]] as const) {
    const s = gl.createShader(jenis)
    if (!s) return null
    gl.shaderSource(s, sumber)
    gl.compileShader(s)
    gl.attachShader(program, s)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const a = gl.getAttribLocation(program, 'a')
  gl.enableVertexAttribArray(a)
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
  if (jalur) {
    gl.uniform3fv(gl.getUniformLocation(program, 'dasar'), WARNA[jalur][0])
    gl.uniform3fv(gl.getUniformLocation(program, 'kilau'), WARNA[jalur][1])
  }
  return { u: gl.getUniformLocation(program, 'u'), t: gl.getUniformLocation(program, 't') }
}

/** Latar sutra untuk hero, atau untuk hasil bila `jalur` diisi. Tanpa WebGL, gradasi CSS di belakangnya tetap terlihat. */
export function Sutra({ diam, jalur }: { diam: boolean; jalur?: Jalur }) {
  const kanvas = useRef<HTMLCanvasElement>(null)
  const waktu = useRef(14)

  useEffect(() => {
    const c = kanvas.current
    const gl = c?.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' })
    const lokasi = c && gl ? siapkan(gl, jalur) : null
    if (!c || !gl || !lokasi) {
      if (c) c.hidden = true
      return
    }
    let bingkai = 0, sebelum = 0, terlihat = true
    let mutu = 1, lambat = 0, terlaluBerat = false

    const gambar = () => {
      gl.uniform2f(lokasi.u, c.width, c.height)
      gl.uniform1f(lokasi.t, waktu.current)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    const sesuaikan = () => {
      const skala = Math.min(devicePixelRatio, 1.5) * mutu
      c.width = Math.max(1, Math.round(c.clientWidth * skala))
      c.height = Math.max(1, Math.round(c.clientHeight * skala))
      gl.viewport(0, 0, c.width, c.height)
      gambar()
    }
    // Perangkat tanpa GPU: turunkan resolusi dulu, lalu berhenti di gambar diam bila tetap berat.
    const jagaKelancaran = (jeda: number) => {
      lambat = jeda > 45 ? lambat + 1 : Math.max(0, lambat - 1)
      if (lambat < 12) return
      lambat = 0
      if (mutu > 0.4) {
        mutu *= 0.6
        sesuaikan()
      } else terlaluBerat = true
    }
    const putar = (kini: number) => {
      if (sebelum) jagaKelancaran(kini - sebelum)
      if (terlaluBerat) return
      waktu.current += sebelum ? Math.min((kini - sebelum) / 1000, 0.1) * 2.4 : 0
      sebelum = kini
      gambar()
      bingkai = requestAnimationFrame(putar)
    }
    const atur = () => {
      cancelAnimationFrame(bingkai)
      sebelum = 0
      if (!diam && !terlaluBerat && terlihat && !document.hidden) bingkai = requestAnimationFrame(putar)
    }
    const ukur = new ResizeObserver(sesuaikan)
    const lihat = new IntersectionObserver(([e]) => {
      terlihat = e.isIntersecting
      atur()
    })
    const hilang = (e: Event) => {
      e.preventDefault()
      cancelAnimationFrame(bingkai)
      c.hidden = true
    }
    ukur.observe(c)
    lihat.observe(c)
    document.addEventListener('visibilitychange', atur)
    c.addEventListener('webglcontextlost', hilang)
    atur()
    return () => {
      cancelAnimationFrame(bingkai)
      ukur.disconnect()
      lihat.disconnect()
      document.removeEventListener('visibilitychange', atur)
      c.removeEventListener('webglcontextlost', hilang)
    }
  }, [diam, jalur])

  return <canvas ref={kanvas} className="sutra" aria-hidden="true" />
}
