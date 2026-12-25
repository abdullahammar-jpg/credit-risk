const LEMBAR = ['pink', 'hijau', 'malam'] // urutan masuk, sekaligus dari bawah ke atas
const JEDA = 70
const HALUS = 'cubic-bezier(.72, 0, .18, 1)'
const LUAR = 135 // vh, cukup jauh supaya lembar yang miring pun tidak terlihat

const selesai = (a: Animation[]) => Promise.all(a.map((x) => x.finished))
/** Menunggu halaman baru selesai disusun, supaya tirai tidak terangkat dengan patah-patah. */
const tenang = () => new Promise<void>((ok) => {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if ('requestIdleCallback' in window) requestIdleCallback(() => ok(), { timeout: 400 })
    else setTimeout(ok, 60)
  }))
})

/**
 * Lembar sutra menutup layar, halaman diganti di baliknya, lalu lembar itu terangkat.
 * Hanya transform yang dianimasikan, jadi tetap mulus saat halaman baru sedang disusun.
 * `arah` 1 menyapu ke atas, -1 ke bawah.
 */
export async function tirai(ganti: () => Promise<void>, arah: 1 | -1) {
  const wadah = document.createElement('div')
  wadah.className = 'tirai'
  wadah.setAttribute('aria-hidden', 'true')
  wadah.innerHTML = LEMBAR.map((n) => `<div class="tirai-lembar tirai-${n}"></div>`).join('')
  const lembar = [...wadah.children] as HTMLElement[]
  lembar[2].innerHTML = '<svg viewBox="0 0 18 16"><rect width="18" height="4" rx="2" class="logo-tolak"/><rect y="6" width="13" height="4" rx="2" class="logo-tinjau"/><rect y="12" width="8" height="4" rx="2" class="logo-setujui"/></svg>'
  document.body.append(wadah)

  const miring = (i: number) => (i % 2 ? 5 : -5) * arah
  try {
    const masuk = lembar.map((el, i) => el.animate(
      [{ transform: `translateY(${LUAR * arah}vh) rotate(${miring(i)}deg)` }, { transform: 'none' }],
      { duration: 620, delay: i * JEDA, easing: HALUS, fill: 'both' },
    ))
    const garis = [...wadah.querySelectorAll('rect')].map((el, i) => el.animate(
      [{ transform: 'scaleX(0)' }, { transform: 'none' }],
      { duration: 420, delay: 430 + i * 80, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'both' },
    ))
    await selesai([...masuk, ...garis])
    await ganti()
    await tenang()

    wadah.style.pointerEvents = 'none' // halaman baru sudah bisa dipakai begitu terlihat
    document.getElementById('root')!.animate([{ transform: `translateY(${10 * arah}vh)` }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.16, 1, .3, 1)', delay: 120, fill: 'backwards' })
    await selesai(lembar.map((el, i) => el.animate(
      [{ transform: 'none' }, { transform: `translateY(${-LUAR * arah}vh) rotate(${miring(i)}deg)` }],
      { duration: 760, delay: (LEMBAR.length - 1 - i) * JEDA, easing: HALUS, fill: 'both' },
    )))
  } finally {
    wadah.remove()
  }
}
