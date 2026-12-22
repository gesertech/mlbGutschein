{
  /* Prüfwert des Schlüssels aus dem QR-Code (der Schlüssel selbst steht nur in qr-code.html) */
  const PRUEFWERT = "bc415291c43fcda03e5f46e5c87f2485528264c32cb27d785e1b5a1c024d4c71";

  const $ = id => document.getElementById(id);
  const spiel = $("spiel"), wurzel = document.documentElement.style;
  const ruhig = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const pause = ms => new Promise(ok => setTimeout(ok, ms));
  const zitter = m => { try { navigator.vibrate?.(m); } catch { } };

  /* ---------- Werkzeug: Maßstab, Bewegung ---------- */
  let S = 1, OX = 0, OY = 0;
  function messen() {
    const r = spiel.getBoundingClientRect();
    S = Math.min(r.width / 400, r.height / 640);
    OX = (r.width - 400 * S) / 2; OY = (r.height - 640 * S) / 2;
    wurzel.setProperty("--s", S); wurzel.setProperty("--ox", OX + "px"); wurzel.setProperty("--oy", OY + "px");
  }
  const punkt = e => { const r = spiel.getBoundingClientRect(); return { x: (e.clientX - r.left - OX) / S, y: (e.clientY - r.top - OY) / S }; };

  const aus = t => 1 - (1 - t) ** 3, ein = t => t ** 3, sanft = t => t * t * (3 - 2 * t);
  const feder = t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
  const prall = t => { const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + .75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + .9375 : n * (t -= 2.625 / d) * t + .984375; };
  const misch = (a, b, t) => a + (b - a) * t;
  function lauf(ms, f, kurve = aus) {
    return new Promise(ok => {
      if (ruhig) ms = Math.min(ms, 160);
      const t0 = performance.now();
      (function tick() {
        const t = Math.min(1, (performance.now() - t0) / ms);
        f(kurve(t), t);
        t < 1 ? requestAnimationFrame(tick) : ok();
      })();
    });
  }
  function lage(id, { x = 0, y = 0, r = 0, s = 1, cx = 200, cy = 430, o } = {}) {
    const n = typeof id === "string" ? $(id) : id;
    n.setAttribute("transform", `translate(${x + cx} ${y + cy}) rotate(${r}) scale(${s}) translate(${-cx} ${-cy})`);
    if (o !== undefined) n.setAttribute("opacity", o);
  }
  const zeige = (id, an = true) => $(id).setAttribute("visibility", an ? "visible" : "hidden");

  /* ---------- Text und Knopf ---------- */
  function neu(n, t) { n.classList.remove("neu"); void n.offsetWidth; n.textContent = t; n.classList.add("neu"); }
  function sag(titel, text) {
    if (titel !== null && $("titel").textContent !== titel) {
      $("titel").classList.toggle("mittel", titel.length > 18 && titel.length < 25);
      neu($("titel"), titel);
    }
    if (text !== undefined) neu($("text"), text);
  }
  function knopf(text) {
    const k = $("knopf"); k.textContent = text; k.hidden = false;
    return new Promise(ok => { k.onclick = () => { k.hidden = true; k.onclick = null; ok(); }; });
  }

  /* ---------- Gesten: immer nur ein Schritt ist aktiv ---------- */
  let akt = null, start = null, zeiger = null, weit = false, tipps = 0, cue = 0;
  function schritt(def) {
    return new Promise(ok => {
      akt = def; tipps = 0;
      def.fertig = () => { if (akt !== def) return; akt = null; clearInterval(cue); ok(); };
      clearInterval(cue);
      if (def.zeig) cue = setInterval(() => { if (!start) finger(...def.zeig()); }, 3200);
    });
  }
  // Ein heller Fingerabdruck macht die Geste vor, wenn sich nichts tut
  function finger(a, b = a) {
    const f = $("finger"), tipp = a === b;
    const t = (p, s) => `translate(${p.x}px,${p.y}px) scale(${s})`;
    f.animate([
      { transform: t(a, 1.7), opacity: 0 }, { transform: t(a, 1), opacity: .85, offset: .25 },
      { transform: t(b, tipp ? .7 : 1), opacity: .85, offset: .75 }, { transform: t(b, tipp ? 1.6 : 1.7), opacity: 0 }
    ], { duration: 1700, easing: "ease-in-out" });
  }
  spiel.addEventListener("pointerdown", e => {
    if (!akt || zeiger !== null || e.target.closest("button,#einloesen")) return;
    zeiger = e.pointerId; start = punkt(e); weit = false;
    try { spiel.setPointerCapture(zeiger); } catch { }
    akt.runter?.(start);
  });
  spiel.addEventListener("pointermove", e => {
    if (e.pointerId !== zeiger || !akt) return;
    for (const g of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      const p = punkt(g), d = { x: p.x - start.x, y: p.y - start.y };
      if (Math.hypot(d.x, d.y) > 7) weit = true;
      if (weit) akt?.zieh?.(p, d);
    }
  });
  const los = e => {
    if (e.pointerId !== zeiger) return;
    const p = punkt(e), d = start && { x: p.x - start.x, y: p.y - start.y }, a = akt;
    zeiger = null; start = null;
    if (!a) return;
    if (weit || e.type === "pointercancel") a.los?.(p, d); else { tipps++; a.tipp ? a.tipp(p, tipps) : a.los?.(p, d); }
  };
  spiel.addEventListener("pointerup", los);
  spiel.addEventListener("pointercancel", los);
  // Ohne Touch oder Maus: die Eingabetaste führt den Schritt aus
  addEventListener("keydown", e => { if (e.key === "Enter" && !e.repeat && akt && !e.target.closest?.("button")) { e.preventDefault(); akt.selbst?.(); } });

  /* ---------- 1. Große Box: an der Schleife ziehen ---------- */
  const KNOTEN = { x: 200, y: 317 }, ZUG0 = { x: 40, y: 92 };
  function schleife(E) {
    const t = Math.min(1, Math.max(0, Math.hypot(E.x - ZUG0.x, E.y - ZUG0.y) / 130));
    const kx = E.x * .5 + 16 * (1 - t), ky = E.y * .5 - 12 * (1 - t);
    const d = `M2 6Q${kx} ${ky} ${E.x} ${E.y}`;
    $("s-zug").setAttribute("d", d); $("s-zugkante").setAttribute("d", d); $("s-zugkante").setAttribute("transform", "translate(-6 1)");
    $("s-ende").setAttribute("transform", `translate(${E.x} ${E.y}) rotate(${Math.atan2(E.y - ky, E.x - kx) * 180 / Math.PI - 90})`);
    $("s-ohren").setAttribute("transform", `scale(${1 - .8 * t} ${1 - .6 * t})`);
    $("s-links").setAttribute("transform", `scale(1 ${1 - .75 * t})`);
    return t;
  }
  async function ersteBox() {
    sag(`Für ${TEXTE.name}`, "Zieh an dem roten Band.");
    let E = { ...ZUG0 };
    const im = p => ({ x: KNOTEN.x + p.x, y: KNOTEN.y + p.y });
    await schritt({
      zeig: () => [im({ x: ZUG0.x, y: ZUG0.y + 8 }), im({ x: ZUG0.x + 60, y: ZUG0.y + 120 })],
      zieh(p, d) { E = { x: ZUG0.x + d.x, y: ZUG0.y + d.y }; if (schleife(E) >= 1) this.fertig(); },
      los() { const v = { ...E }; lauf(450, t => akt === this && !start && schleife(E = { x: misch(v.x, ZUG0.x, t), y: misch(v.y, ZUG0.y, t) }), feder); },
      tipp(p, n) { if (n > 1) return this.selbst(); lauf(500, (_, t) => akt === this && schleife({ x: ZUG0.x + Math.sin(t * 12) * 8 * (1 - t), y: ZUG0.y + Math.sin(t * Math.PI) * 30 })); },
      async selbst() { if (this.weg) return; this.weg = true; await lauf(500, t => schleife(E = { x: ZUG0.x + 60 * t, y: ZUG0.y + 122 * t }), ein); this.fertig(); }
    });
    zitter(25);
    const dx = E.x >= 0 ? 1 : -1;
    await lauf(620, t => {
      $("schleife").setAttribute("transform", `translate(${KNOTEN.x + dx * 260 * t} ${KNOTEN.y + 420 * t}) rotate(${dx * 70 * t})`);
      $("schleife").setAttribute("opacity", 1 - t);
      for (const b of ["band-vorn", "band-deckel"]) { $(b).setAttribute("transform", `translate(0 ${240 * t})`); $(b).setAttribute("opacity", 1 - t * .9); }
    }, ein);
    for (const b of ["schleife", "band-vorn", "band-deckel"]) zeige(b, false);
    await lauf(620, t => lage("b1-deckel", { x: 90 * t, y: -560 * t, r: 24 * t, cy: 300 }), ein);
    zeige("b1-deckel", false);
  }
  // Die nächste Box steigt heraus, die alte verschwindet
  async function auspacken(alt, neuBox, hoch) {
    sag("", "");
    await lauf(620, t => lage(neuBox, { y: -hoch * t }), feder);
    await lauf(420, t => { for (const g of [`${alt}-hinten`, `${alt}-front`]) lage(g, { y: 330 * t, o: 1 - t * t }); }, ein);
    for (const g of [`${alt}-hinten`, `${alt}-front`]) zeige(g, false);
    await Promise.all([lauf(620, t => lage(neuBox, { y: -hoch * (1 - t) }), prall), lauf(500, t => $(neuBox.replace("box", "b") + "-schatten").setAttribute("opacity", t), ein)]);
  }

  /* ---------- 2. Mittlere Box: Deckel hochschieben ---------- */
  async function zweiteBox() {
    sag("Noch eine Box?", "Sie ist kleiner. Schieb den Deckel nach oben.");
    let y = 0, r = 0;
    const setz = () => lage("b2-deckel", { y, r, cy: 350 });
    await schritt({
      zeig: () => [{ x: 200, y: 370 }, { x: 200, y: 235 }],
      zieh(p, d) { y = Math.min(0, d.y); r = d.x * .06 * Math.min(1, -y / 60); setz(); if (y < -105) this.fertig(); },
      los() { const v = y, w = r; lauf(420, t => { if (akt === this && !start) { y = v * (1 - t); r = w * (1 - t); setz(); } }, prall); },
      tipp(p, n) { if (n > 1) return this.selbst(); lauf(420, (_, t) => { if (akt === this) { y = -20 * Math.sin(t * Math.PI); setz(); } }); },
      async selbst() { if (this.weg) return; this.weg = true; await lauf(450, t => { y = -106 * t; setz(); }); this.fertig(); }
    });
    zitter(25);
    const v = y, w = r;
    lauf(520, t => lage("b2-deckel", { x: -110 * t, y: misch(v, -560, t), r: misch(w, -32, t), cy: 350 }), ein).then(() => zeige("b2-deckel", false));
    await pause(160);
    // Lippenstift, Creme, Kerze - und ein Zimmerschlüssel
    zeige("dinge");
    const ziele = [["d-stift", 62, 556, -190], ["d-tiegel", 330, 548, 170], ["d-kerze", 108, 506, -120], ["d-schluessel", 316, 604, 200]];
    for (const [id] of ziele) $(id).setAttribute("opacity", 0);
    await Promise.all(ziele.map(async ([id, x, y1, dreh], i) => {
      await pause(i * 130);
      await lauf(760, t => {
        const px = misch(200, x, t), py = misch(400, y1, t) - 230 * 4 * t * (1 - t) * .8;
        $(id).setAttribute("transform", `translate(${px} ${py}) rotate(${dreh * (1 - t)}) scale(${misch(.5, 1, Math.min(1, t * 2))})`);
        $(id).setAttribute("opacity", Math.min(1, t * 6));
      }, t => t);
      zitter(12);
    }));
  }

  /* ---------- 3. Kleine Box: anklopfen ---------- */
  function schall(p) {
    const k = $("schall");
    k.animate([{ transform: `translate(${p.x}px,${p.y}px) scale(.3)`, opacity: .9 }, { transform: `translate(${p.x}px,${p.y}px) scale(1.5)`, opacity: 0 }], { duration: 480, easing: "ease-out" });
  }
  const wackeln = (st, ms = 380) => lauf(ms, (_, t) => {
    const w = Math.sin(t * 28) * (1 - t);
    lage("box3", { x: w * st, r: w * st * .5, cy: 520 });
    lage("b3-deckel", { y: -Math.abs(Math.sin(t * 14)) * st * (1 - t), r: w * st * .5, cy: 420 });
  });
  async function dritteBox() {
    sag("Und noch eine.", "Jetzt ist sie wirklich little. Klopf dreimal auf die Box.");
    let n = 0;
    await schritt({
      zeig: () => [{ x: 200, y: 470 }],
      runter(p) {
        if (n > 2) return;
        n++; schall(p); zitter(30); wackeln(3 + n * 2);
        sag(null, ["Klopf.", "Klopf, klopf.", "Klopf, klopf, klopf."][n - 1]);
        if (n === 3) this.fertig();
      },
      selbst() { this.runter({ x: 200, y: 470 }); }
    });
    await pause(1100);
    sag("Oh!", "Die Box klopft zurück.");
    for (let i = 0; i < 3; i++) { zitter(45); await wackeln(8, 260); await pause(120); }
    await pause(500);
    sag("„Zimmerservice!“", "");
    zitter([30, 40, 90]);
    lauf(700, t => lage("b3-deckel", { x: 60 * t, y: -620 * t, r: 200 * t, cy: 420 }), aus).then(() => zeige("b3-deckel", false));
    konfetti(200, 425);
  }
  function konfetti(x, y) {
    if (ruhig) return;
    document.querySelectorAll(".schnipsel").forEach((k, i) => {
      const a = -Math.PI / 2 + (Math.random() - .5) * 2.1, v = 170 + Math.random() * 260, dx = Math.cos(a) * v, dy = Math.sin(a) * v, d = Math.random() * 900 - 450;
      k.setAttribute("visibility", "visible");
      k.animate([
        { transform: `translate(${x}px,${y}px) rotate(0)`, opacity: 1, easing: "cubic-bezier(.1,.7,.4,1)" },
        { transform: `translate(${x + dx}px,${y + dy}px) rotate(${d}deg)`, opacity: 1, offset: .35, easing: "cubic-bezier(.5,0,.8,.6)" },
        { transform: `translate(${x + dx * 1.4}px,${y + 420}px) rotate(${d * 3}deg)`, opacity: 0 }
      ], { duration: 2100 + Math.random() * 1200, fill: "forwards" }).onfinish = () => k.setAttribute("visibility", "hidden");
    });
  }

  /* ---------- 4. Die Karte erscheint ---------- */
  let winkel = 0;
  function karteLegen(w, s = 1, y = 0) {
    winkel = w;
    const t = `rotate(${w}) scale(${s})`;
    $("k-lage").setAttribute("transform", `translate(200 ${350 + y}) ${t} translate(-200 -350)`);
    $("k-schatten").setAttribute("transform", `translate(${200 + 7 * s} ${350 + y + 11 * s}) ${t}`);
  }
  const drehen = w => karteLegen(w, 1 - .27 * Math.abs(Math.sin(w * Math.PI / 180)));
  async function karteZeigen() {
    $("karte").classList.add("an"); karteLegen(-200, .1, 80); zeige("k-lage"); zeige("k-schatten");
    lauf(500, t => { lage("dinge", { y: 200 * t, o: 1 - t }); for (const g of ["b3-hinten", "b3-vorn"]) lage(g, { y: 200 * t, o: 1 - t }); }, ein);
    await lauf(950, t => karteLegen(-200 * (1 - t), misch(.1, 1, t), 80 * (1 - t) - 60 * Math.sin(t * Math.PI)), feder);
    for (const g of ["dinge", "box1"]) zeige(g, false);
    $("box1").setAttribute("display", "none");
    sag("Ein Jahr My Little Box!", "Zwölf Monate lang jeden Monat eine Überraschung.");
    await pause(1200);
    await knopf("Jetzt einlösen");
  }

  /* ---------- 5. Das falsche Einlösen ---------- */
  const mach = (tag, eig = {}, ...kinder) => { const n = Object.assign(document.createElement(tag), eig); n.append(...kinder); return n; };
  async function einloesen() {
    const f = $("einloesen"), blatt = mach("div", { className: "blatt" });
    f.replaceChildren(
      mach("div", { className: "band" }, "Dein Geschenk wartet auf dich"),
      mach("div", { className: "marke" }, mach("b", {}, "MyLittle"), mach("i", {}, "Box")), blatt);
    f.hidden = false; void f.offsetWidth; f.classList.add("da");
    const antworten = [];
    for (const [i, q] of TEXTE.fragen.entries()) {
      const h = mach("h2", { tabIndex: -1 }, q.frage), wahl = mach("div", { className: "wahl" });
      blatt.replaceChildren(mach("p", { className: "schritt" }, `Gutschein einlösen, Frage ${i + 1} von ${TEXTE.fragen.length}`), h, wahl);
      blatt.classList.remove("neu"); void blatt.offsetWidth; blatt.classList.add("neu");
      h.focus({ preventScroll: true });
      antworten.push(await new Promise(ok => q.antworten.forEach(a => wahl.append(mach("button", {
        type: "button", onclick() { if (wahl.dataset.zu) return; wahl.dataset.zu = 1; this.classList.add("an"); setTimeout(ok, 480, a); }
      }, a)))));
    }
    const h = mach("h2", { tabIndex: -1 }, "Deine Karte wird geprüft"), liste = mach("ul"), stand = mach("p", { className: "stand" }, "0 %"), balken = mach("i"), bahn = mach("div", { className: "bahn" }, balken);
    blatt.replaceChildren(h, liste, stand, bahn);
    h.focus({ preventScroll: true });
    const zeilen = [[.12, "Karte Nr. 2412 2026 gefunden"], [.36, `Duft „${antworten[1]}“ wird eingepackt`], [.6, "Passende Box wird gesucht"]];
    // Der Balken läuft einfach über sein Ende hinaus: das Geschenk ist zu groß für jede Box
    await lauf(ruhig ? 160 : 5600, (_, t) => {
      while (zeilen.length && t >= zeilen[0][0]) liste.append(mach("li", { className: "neu" }, zeilen.shift()[1]));
      const w = t < .72 ? 98 * sanft(t / .72) : t < .82 ? 98 + 2 * (t - .72) / .1 : 100 + 187 * ein((t - .82) / .18);
      stand.textContent = Math.round(w) + " %"; balken.style.width = w + "%"; bahn.classList.toggle("voll", w > 100.5);
    }, t => t);
    zitter([60, 50, 60]);
    blatt.classList.remove("neu"); blatt.classList.add("ruckeln");
    const ende = mach("h2", { tabIndex: -1 }, "Dieses Geschenk passt in keine Box"), weiter = mach("button", { type: "button", className: "haupt" }, "Karte prüfen");
    h.textContent = "Das hat nicht funktioniert";
    blatt.append(mach("div", { className: "fehler neu" }, ende, mach("p", {}, "Bitte lies deine Karte noch einmal genau."), weiter));
    ende.focus({ preventScroll: true }); weiter.scrollIntoView({ block: "nearest" });
    sag("Was ist hier falsch?", "Dreh die Karte mit dem Finger.");
    await new Promise(ok => { weiter.onclick = ok; });
    f.classList.remove("da"); await pause(ruhig ? 0 : 560); f.hidden = true;
  }

  /* ---------- 6. Karte drehen und Fehler finden ---------- */
  async function umdrehen() {
    let basis = 0, letzter = 0;
    const w = p => Math.atan2(p.y - 350, p.x - 200) * 180 / Math.PI;
    await schritt({
      zeig: () => [{ x: 310, y: 210 }, { x: 310, y: 490 }],
      runter(p) { letzter = w(p); basis = winkel; },
      zieh(p) {
        if (this.weg) return;
        const j = w(p), dichte = Math.min(1, Math.hypot(p.x - 200, p.y - 350) / 60);
        basis += (((j - letzter) % 360 + 540) % 360 - 180) * dichte; letzter = j; drehen(basis);
        if (Math.abs(basis) > 150) this.selbst();
      },
      los() { if (!this.weg) Math.abs(basis) > 70 ? this.selbst() : lauf(420, (t => { const v = basis; return k => akt === this && !start && drehen(v * (1 - k)); })(), feder); },
      tipp() { this.selbst(); },
      async selbst() {
        if (this.weg) return; this.weg = true;
        const v = winkel, z = v < 0 ? -180 : 180;
        await lauf(300 + 500 * Math.abs(z - v) / 180, t => drehen(misch(v, z, t)), feder);
        this.fertig();
      }
    });
    drehen(180); zitter(20);
  }
  async function fehlerFinden() {
    await pause(350);
    sag("Drei Fehler", "Auf der Karte sind drei Fehler. Tippe sie an.");
    const strecke = (p, x0, x1, y) => Math.hypot(p.x - Math.min(x1, Math.max(x0, p.x)), p.y - y);
    const fehler = [
      { name: "ring", mitte: { x: 72, y: -140 }, abstand: p => p.x < -8 || p.y > -50 ? 99 : Math.abs(Math.hypot(p.x, p.y + 103) - 88),
        text: "Hier steht Übernachtungen, nicht Überraschungen.",
        stift: ["M4-180C44-181 77-146 77-104C77-88 74-76 67-63", "M8-176C44-176 73-145 73-106"] },
      { name: "wort", mitte: { x: 0, y: -57 }, abstand: p => strecke(p, -45, 45, -57),
        text: "Hier steht My Little Bett, nicht My Little Box.",
        stift: ["M52-64C40-79-46-80-56-62C-64-44 40-38 58-52C68-62 50-74 22-76"] },
      { name: "nummer", mitte: { x: 95, y: -202 }, abstand: p => strecke(p, 60, 134, -205),
        text: "Das ist keine Kartennummer. Das sind zwei Postleitzahlen.",
        stift: ["M56-194C80-189 122-190 139-193", "M62-189C88-185 116-186 134-188"] }
    ];
    const offen = new Set(fehler);
    const treffer = f => {
      offen.delete(f); zitter(20);
      for (const d of f.stift) {
        const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
        p.setAttribute("d", d); $("stift").append(p);
        const l = p.getTotalLength(); p.style.strokeDasharray = l;
        lauf(550, t => { p.style.strokeDashoffset = l * (1 - t); });
      }
      sag(`${3 - offen.size} von 3`, f.text);
    };
    let daneben = 0;
    await schritt({
      zeig: () => { const m = [...offen][0].mitte; return [{ x: 200 + m.x, y: 350 + m.y }]; },
      tipp(p) {
        const q = { x: p.x - 200, y: p.y - 350 };
        const [nah] = [...offen].map(f => [f, f.abstand(q)]).sort((a, b) => a[1] - b[1]);
        if (nah && nah[1] < 25) { treffer(nah[0]); if (!offen.size) this.fertig(); }
        else sag(null, q.y > 20 ? "Hier unten ist alles richtig. Such weiter oben." : ["Das ist richtig. Such weiter.", "Das ist kein Fehler.", "Lies jedes Wort genau."][daneben++ % 3]);
      },
      los(p) { this.tipp(p); },
      selbst() { const f = [...offen][0]; if (f) treffer(f); if (!offen.size) this.fertig(); }
    });
    await pause(2600);
  }

  /* ---------- 7. Karte abziehen ---------- */
  const X0 = 52, Y0 = 130, X1 = 348, Y1 = 570, ECKE = { x: X1, y: Y1 };
  const RECHT = [[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]];
  function halbebene(m, n, vz) {
    const d = q => vz * ((q[0] - m.x) * n.x + (q[1] - m.y) * n.y), r = [];
    RECHT.forEach((a, i) => {
      const b = RECHT[(i + 1) % 4], da = d(a), db = d(b);
      if (da <= 0) r.push(a);
      if (da < 0 && db > 0 || da > 0 && db < 0) { const t = da / (da - db); r.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    });
    return r.map(q => q.map(v => v.toFixed(1)).join()).join(" ");
  }
  function falten(P) {
    const dx = ECKE.x - P.x, dy = ECKE.y - P.y, l = Math.hypot(dx, dy) || 1, n = { x: dx / l, y: dy / l }, m = { x: (ECKE.x + P.x) / 2, y: (ECKE.y + P.y) / 2 };
    $("k-vorn-p").setAttribute("points", halbebene(m, n, 1));
    $("k-falt-p").setAttribute("points", halbebene(m, n, -1));
    const mn = 2 * (m.x * n.x + m.y * n.y);
    const mx = `matrix(${1 - 2 * n.x * n.x} ${-2 * n.x * n.y} ${-2 * n.x * n.y} ${1 - 2 * n.y * n.y} ${mn * n.x} ${mn * n.y})`;
    document.querySelectorAll(".k-spiegel").forEach(g => g.setAttribute("transform", mx));
    const g = $("k-knick"), b = Math.max(60, l / 2);
    g.setAttribute("x1", m.x); g.setAttribute("y1", m.y); g.setAttribute("x2", m.x + n.x * b); g.setAttribute("y2", m.y + n.y * b);
    return l;
  }
  async function abziehen() {
    const P0 = { x: ECKE.x - 58, y: ECKE.y - 50 }, WEG = { x: -560, y: -620 };
    let P = { ...ECKE };
    nebelMalen(); $("nebel").classList.add("an"); $("aussicht").classList.add("an"); zeige("rahmen");
    // Drehung ins Bild verlegen, damit die Falz in Bildschirmrichtung liegt
    $("k-lage").removeAttribute("transform"); $("k-bild").setAttribute("transform", "translate(200 350) rotate(180)");
    $("k-clip").setAttribute("clip-path", "url(#k-vorn)");
    falten({ x: ECKE.x - .5, y: ECKE.y - .5 }); zeige("k-rueck");
    sag("Die Ecke ist offen.", "Zieh die Karte ab.");
    const nach = (Z, ms, k) => { const v = { ...P }; return lauf(ms, t => falten(P = { x: misch(v.x, Z.x, t), y: misch(v.y, Z.y, t) }), k); };
    await nach(P0, 700, feder);
    await schritt({
      zeig: () => [P0, { x: 130, y: 250 }],
      runter() { this.von = { ...P }; },
      zieh(p, d) {
        if (this.weg) return;
        P = { x: Math.min(ECKE.x - 6, this.von.x + d.x * 1.15), y: Math.min(ECKE.y - 6, this.von.y + d.y * 1.15) };
        $("k-schatten").setAttribute("opacity", .5 * Math.max(0, 1 - falten(P) / 260));
        if (Math.hypot(ECKE.x - P.x, ECKE.y - P.y) > 440) this.selbst();
      },
      async los() {
        if (this.weg) return;
        if (Math.hypot(ECKE.x - P.x, ECKE.y - P.y) > 230) return this.selbst();
        const v = { ...P }; await lauf(450, t => { if (akt === this && !start && !this.weg) falten(P = { x: misch(v.x, P0.x, t), y: misch(v.y, P0.y, t) }); }, feder);
      },
      tipp(p, n) { if (n > 1) this.selbst(); },
      async selbst() {
        if (this.weg) return; this.weg = true; zitter(35);
        $("k-schatten").setAttribute("opacity", 0);
        await nach(WEG, 850, t => t * t);
        this.fertig();
      }
    });
    for (const g of ["k-lage", "k-rueck", "k-schatten"]) zeige(g, false);
  }

  /* ---------- 8. Beschlagene Scheibe freiwischen ---------- */
  let ctx, nW, nH;
  const ausschnitt = (t = 0) => {
    const r = spiel.getBoundingClientRect(), k = 1 - t;
    $("aussicht").style.clipPath = t >= 1 ? "none" : `inset(${(OY + (Y0 + 1) * S) * k}px ${(r.width - OX - (X1 - 1) * S) * k}px ${(r.height - OY - (Y1 - 1) * S) * k}px ${(OX + (X0 + 1) * S) * k}px round ${15 * S * k}px)`;
  };
  function nebelLegen() {
    Object.assign($("nebel").style, { left: OX + X0 * S + 1 + "px", top: OY + Y0 * S + 1 + "px", width: 296 * S - 2 + "px", height: 440 * S - 2 + "px" });
  }
  function nebelMalen() {
    const c = $("nebel"), dpr = Math.min(2, devicePixelRatio || 1), f = S * dpr;
    nebelLegen(); nW = 296; nH = 440;
    c.width = nW * f; c.height = nH * f; ctx = c.getContext("2d"); ctx.scale(f, f);
    let g = ctx.createLinearGradient(0, 0, nW * .5, nH); g.addColorStop(0, "#eef1f4"); g.addColorStop(1, "#c9d2de");
    ctx.globalAlpha = .988; ctx.fillStyle = g; ctx.fillRect(0, 0, nW, nH);
    for (let i = 0; i < 70; i++) {
      const x = Math.random() * nW, y = Math.random() * nH, r = 25 + Math.random() * 60; g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const h = i % 2 ? "255,255,255" : "150,166,190"; g.addColorStop(0, `rgba(${h},.16)`); g.addColorStop(1, `rgba(${h},0)`);
      ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (let i = 0; i < 620; i++) {
      const x = Math.random() * nW, y = Math.random() * nH, r = .5 + Math.random() ** 3 * 2.6;
      ctx.fillStyle = "rgba(96,114,146,.34)"; ctx.beginPath(); ctx.arc(x, y + r * .25, r, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.beginPath(); ctx.arc(x - r * .2, y - r * .15, r * .7, 0, 7); ctx.fill();
    }
    // Jemand hat schon mit dem Finger auf die Scheibe geschrieben
    ctx.globalCompositeOperation = "destination-out"; ctx.globalAlpha = .62; ctx.fillStyle = ctx.strokeStyle = "#000"; ctx.lineCap = ctx.lineJoin = "round";
    ctx.save(); ctx.translate(nW / 2, 118); ctx.rotate(-.06); ctx.textAlign = "center"; ctx.font = `64px Mansalva, "Segoe Print", cursive`; ctx.lineWidth = 3;
    const b = Math.min(1, 236 / ctx.measureText(TEXTE.name).width); ctx.scale(b, b); ctx.strokeText(TEXTE.name, 0, 0); ctx.fillText(TEXTE.name, 0, 0); ctx.restore();
    ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(150, 200); ctx.bezierCurveTo(128, 178, 108, 162, 122, 148); ctx.bezierCurveTo(134, 138, 147, 148, 149, 160); ctx.bezierCurveTo(152, 146, 168, 138, 178, 149); ctx.bezierCurveTo(189, 164, 168, 182, 150, 200); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  function wisch(x, y, r) {
    const g = ctx.createRadialGradient(x, y, r * .45, x, y, r); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  async function freiwischen() {
    sag("Ein Fenster!", "Man sieht noch nichts. Wisch mit dem Finger über das Glas.");
    const SP = 10, ZE = 15, felder = new Set(), R = 31; let alt = null, laufen = true, tropfen = [], letzterTropfen = 0;
    (function fallen() {
      if (!laufen) return;
      tropfen = tropfen.filter(t => { t.y += t.v; t.v = Math.max(.25, t.v * .992); wisch(t.x + Math.sin(t.y * .09) * .8, t.y, t.r); return t.y < t.bis && t.y < nH; });
      requestAnimationFrame(fallen);
    })();
    const zu = p => {
      const x = p.x - X0, y = p.y - Y0, v = alt || { x, y }, n = Math.max(1, Math.ceil(Math.hypot(x - v.x, y - v.y) / 7));
      for (let i = 1; i <= n; i++) {
        const px = misch(v.x, x, i / n), py = misch(v.y, y, i / n); wisch(px, py, R);
        for (let a = 0; a < SP; a++) for (let b = 0; b < ZE; b++) if (Math.hypot((a + .5) * nW / SP - px, (b + .5) * nH / ZE - py) < R) felder.add(a * 99 + b);
      }
      alt = { x, y };
      if (performance.now() - letzterTropfen > 260 && x > 0 && x < nW) { letzterTropfen = performance.now(); tropfen.push({ x: x + (Math.random() - .5) * 34, y: y + R * .7, v: 1.1 + Math.random(), r: 2.4 + Math.random() * 1.6, bis: y + 60 + Math.random() * 130 }); }
    };
    await schritt({
      zeig: () => [{ x: 110, y: 330 }, { x: 290, y: 360 }],
      runter(p) { alt = null; zu(p); },
      zieh(p) { zu(p); if (felder.size > SP * ZE * .6) this.fertig(); },
      los() { alt = null; }, tipp() { alt = null; },
      async selbst() { for (let y = 160; y < 560; y += 42) { alt = null; await lauf(90, t => zu({ x: 60 + 280 * t, y })); } this.fertig(); }
    });
    const m = alt || { x: nW / 2, y: nH / 2 };
    await lauf(900, t => { ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(m.x, m.y, 30 + 560 * t, 0, 7); ctx.fill(); }, ein);
    laufen = false; $("nebel").classList.remove("an");
  }

  /* ---------- 9. Baden-Baden oder Würzburg ---------- */
  let fertig = false;
  async function aufgehen() {
    sag("", "");
    await pause(500);
    spiel.classList.add("abend");
    lauf(500, t => $("rahmen").setAttribute("opacity", 1 - t));
    await lauf(1500, ausschnitt, sanft);
    fertig = true; ausschnitt(1); $("karte").classList.remove("an"); $("buehne").style.display = "none";
    sag("Baden-Baden …", "Wir drei machen eine Reise. Die Box war nur ein Spaß.");
    zitter([30, 60, 30]);
    await pause(1500);
    await knopf("Weiterfahren");
    sag("", "");
    $("fahrt").classList.add("weiter");
    await pause(ruhig ? 200 : 2300);
    sag("… oder Würzburg?", "Ein Wochenende für uns drei. Du darfst wählen.");
    zitter([30, 60, 30]);
    $("echt").hidden = false; spiel.classList.add("frei");
    await pause(900);
    for (let text = "Ziel wählen"; ; text = gewaehlt < 0 ? "Ziel wählen" : "Zum Gutschein") {
      await knopf(text); $("knopf").hidden = false;
      $($("knopf").textContent === "Ziel wählen" ? "echt" : "schein").scrollIntoView({ behavior: ruhig ? "auto" : "smooth", block: "start" });
    }
  }

  // Imane wählt: Gutschein und großes Bild richten sich danach
  let gewaehlt = -1;
  const MERKER = "geschenk-ziel";
  function gutschein() {
    const z = TEXTE.ziele[gewaehlt];
    $("e-titel").textContent = "Gutschein für ein Wochenende in " + (z ? z.name : TEXTE.ziele.map(q => q.name).join(" oder "));
    $("e-programm").textContent = z ? z.programm : "Wähle zuerst dein Ziel";
    $("ziele").classList.toggle("gewaehlt", !!z);
    [...$("ziele").children].forEach((k, i) => k.setAttribute("aria-pressed", i === gewaehlt));
  }
  function waehlen(i) {
    const erstes = gewaehlt < 0; gewaehlt = i; gutschein(); zitter(25);
    try { localStorage.setItem(MERKER, TEXTE.ziele[i].name); } catch { }
    $("fahrt").classList.add("sofort"); $("fahrt").classList.toggle("weiter", i === 1);
    sag(`Wir fahren nach ${TEXTE.ziele[i].name}!`, "Ein Wochenende für uns drei.");
    if ($("knopf").textContent === "Ziel wählen") $("knopf").textContent = "Zum Gutschein";
    for (const n of ["e-titel", "e-programm"]) { $(n).classList.remove("neu"); void $(n).offsetWidth; $(n).classList.add("neu"); }
    if (erstes) setTimeout(() => $("schein").scrollIntoView({ behavior: ruhig ? "auto" : "smooth", block: "center" }), 650);
  }

  /* ---------- Aufbau ---------- */
  history.scrollRestoration = "manual"; scrollTo(0, 0);
  $("buehne").innerHTML = BILD.buehne(TEXTE.name);
  $("karte").innerHTML = BILD.karte();
  $("baden").innerHTML = BILD.baden();
  $("wuerzburg").innerHTML = BILD.wuerzburg();
  $("naht").innerHTML = BILD.naht();
  $("wellen1").innerHTML = BILD.wellen(3, 13);
  $("wellen2").innerHTML = BILD.wellen(8, 12);
  $("ufer").innerHTML = BILD.ufer();
  $("effekte").innerHTML = `<circle id="schall" r="34" fill="none" stroke="#fff" stroke-width="4" opacity="0"/><g id="finger" opacity="0"><circle r="21" fill="#fff" opacity=".35"/><circle r="13" fill="#fff"/></g>${BILD.konfetti()}`;
  for (const k of ["fuer", "wann", "gueltig", "nachricht", "absender"]) $("e-" + k).textContent = TEXTE[k];
  $("aufloesung").append(...TEXTE.aufloesung.map(([a, b]) => mach("li", {}, mach("s", {}, a), mach("b", {}, b))));
  TEXTE.ziele.forEach((z, i) => {
    const k = mach("button", { type: "button", onclick: () => waehlen(i) });
    k.innerHTML = `<svg viewBox="44 128 312 270" aria-hidden="true"><use href="#szene-${i}"/></svg>`;
    k.append(mach("span", {}, mach("i"), z.name)); $("ziele").append(k);
  });
  try { gewaehlt = TEXTE.ziele.findIndex(z => z.name === localStorage.getItem(MERKER)); } catch { }
  gutschein();
  $("nochmal").onclick = () => location.reload();
  for (const b of ["b2-schatten", "b3-schatten"]) $(b).setAttribute("opacity", 0);
  schleife(ZUG0);
  messen(); ausschnitt(0);
  addEventListener("resize", () => { messen(); if (!fertig) { ausschnitt(0); if (ctx) nebelLegen(); } });
  addEventListener("hashchange", () => location.reload());

  async function schluesselPasst() {
    if (location.protocol === "file:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return location.hash !== "#zu";
    const s = decodeURIComponent(location.hash.slice(1));
    if (!s || !crypto.subtle) return false;
    const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("") === PRUEFWERT;
  }

  (async () => {
    if (!await schluesselPasst()) return sag("Noch eingepackt", "Dieses Geschenk öffnet sich nur mit dem passenden QR-Code.");
    await ersteBox();
    await auspacken("b1", "box2", 215);
    await zweiteBox();
    await auspacken("b2", "box3", 165);
    await dritteBox();
    await karteZeigen();
    await einloesen();
    await umdrehen();
    await fehlerFinden();
    await abziehen();
    await freiwischen();
    await aufgehen();
  })();
}
