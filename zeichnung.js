/* Alle Bilder der Seite. Alles liegt auf einem Raster von 400 x 640 Einheiten;
   Hintergründe reichen weit darüber hinaus, damit sie jeden Bildschirm füllen. */
const BILD = (() => {
  const NAVY = "#1c2a57", CREME = "#fbeedd", KORALLE = "#d9432f", TERRA = "#d96c4d";

  // Zufall mit festem Startwert: das Bild sieht jedes Mal gleich aus
  const wuerfel = a => () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const reihe = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  const r1 = n => Math.round(n * 10) / 10;

  /* ---------- Bühne: Wand, Tisch, Boxen ---------- */
  function stern(x, y, r) {
    let s = "";
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * Math.PI * 2 / 5, h = Math.PI / 5;
      const spitze = [r1(Math.cos(a) * r), r1(Math.sin(a) * r)];
      const li = [r1(Math.cos(a - h) * r * .42), r1(Math.sin(a - h) * r * .42)];
      const re = [r1(Math.cos(a + h) * r * .42), r1(Math.sin(a + h) * r * .42)];
      s += `<path d="M0 0L${li}L${spitze}Z" fill="#fff3dc"/><path d="M0 0L${re}L${spitze}Z" fill="#d9bfa6"/>`;
    }
    return `<path d="M${x} ${y - r}V-900" stroke="#6d7bb0" stroke-width="1"/><g transform="translate(${x} ${y})">${s}</g>`;
  }

  function zweig(x, y, laenge, winkel, seed) {
    const z = wuerfel(seed);
    let hell = "", dunkel = "";
    const ast = (ax, ay, l, w, n) => {
      for (let i = 0; i < n; i++) {
        const t = i / n, px = ax + Math.cos(w) * l * t, py = ay + Math.sin(w) * l * t;
        for (const seite of [-1, 1]) {
          const nw = w + seite * (.75 + z() * .25), nl = 17 * (1 - t * .45) * (.8 + z() * .4);
          const d = `M${r1(px)} ${r1(py)}l${r1(Math.cos(nw) * nl)} ${r1(Math.sin(nw) * nl)}`;
          seite < 0 ? hell += d : dunkel += d;
        }
      }
      dunkel += `M${r1(ax)} ${r1(ay)}l${r1(Math.cos(w) * l)} ${r1(Math.sin(w) * l)}`;
    };
    const w = winkel * Math.PI / 180;
    ast(0, 0, laenge, w, 26);
    ast(Math.cos(w) * laenge * .3, Math.sin(w) * laenge * .3, laenge * .5, w - .75, 14);
    ast(Math.cos(w) * laenge * .42, Math.sin(w) * laenge * .42, laenge * .46, w + .7, 13);
    const b = (t, dx, dy) => {
      const bx = Math.cos(w) * laenge * t + dx, by = Math.sin(w) * laenge * t + dy;
      return `<circle cx="${r1(bx)}" cy="${r1(by)}" r="6" fill="${KORALLE}"/><circle cx="${r1(bx - 2)}" cy="${r1(by - 2)}" r="1.8" fill="#ffc9b5"/>`;
    };
    return `<g transform="translate(${x} ${y})" stroke-linecap="round" fill="none">
      <path d="${dunkel}" stroke="#1d2a5c" stroke-width="3" transform="translate(5 6)" opacity=".5"/>
      <path d="${dunkel}" stroke="#2b5d4c" stroke-width="2.6"/><path d="${hell}" stroke="#4b8a6c" stroke-width="2.6"/>
      ${b(.3, 5, 5)}${b(.35, -6, 8)}${b(.27, -5, -4)}</g>`;
  }

  function box({ id, w, h, d, lh, by = 520, vorn, seite, deckel, deckelVorn, deckelSeite, innen, schmuckVorn = "", schmuckDeckel = "" }) {
    const x0 = 200 - w / 2, x1 = 200 + w / 2, yt = by - h, k = d * .5, u = 7;
    const lx0 = x0 - u, lx1 = x1 + u, ly = yt - 7;
    return {
      yt, ly, lx0, lx1, k,
      hinten: `<g id="${id}-hinten">
        <path id="${id}-schatten" d="M${x0 + 8} ${by + 3}L${x1} ${by + 3}L${x1 + w * .3} ${by - 30}L${x1 - 20} ${by - 60}Z" fill="#22305f"/>
        <path d="M${x0} ${yt + 1}L${x1} ${yt + 1}L${x1 - k} ${yt - d}L${x0 + k} ${yt - d}Z" fill="${innen}"/>
        <path d="M${x0 + k} ${yt - d}L${x1 - k} ${yt - d}L${x1 - k * .35} ${yt - d * .35}L${x0 + k * .35} ${yt - d * .35}Z" fill="#000" opacity=".18"/></g>`,
      vorn: `<g id="${id}-vorn"><defs><linearGradient id="${id}-g"><stop stop-color="${vorn}"/><stop offset="1" stop-color="${seite}"/></linearGradient><clipPath id="${id}-c"><path d="M${x0} ${yt}h${w}v${h}h${-w}z"/></clipPath></defs>
        <path d="M${x0} ${yt}h${w}v${h}h${-w}z" fill="url(#${id}-g)"/><g clip-path="url(#${id}-c)">${schmuckVorn}
        <path d="M${x0} ${yt}h${w}v${lh + 6}h${-w}z" fill="${NAVY}" opacity=".13"/>
        <path d="M${x1 - w * .16} ${yt}h${w}v${h}h${-w}z" fill="${NAVY}" opacity=".07"/></g></g>`,
      deckel: `<g id="${id}-deckel"><defs><linearGradient id="${id}-dg"><stop stop-color="${deckelVorn}"/><stop offset="1" stop-color="${deckelSeite}"/></linearGradient><clipPath id="${id}-dc"><path d="M${lx0} ${ly + lh}V${ly}L${lx0 + k} ${ly - d}H${lx1 - k}L${lx1} ${ly}V${ly + lh}Z"/></clipPath></defs>
        <path d="M${lx0} ${ly}L${lx1} ${ly}L${lx1 - k} ${ly - d}L${lx0 + k} ${ly - d}Z" fill="${deckel}"/>
        <path d="M${lx0} ${ly}H${lx1}v${lh}H${lx0}z" fill="url(#${id}-dg)"/>
        <g clip-path="url(#${id}-dc)">${schmuckDeckel}</g>
        <path d="M${lx0} ${ly + .6}H${lx1}" stroke="#fff" stroke-width="1.4" opacity=".6"/></g>`
    };
  }

  function dinge() {
    // Nullpunkt jeweils unten in der Mitte
    const schatten = (w) => `<ellipse cx="7" cy="-1" rx="${w}" ry="4.5" fill="#22305f" opacity=".8"/>`;
    return `
    <g id="d-stift" class="ding">${schatten(20)}
      <path d="M-8-52C-8-62 4-70 8-68V-34H-8Z" fill="#d23c4a"/><path d="M2-66C5-69 8-69 8-68V-34H2Z" fill="#a92a3b"/>
      <path d="M-10-40H10V-26H-10Z" fill="#efc98a"/><path d="M4-40H10V-26H4Z" fill="#c99a5a"/>
      <path d="M-13-28H13V0H-13Z" fill="#2c3b74"/><path d="M5-28H13V0H5Z" fill="#1a2650"/><path d="M-10-26V-3" stroke="#7485c4" stroke-width="2"/></g>
    <g id="d-tiegel" class="ding">${schatten(33)}
      <path d="M-27-24H27V-5Q27 0 22 0H-22Q-27 0-27-5Z" fill="#fdf5ea"/><path d="M12-24H27V-5Q27 0 22 0H12Z" fill="#dccbbb"/>
      <path d="M-29-41Q-29-44-26-44H26Q29-44 29-41V-22H-29Z" fill="#efb3bd"/><path d="M13-44H26Q29-44 29-41V-22H13Z" fill="#d08f9d"/>
      <path d="M-26-41H22" stroke="#fff" stroke-width="2" opacity=".6"/><path d="M-14-12H8" stroke="#c9a08f" stroke-width="2"/></g>
    <g id="d-kerze" class="ding">${schatten(24)}
      <path d="M-19-46H19V-4Q19 0 15 0H-15Q-19 0-19-4Z" fill="#fff6e6"/><path d="M8-46H19V-4Q19 0 15 0H8Z" fill="#dfcdb8"/>
      <ellipse cy="-46" rx="19" ry="4.5" fill="#f3dcbf"/><path d="M0-47V-55" stroke="#3a2f35" stroke-width="2"/>
      <path d="M0-76C7-66 7-55 0-54C-7-55-6-65 0-76Z" fill="#ffb84d"/><path d="M0-67C3-62 3-56 0-55.500C-3-56-3-61 0-67Z" fill="#fff2c4"/>
      <path d="M-12-30H12V-14H-12Z" fill="${TERRA}"/></g>
    <g id="d-schluessel" class="ding"><g transform="rotate(-14)">
      <g transform="translate(3 4)" fill="none" stroke="#22305f" stroke-width="7" opacity=".7"><circle cx="-24" cy="-10" r="10"/><path d="M-14-10H24M12-10V0M21-10V2"/></g>
      <g fill="none" stroke="#c99a4c" stroke-width="7"><circle cx="-24" cy="-10" r="10"/><path d="M-14-10H25M12-10V0M21-10V2"/></g>
      <g fill="none" stroke="#f6dca0" stroke-width="2"><path d="M-32-15A10 10 0 0 1-19-18M-13-12H24"/></g>
      <path d="M-33-9C-44-2-50 0-54 3" fill="none" stroke="#fbeedd" stroke-width="2"/>
      <path d="M-56-2L-51 6L-60 34Q-66 41-74 37L-82 32Q-88 27-84 20Z" transform="translate(3 4)" fill="#22305f" opacity=".7"/>
      <path d="M-56-2L-51 6L-60 34Q-66 41-74 37L-82 32Q-88 27-84 20Z" fill="${KORALLE}"/>
      <circle cx="-56.500" cy="4.500" r="2.400" fill="${NAVY}"/>
      <text class="s-abril" x="-69" y="29" font-size="15" text-anchor="middle" fill="#fff" transform="rotate(27 -69 24)">12</text></g></g>`;
  }

  function buehne(name) {
    const b1 = box({ id: "b1", w: 236, h: 196, d: 46, lh: 42, vorn: "#fff4e4", seite: "#ecd6bd", deckel: "#fffaf0", deckelVorn: "#fdeedb", deckelSeite: "#e6cdb3", innen: "#a98d7c",
      schmuckVorn: `<g id="band-vorn"><path d="M184 300h32v240h-32z" fill="${KORALLE}"/><path d="M206 300h10v240h-10z" fill="#b83220"/></g>`,
      schmuckDeckel: `<g id="band-deckel"><path d="M184 380V317L187 260H213L216 317V380Z" fill="${KORALLE}"/><path d="M187 260H213L216 317H184Z" fill="#ea6148"/><path d="M206 317H216V380H206Z" fill="#b83220"/></g>` });
    const punkte = (x, y, w, h, f) => reihe(Math.ceil(h / 15), j => reihe(Math.ceil(w / 22), i => `<circle cx="${x + i * 22 + (j % 2) * 11}" cy="${y + j * 15}" r="2.700" fill="${f}"/>`));
    const b2 = box({ id: "b2", w: 186, h: 150, d: 36, lh: 34, vorn: "#f2c3cb", seite: "#dc9eab", deckel: "#fbdde1", deckelVorn: "#e9a9b5", deckelSeite: "#cd8495", innen: "#8d4f62",
      schmuckVorn: punkte(112, 380, 180, 150, "#fff0ee") });
    const b3 = box({ id: "b3", w: 122, h: 92, d: 25, lh: 24, vorn: "#e67c5c", seite: "#c65a3d", deckel: "#f39b7c", deckelVorn: "#d96c4d", deckelSeite: "#b34f34", innen: "#6d2c22",
      schmuckVorn: `<g fill="none" stroke="#ffd9c4" stroke-width="2" opacity=".75">${reihe(4, i => `<circle cx="200" cy="522" r="${14 + i * 13}"/>`)}</g>` });
    const b1ly = b1.ly;
    return `<defs>
      <linearGradient id="wand" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#2a3c78"/><stop offset="1" stop-color="#18234a"/></linearGradient>
      <linearGradient id="tisch" x1="0" y1="0" x2="1" y2=".6"><stop stop-color="#475aa0"/><stop offset="1" stop-color="#2b3a74"/></linearGradient></defs>
      <rect x="-900" y="-900" width="2200" height="1340" fill="url(#wand)"/>
      <g fill="#fff" opacity=".055"><path d="M196 150L262 132L262 232L196 250Z"/><path d="M272 129L338 111L338 211L272 229Z"/><path d="M196 262L262 244L262 344L196 362Z"/><path d="M272 241L338 223L338 323L272 341Z"/></g>
      ${stern(28, 176, 15)}${stern(374, 214, 19)}${stern(-88, 150, 30)}${stern(-210, 280, 22)}${stern(500, 130, 26)}${stern(620, 250, 34)}${stern(-330, 120, 26)}${stern(740, 140, 22)}
      <rect x="-900" y="438" width="2200" height="1400" fill="url(#tisch)"/><rect x="-900" y="438" width="2200" height="3" fill="#6b7dc0" opacity=".6"/>
      ${zweig(-26, 650, 150, -28, 4)}${zweig(424, 662, 150, 208, 9)}${zweig(-420, 560, 190, 12, 12)}${zweig(800, 580, 190, 172, 15)}
      <g id="box1">${b1.hinten}
        <g id="box2">${b2.hinten}
          <g id="box3">${b3.hinten}${b3.vorn}${b3.deckel}</g>
          <g id="b2-front">${b2.vorn}${b2.deckel}</g></g>
        <g id="b1-front">${b1.vorn}
          <g id="anhaenger" transform="translate(114 392) rotate(-7)"><path d="M0 8L10 0H62V44H10L0 36Z" fill="${NAVY}" opacity=".18" transform="translate(4 5)"/><path d="M0 8L10 0H62V44H10L0 36Z" fill="${TERRA}"/><circle cx="8" cy="22" r="3" fill="${CREME}"/><text class="s-hand" x="37" y="28" font-size="${name.length > 7 ? 12 : 16}" text-anchor="middle" fill="#fff">${name}</text></g>
          ${b1.deckel}
          <g id="schleife" transform="translate(200 ${b1ly})">
            <path id="s-links" d="M-4 4C-14 30-30 44-44 62L-30 62L-24 74C-12 52-2 30 4 8Z" fill="#b83220"/>
            <path id="s-zug" fill="none" stroke="${KORALLE}" stroke-width="19"/>
            <path id="s-zugkante" fill="none" stroke="#f0775f" stroke-width="3"/>
            <path id="s-ende" d="M-9.500-1H9.500V24L0 14L-9.500 24Z" fill="${KORALLE}"/>
            <g id="s-ohren"><path d="M0 0C-18-46-84-66-88-24C-90 12-34 16 0 0Z" fill="${KORALLE}"/><path d="M-10-4C-28-30-68-42-70-20C-70 0-34 4-10-4Z" fill="#a82a1a"/><path d="M0 0C-18-46-84-66-88-24C-70-54-24-34 0 0Z" fill="#ee6e55"/>
              <path d="M0 0C18-46 84-66 88-24C90 12 34 16 0 0Z" fill="${KORALLE}"/><path d="M10-4C28-30 68-42 70-20C70 0 34 4 10-4Z" fill="#8f2114"/><path d="M0 0C18-46 84-66 88-24C70-54 24-34 0 0Z" fill="#e25540"/></g>
            <path d="M-14-11Q0-17 14-11Q18 2 13 13Q0 18-13 13Q-18 2-14-11Z" fill="#e25540"/><path d="M4-15Q10-14 14-11Q18 2 13 13Q9 15 4 16Q9 0 4-15Z" fill="#b83220"/>
          </g></g></g>
      <g id="dinge" visibility="hidden">${dinge()}</g>`;
  }

  /* ---------- Die Karte: oben alles richtig, unten drei Fehler ---------- */
  function halb({ ring, wort, nr, id }) {
    const R = 84, my = -103, a0 = 145 * Math.PI / 180, a1 = 395 * Math.PI / 180;
    const p = a => `${r1(Math.cos(a) * R)} ${r1(my + Math.sin(a) * R)}`;
    return `<path id="ring-${id}" d="M${p(a0)}A${R} ${R} 0 1 1 ${p(a1)}" fill="none"/>
      <text class="s-ring" font-size="16.500" fill="${CREME}"><textPath href="#ring-${id}" textLength="364" lengthAdjust="spacing">${ring}</textPath></text>
      <text class="s-zahl" x="-4" y="${my + 21}" font-size="88" text-anchor="middle" fill="${CREME}">12</text>
      <text x="0" y="${my + 52}" font-size="18" text-anchor="middle" fill="${CREME}"><tspan class="s-abril">MyLittle</tspan><tspan class="s-duenn">${wort}</tspan></text>
      <text class="s-klein" x="-134" y="-199" font-size="9.500" fill="${CREME}">Geschenkkarte</text>
      <text class="s-klein" x="134" y="-199" font-size="9.500" text-anchor="end" fill="${CREME}">Nr. ${nr}</text>`;
  }

  function karte() {
    return `<defs>
      <linearGradient id="k-farbe" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e58062"/><stop offset="1" stop-color="#cd5e40"/></linearGradient>
      <linearGradient id="k-knick" gradientUnits="userSpaceOnUse"><stop stop-color="#b9a48f"/><stop offset=".12" stop-color="#fffaf1"/><stop offset=".4" stop-color="#f3e4d1"/><stop offset="1" stop-color="#dcc7b0"/></linearGradient>
      <clipPath id="k-vorn"><polygon id="k-vorn-p"/></clipPath><clipPath id="k-falt"><polygon id="k-falt-p"/></clipPath></defs>
      <g id="rahmen" visibility="hidden" fill="none"><rect x="57.500" y="135.500" width="285" height="429" rx="10" stroke="#fff6e8" stroke-width="9"/><path d="M63 559V148Q63 141 70 141H337" stroke="#c9ad93" stroke-width="2"/></g>
      <rect id="k-schatten" x="-148" y="-220" width="296" height="440" rx="16" fill="#0d1535" opacity=".5" visibility="hidden"/>
      <g id="k-lage" visibility="hidden"><g id="k-clip"><g id="k-bild" transform="translate(200 350)">
        <rect x="-148" y="-220" width="296" height="440" rx="16" fill="url(#k-farbe)"/>
        <path d="M-148-60L148-220H-132Q-148-220-148-204Z" fill="#fff" opacity=".06"/>
        <rect x="-147" y="-219" width="294" height="438" rx="15" fill="none" stroke="#ffc7ae" stroke-width="1.500" opacity=".7"/>
        <circle r="2.500" fill="${CREME}"/>
        <g>${halb({ id: "a", ring: "MONATE VOLLER ÜBERRASCHUNGEN", wort: "Box", nr: "2412 2026" })}</g>
        <g transform="rotate(180)">${halb({ id: "b", ring: "MONATE VOLLER ÜBERNACHTUNGEN", wort: "Bett", nr: "76530 97070" })}<g id="stift" fill="none" stroke="${NAVY}" stroke-width="3" stroke-linecap="round"></g></g>
      </g></g></g>
      <g id="k-rueck" visibility="hidden">
        <g transform="translate(7 11)"><g class="k-spiegel"><g clip-path="url(#k-falt)"><rect x="52" y="130" width="296" height="440" rx="16" fill="#0d1535" opacity=".28"/></g></g></g>
        <g class="k-spiegel"><g clip-path="url(#k-falt)"><rect x="52" y="130" width="296" height="440" rx="16" fill="url(#k-knick)"/>
          <g class="s-hand" fill="#c9785f" font-size="25" transform="translate(200 350) scale(-1 1) rotate(-24)">${reihe(9, j => reihe(4, i => `<text x="${-330 + i * 175 + (j % 2) * 80}" y="${-290 + j * 74}">Nicht echt!</text>`))}</g></g></g></g>`;
  }

  /* ---------- Baden-Baden ---------- */
  const UFER = 351;
  // Werkzeug für beide Städte: Hügel, Tannen, Bäume, Häuser
  function maler(z) {
    const huegel = (y, amp, s, f, buckel = []) => {
      let d = `M-720 ${UFER}`;
      for (let x = -720; x <= 1120; x += 16) {
        let h = y - amp * (Math.sin(x * .0085 + s) + .45 * Math.sin(x * .021 + s * 2.3));
        for (const [bx, bh, bw] of buckel) h -= bh * Math.exp(-(((x - bx) / bw) ** 2));
        d += `L${x} ${r1(h)}`;
      }
      return `<path d="${d}L1120 ${UFER}Z" fill="${f}"/>`;
    };
    const tannen = (y, f, s, dichte) => {
      const t = wuerfel(s); let d = "";
      for (let x = -720; x < 1120; x += dichte * (.6 + t())) {
        const h = 13 + t() * 14, w = h * .3, b = y(x) + 6;
        d += `M${r1(x)} ${r1(b - h)}Q${r1(x + w * .3)} ${r1(b - h * .4)} ${r1(x + w)} ${r1(b)}H${r1(x - w)}Q${r1(x - w * .3)} ${r1(b - h * .4)} ${r1(x)} ${r1(b - h)}Z`;
      }
      return `<path d="${d}" fill="${f}"/>`;
    };
    const laub = (y, rMin, rMax, f, s) => {
      const t = wuerfel(s); let d = "";
      for (let x = -720; x < 1120;) {
        const r = rMin + t() * (rMax - rMin);
        d += `M${r1(x - r)} ${UFER}V${r1(y)}A${r1(r)} ${r1(r)} 0 0 1 ${r1(x + r)} ${r1(y)}V${UFER}Z`;
        x += r * 1.35;
      }
      return `<path d="${d}" fill="${f}"/>`;
    };
    const haus = (x, b, w, h, dach, f, df) => {
      const sp = Math.max(2, Math.floor(w / 8)), ze = Math.max(1, Math.floor(h / 11));
      return `<path d="M${r1(x)} ${r1(b)}v${r1(-h)}h${r1(w)}v${r1(h)}z" fill="${f}"/><path d="M${r1(x)} ${r1(b)}v${r1(-h)}h${r1(w * .3)}v${r1(h)}z" fill="${NAVY}" opacity=".13"/>
        <path d="M${r1(x - 2)} ${r1(b - h)}L${r1(x + 5)} ${r1(b - h - dach)}H${r1(x + w - 5)}L${r1(x + w + 2)} ${r1(b - h)}Z" fill="${df}"/>` +
        reihe(ze, j => reihe(sp, i => `<path d="M${r1(x + (i + .5) * w / sp - 1.4)} ${r1(b - h + 4 + j * 10.5)}h2.800v4.800h-2.800z" fill="${z() < .5 ? "#ffd27d" : "#7b5f72"}"/>`));
    };
    const waende = ["#fbe3c6", "#f6cfae", "#f3b99a", "#fff0da", "#e9c3a6"], daecher = ["#8c4a49", "#a55a4c", "#5b5273", "#704a5c"];
    const laterne = x => `<g transform="translate(${x} 346)"><circle cy="-57" r="17" fill="#ffd98f" opacity=".28"/><path d="M0 0V-50M-5 0H5M-5-48H5" stroke="#16323b" stroke-width="2.400"/><circle cy="-57" r="7" fill="#fff0c4"/><path d="M-4-64H4L0-69Z" fill="#16323b"/></g>`;
    const baum = (x, r, s) => { const t = wuerfel(s); return `<path d="M${x - 4} 348L${x - 2} ${330 - r}H${x + 2}L${x + 4} 348Z" fill="#16323b"/>` + reihe(7, i => { const a = i / 7 * 6.28, q = r * (.55 + t() * .2); return `<circle cx="${r1(x + Math.cos(a) * r * .55)}" cy="${r1(296 - r * .5 + Math.sin(a) * r * .5)}" r="${r1(q)}" fill="${Math.sin(a) + Math.cos(a) * .6 < 0 ? "#2f5a5c" : "#234850"}"/>`; }); };
    return { huegel, tannen, laub, haus, laterne, baum, waende, daecher };
  }

  function baden() {
    const z = wuerfel(21), { huegel, tannen, laub, haus, laterne, baum, waende, daecher } = maler(z);
    const nimm = a => a[Math.floor(z() * a.length)];
    let hinten = "", vorne = "";
    for (let x = -420; x < 830;) {
      const w = 17 + z() * 13, h = 17 + z() * 12;
      if (z() < (x > 20 && x < 380 ? .95 : .55) && Math.abs(x + w / 2 - 128) > 20) hinten += haus(x, 282 - 14 * Math.exp(-(((x - 90) / 90) ** 2)), w, h, 8 + z() * 5, nimm(waende), nimm(daecher));
      x += w + z() * 5;
    }
    for (let x = -420; x < 830;) {
      const w = 20 + z() * 16, h = 19 + z() * 12;
      if (z() < (x > 0 && x < 400 ? .95 : .5) && !(x + w > 186 && x < 334) && !(x + w > 116 && x < 166)) vorne += haus(x, 306, w, h, 9 + z() * 6, nimm(waende), nimm(daecher));
      x += w + z() * 7;
    }
    const kirche = `<g transform="translate(132 304)">
      <path d="M4 0V-34H40V0Z" fill="#dc9b7e"/><path d="M2-34L10-58H36L42-34Z" fill="#5b4a66"/><path d="M12-6v-15a3 3 0 0 1 6 0v15zM24-6v-15a3 3 0 0 1 6 0v15z" fill="#ffd27d"/>
      <path d="M-12 0V-74H10V0Z" fill="#eeb092"/><path d="M-12 0V-74H-5V0Z" fill="#c98568"/><path d="M-14-76H12V-72H-14Z" fill="#fbe3c6"/>
      <path d="M-9-76V-90H7V-76Z" fill="#e3a386"/><path d="M-3.500-78v-7a2.500 2.500 0 0 1 5 0v7z" fill="#6b4c5c"/>
      <path d="M-11-90C-12-100-4-100-3.500-108H1.500C2-100 10-100 9-90Z" fill="#5b4a66"/><path d="M-3.500-108V-115H1.500V-108Z" fill="#fbe3c6"/>
      <path d="M-5-115C-5-121-1.500-121-1-135C-.5-121 3-121 3-115Z" fill="#5b4a66"/><circle cx="-1" cy="-62" r="4.500" fill="#fff0da"/><path d="M-1-65V-62L1.500-61" stroke="#5b4a66" fill="none"/></g>`;
    const kurhaus = `<g transform="translate(260 306)">
      <path d="M-70 0V-34H70V0Z" fill="#fbe6cb"/><path d="M-72-38H72V-33H-72Z" fill="#fff6e6"/><path d="M-66-38L-60-46H60L66-38Z" fill="#7a5468"/>
      ${reihe(3, i => `<path d="M${-63 + i * 9.500} -6v-14a3 3 0 0 1 6 0v14zM${38 + i * 9.500} -6v-14a3 3 0 0 1 6 0v14z" fill="#ffd27d"/>`)}
      <path d="M-34 0V-38H34V0Z" fill="#c07f66"/><path d="M-37-47H37V-38H-37Z" fill="#fff6e6"/><path d="M-37-41H37V-38H-37Z" fill="#e3c3a2"/><path d="M-32-52H32V-47H-32Z" fill="#fbe6cb"/>
      ${reihe(8, i => `<path d="M${-33.500 + i * 9}-38h4v38h-4z" fill="#fff6e6"/><path d="M${-31 + i * 9}-38h1.500v38h-1.500z" fill="#e3c3a2"/>`)}</g>`;
    const land = `<g id="land">
      ${huegel(214, 15, 1.2, "#e0937f", [[70, 34, 70], [560, 40, 120], [-260, 36, 110]])}
      <path d="M67 172h6l-1-13h-4z" fill="#e0937f"/>
      ${huegel(236, 13, 3.4, "#b0708a", [[330, 20, 90], [-60, 24, 120]])}
      ${huegel(258, 9, 5.1, "#6e6288", [[20, 16, 80]])}${tannen(x => 258 - 9 * (Math.sin(x * .0085 + 5.1) + .45 * Math.sin(x * .021 + 11.73)) - 16 * Math.exp(-(((x - 20) / 80) ** 2)), "#6e6288", 5, 8)}
      ${huegel(276, 5, 2.2, "#456079")}${hinten}${kirche}${vorne}${kurhaus}
      ${laub(311, 8, 14, "#2f5a5c", 31)}${laub(326, 7, 12, "#1f414a", 17)}
      ${baum(-70, 46, 2)}${baum(-150, 60, 3)}${baum(-300, 52, 4)}${baum(462, 50, 5)}${baum(548, 62, 6)}${baum(690, 50, 7)}
      ${laterne(27)}${laterne(373)}${laterne(-220)}${laterne(620)}
      <g class="s-abril" font-size="76" text-anchor="middle"><text x="202.500" y="347" textLength="270" lengthAdjust="spacingAndGlyphs" fill="#b9684f">BADEN</text><text x="200" y="346" textLength="270" lengthAdjust="spacingAndGlyphs" fill="#fff6e4">BADEN</text></g></g>`;

    return `<defs>
      <linearGradient id="himmel" gradientUnits="userSpaceOnUse" x1="0" y1="-60" x2="0" y2="290"><stop stop-color="#ee7f63"/><stop offset=".5" stop-color="#f8b28d"/><stop offset="1" stop-color="#fee3bd"/></linearGradient>
      <linearGradient id="wasser" gradientUnits="userSpaceOnUse" x1="0" y1="${UFER}" x2="0" y2="600"><stop stop-color="#f3b895"/><stop offset=".45" stop-color="#c98188"/><stop offset="1" stop-color="#3f4d80"/></linearGradient>
      <linearGradient id="tiefe" gradientUnits="userSpaceOnUse" x1="0" y1="${UFER}" x2="0" y2="560"><stop stop-color="${NAVY}" stop-opacity=".1"/><stop offset="1" stop-color="${NAVY}" stop-opacity=".45"/></linearGradient>
      <clipPath id="nass"><rect x="-900" y="${UFER}" width="2200" height="900"/></clipPath></defs>
      <g id="szene-0"><rect x="-900" y="-900" width="2200" height="1260" fill="url(#himmel)"/>
      <g fill="#fff3d2"><circle cx="292" cy="196" r="92" opacity=".16"/><circle cx="292" cy="196" r="60" opacity=".28"/><circle cx="292" cy="196" r="33"/></g>
      <g fill="none" stroke="#8b3f45" stroke-width="1.800" stroke-linecap="round"><path d="M96 158q5-5 8 0q4-5 8 0M122 146q4-4 7 0q3-4 7 0M80 142q3-4 6 0q3-4 6 0"/></g>
      ${land}
      <rect x="-900" y="${UFER}" width="2200" height="900" fill="url(#wasser)"/>
      <g clip-path="url(#nass)"><use href="#land" transform="translate(0 ${UFER * 2 - 2}) scale(1 -1)" opacity=".72"/><g fill="#ffe9bf" opacity=".55">${reihe(9, i => { const b = 34 - Math.abs(i - 3) * 4, y = 482 + i * 11; return `<path d="M${292 - b + (i % 2) * 6} ${y}q${b} ${-3 - i * .3} ${b * 2} 0q${-b} ${3 + i * .3} ${-b * 2} 0z"/>`; })}</g><rect x="-900" y="${UFER}" width="2200" height="900" fill="url(#tiefe)"/></g>
      <rect x="-900" y="346" width="2200" height="6" fill="#e2b592"/><rect x="-900" y="346" width="2200" height="1.500" fill="#fff0da"/><rect x="-900" y="352" width="2200" height="4" fill="${NAVY}" opacity=".3"/></g>`;
  }

  /* ---------- Würzburg: Alte Mainbrücke, Festung, Käppele ---------- */
  function wuerzburg() {
    const z = wuerfel(77), { huegel, laub, haus, baum, waende, daecher } = maler(z);
    const nimm = a => a[Math.floor(z() * a.length)];
    let haeuser = "";
    for (let x = -700; x < 1100;) {
      const w = 19 + z() * 15, h = 17 + z() * 13;
      if (z() < (x > -20 && x < 420 ? .93 : .55)) haeuser += haus(x, 283, w, h, 9 + z() * 6, nimm(waende), nimm(daecher));
      x += w + z() * 7;
    }
    // Weinberg unter der Festung: geschwungene Rebzeilen
    const berg = "M-70 351C-10 330 40 262 98 226Q120 212 150 211H286Q312 212 330 226C372 262 420 322 500 351Z";
    const reben = reihe(17, i => `<path d="M${-60 + i * 9} ${352 - i * 1.5}Q${60 + i * 9} ${300 - i * 5} ${104 + i * 13} ${222 + (i % 2)}" stroke="${i % 2 ? "#5f7b45" : "#a3ab5c"}"/>`)
      + reihe(15, i => `<path d="M${250 + i * 15} 352Q${240 + i * 9} ${290 - i * 1.5} ${222 + i * 7.5} ${217 + i * .6}" stroke="${i % 2 ? "#4f6b41" : "#8d9a52"}"/>`);
    const fenster = (x, y, n, a, b = 2.4, h = 4) => reihe(n, i => `<path d="M${r1(x + i * a)} ${y}h${b}v${h}h${-b}z" fill="${i % 3 === 1 ? "#ffd27d" : "#7b5f72"}"/>`);
    const spitz = (x, w, b, h, dach, f = "#eeb48f", d = "#c98a68") => `<path d="M${x} ${b}v${-h}h${w}v${h}z" fill="${f}"/><path d="M${x} ${b}v${-h}h${r1(w * .36)}v${h}z" fill="${d}"/><path d="M${x - 1.5} ${b - h}L${x + w / 2} ${b - h - dach}L${x + w + 1.5} ${b - h}Z" fill="#8c4a49"/><path d="M${x - 1.5} ${b - h}L${x + w / 2} ${b - h - dach}V${b - h}Z" fill="#6d3a42"/><circle cx="${x + w / 2}" cy="${b - h - dach}" r=".9" fill="#ffe9bf"/>`;
    const festung = `<g>
      ${spitz(196, 15, 184, 33, 13)}${fenster(202, 158, 1, 1, 2.6, 4.5)}
      <path d="M132 197V178H300V197Z" fill="#f3c19b"/><path d="M129 178L137 167H295L303 178Z" fill="#a55a4c"/><path d="M129 178L137 167H160L152 178Z" fill="#8c4a49"/>${fenster(145, 183, 17, 8.8)}
      ${reihe(6, i => `<path d="M${150 + i * 25} 175l3-5l3 5z" fill="#6d3a42"/>`)}
      <path d="M236 178V165a9 9 0 0 1 18 0V178Z" fill="#f7d2b0"/><path d="M235 166a10 10 0 0 1 20 0z" fill="#5b5273"/><path d="M244 157v-5h2v5z" fill="#fbe3c6"/>
      ${spitz(122, 17, 200, 34, 16)}${spitz(293, 17, 200, 34, 16)}${fenster(129, 172, 1, 1, 2.8, 4.5)}${fenster(300, 172, 1, 1, 2.8, 4.5)}
      <path d="M96 226L108 196H322L336 226Q216 214 96 226Z" fill="#dd9f7b"/><path d="M96 226L108 196H150L143 220Q118 222 96 226Z" fill="#b97b5e"/><path d="M107 196H323V199H107Z" fill="#f9d9b8"/>
      ${reihe(7, i => `<path d="M${164 + i * 24} 200l-1.500 19" stroke="#b97b5e" stroke-width="1.500" fill="none"/>`)}
      <path d="M318 224V208h13v18z" fill="#eeb48f"/><path d="M316 208l8.500-8l8.500 8z" fill="#8c4a49"/></g>`;
    const zwiebel = (x, b, h) => `<path d="M${x - 3} ${b}v${-h}h6v${h}z" fill="#fff0da"/><path d="M${x - 3} ${b}v${-h}h2v${h}z" fill="#e3bf9d"/><path d="M${x - 3.600} ${b - h}c-1.500-4 2.600-4 3-9h1.200c.4 5 4.500 5 3 9z" fill="#5b5273"/>`;
    const kaeppele = `<g>${zwiebel(371, 247, 19)}${zwiebel(388, 247, 19)}<path d="M366 251v-13h27v13z" fill="#fbe3c6"/><path d="M364 238q15.500-10 31 0z" fill="#5b5273"/>${zwiebel(379.500, 236, 5)}${fenster(369, 242, 4, 6, 2.2, 4)}</g>`;
    // Brücke: Pfeiler alle 84 Einheiten, dazwischen Bögen
    const OBEN = 306, pf = reihe(23, i => {
      const x = -724 + i * 84;
      return `<path d="M${x - 11} ${UFER}V324Q${x - 11} 318 ${x} 313Q${x + 11} 318 ${x + 11} 324V${UFER}Z" fill="#f0c49f"/><path d="M${x - 11} ${UFER}V324Q${x - 11} 318 ${x} 313V${UFER}Z" fill="#cf9775"/>`;
    });
    let boegen = "";
    for (let i = 0; i < 22; i++) { const x = -724 + i * 84; boegen += `M${x + 11} ${UFER}V341C${x + 14} 312 ${x + 70} 312 ${x + 73} 341V${UFER}Z`; }
    const heiliger = x => `<g transform="translate(${x} ${OBEN - 3})"><path d="M-5 0H5V-7H-5Z" fill="#f0c49f"/><path d="M-5 0H-1V-7H-5Z" fill="#cf9775"/><path d="M-4.500-7C-5-17-4-21-2-23.500H2C4-21 5-17 4.500-7Z" fill="#fff0da"/><path d="M-4.500-7C-5-17-4-21-2-23.500H-.5L-1.500-7Z" fill="#d9b594"/><circle cy="-26.300" r="2.700" fill="#fff0da"/><circle cy="-26.800" r="4.600" fill="none" stroke="#f2b94b" stroke-width=".9"/><path d="M4-19L7.500-25" stroke="#d9b594" stroke-width="1.600"/></g>`;
    const bruecke = `<path d="${boegen}" fill="#6a4f63"/><path fill-rule="evenodd" d="M-900 ${OBEN}H1300V${UFER}H-900Z${boegen}" fill="#e2ab86"/>
      ${pf}<path d="M-900 ${OBEN - 3}H1300V${OBEN + 3}H-900Z" fill="#fbe0c2"/><path d="M-900 ${OBEN + 3}H1300V${OBEN + 5}H-900Z" fill="#b97b5e"/>
      ${[-640, -556, -472, -388, -304, -220, -136, -52, 32, 368, 452, 536, 620, 704, 788, 872].map(heiliger).join("")}`;
    const wort = `<g class="s-abril" font-size="45" text-anchor="middle"><text x="202" y="${OBEN - 1.500}" textLength="282" lengthAdjust="spacingAndGlyphs" fill="#b9684f">WÜRZBURG</text><text x="200" y="${OBEN - 2.500}" textLength="282" lengthAdjust="spacingAndGlyphs" fill="#fff6e4">WÜRZBURG</text></g>`;
    const land = `<g id="land-w">
      ${huegel(216, 13, 4.1, "#e0937f", [[430, 26, 90], [-120, 30, 120]])}${huegel(240, 11, 1.3, "#b0708a", [[384, 16, 70], [-300, 26, 120], [640, 24, 130]])}
      ${kaeppele}<path d="M352 262q2-11 11-8q4-7 11-3q7-5 12 0q8-4 11 3q9-1 9 8z" fill="#2f5a5c"/><path d="${berg}" fill="#7f8f50"/><g fill="none" stroke-width="2.200">${reben}</g>${festung}
      ${haeuser}${laub(279, 9, 14, "#2f5a5c", 41)}${laub(291, 8, 12, "#1f414a", 23)}
      ${baum(-190, 48, 12)}${baum(-330, 58, 13)}${baum(590, 56, 15)}${baum(720, 46, 16)}
      ${bruecke}${wort}</g>`;
    return `<g id="szene-1"><rect x="-900" y="-900" width="2200" height="1260" fill="url(#himmel)"/>
      <g fill="#fff3d2"><circle cx="86" cy="178" r="80" opacity=".16"/><circle cx="86" cy="178" r="52" opacity=".28"/><circle cx="86" cy="178" r="29"/></g>
      <g fill="none" stroke="#8b3f45" stroke-width="1.800" stroke-linecap="round"><path d="M322 160q5-5 8 0q4-5 8 0M350 150q4-4 7 0q3-4 7 0"/></g>
      ${land}<rect x="-900" y="${UFER}" width="2200" height="900" fill="url(#wasser)"/>
      <g clip-path="url(#nass)"><use href="#land-w" transform="translate(0 ${UFER * 2}) scale(1 -1)" opacity=".7"/><rect x="-900" y="${UFER}" width="2200" height="900" fill="url(#tiefe)"/></g>
      <rect x="-900" y="${UFER - 1}" width="2200" height="3" fill="${NAVY}" opacity=".35"/></g>`;
  }

  // Bäume am Fluss: verdecken die Stelle, an der die beiden Bilder zusammenstoßen
  function naht() {
    const { baum } = maler(wuerfel(5));
    const gruppe = `<path d="M96 351V338Q200 322 304 338V351Z" fill="#1f414a"/>${[[118, 36, 21], [160, 50, 22], [206, 62, 23], [250, 50, 24], [288, 36, 25]].map(b => baum(...b)).join("")}`;
    return `<g id="baumgruppe">${gruppe}</g><g opacity=".78"><use href="#baumgruppe" transform="translate(0 ${UFER * 2}) scale(1 -1)"/></g>`;
  }

  function wellen(seed, n) {
    const z = wuerfel(seed); let s = "";
    for (let i = 0; i < n; i++) {
      const t = i / n, y = 362 + 205 * t ** 1.15 + z() * 5, w = (26 + z() * 60) * (.7 + t), h = 1.1 + t * 2.6;
      for (let x = -640 + z() * 160; x < 1040; x += w * 1.5 + 70 + z() * 150)
        s += `<path d="M${r1(x)} ${r1(y)}q${r1(w / 2)} ${r1(-h)} ${r1(w)} 0q${r1(-w / 2)} ${r1(h)} ${r1(-w)} 0z" fill="${z() < .55 ? "#ffdcb8" : "#33466f"}" opacity="${r1(.35 + z() * .35)}"/>`;
    }
    return s;
  }

  function ufer() {
    const koffer = (x, b, w, h, f, d, l) => `<g transform="translate(${x} ${b})">
      <path d="M-${w * .2} ${-h}v-9q0-5 5-5h${w * .4 - 10}q5 0 5 5v9" fill="none" stroke="#3a2a35" stroke-width="4.500"/>
      <rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="8" fill="${f}"/>
      <path d="M${-w / 2} ${-h + 8}q0-8 8-8h${w * .16}v${h}h${-w * .16}q-8 0-8-8z" fill="${d}"/>
      <path d="M${w * .2} ${-h}h5v${h}h-5zM${-w * .2 - 5} ${-h}h5v${h}h-5z" fill="#3a2a35" opacity=".55"/>
      <path d="M${w / 2 - 8} ${-h + 1}q7 0 7 7v${h - 16}" fill="none" stroke="${l}" stroke-width="2"/>
      <circle cx="${w * .02}" cy="${-h * .62}" r="${w * .13}" fill="${l}"/><path d="M${-w * .1} ${-h * .3}h${w * .2}v${h * .13}h${-w * .2}z" fill="${l}" opacity=".8"/></g>`;
    return `<path d="M-900 578Q200 566 1300 578V1600H-900Z" fill="${NAVY}"/><path d="M-900 578Q200 566 1300 578" fill="none" stroke="#7382bd" stroke-width="2"/>
      <path d="M26 590L80 588L102 604L48 606Z" fill="#111a3c"/>
      ${koffer(31, 592, 62, 78, "#e2624a", "#a93a28", "#ffd9b8")}${koffer(75, 596, 44, 54, "#fbe3c6", "#c49a83", "#fff8ea")}${koffer(55, 605, 32, 33, "#efb3bd", "#c98494", "#fff3dc")}`;
  }

  const konfetti = () => reihe(44, i => `<rect class="schnipsel" x="-4" y="-6" width="${6 + i % 4}" height="${9 + i % 5}" rx="1" fill="${["#d9432f", "#fbeedd", "#efc3cb", "#f0a184", "#7f93d6"][i % 5]}" visibility="hidden"/>`);

  return { buehne, karte, baden, wuerzburg, naht, wellen, ufer, konfetti };
})();
