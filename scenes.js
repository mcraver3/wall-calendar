/* Illustrated month scenes for the left panel, drawn in code (flat, layered style).
   WallScenes.scene(monthIndex) -> { sky, svg } */
(function (root) {
  const W = 400, H = 260, TAU = Math.PI * 2;
  const f = n => (+n).toFixed(1);
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ---------- building blocks ---------- */
  function hill(base, amp, waves, phase, color) {
    const y = x => base - amp * (0.65 * Math.sin(x / W * TAU * waves + phase) + 0.35 * Math.sin(x / W * TAU * waves * 2.3 + phase * 1.9));
    let d = `M0 ${H}`;
    for (let x = 0; x <= W; x += 8) d += `L${x} ${f(y(x))}`;
    return { svg: `<path d="${d}L${W} ${H}Z" fill="${color}"/>`, y };
  }
  function ridge(points, color) {
    return `<path d="M0 ${H}${points.map(p => `L${p[0]} ${p[1]}`).join('')}L${W} ${H}Z" fill="${color}"/>`;
  }
  const snowcap = (x, y, c) => `<path d="M${x} ${y}L${x - 15} ${y + 19}L${x - 7} ${y + 14}L${x} ${y + 21}L${x + 7} ${y + 13}L${x + 16} ${y + 20}Z" fill="${c}"/>`;
  function pine(x, y, h, c, snow) {
    let s = `<rect x="${f(x - h * .045)}" y="${f(y - h * .14)}" width="${f(h * .09)}" height="${f(h * .14)}" fill="#3b2a20"/>`;
    for (let i = 0; i < 3; i++) {
      const top = y - h + i * h * .24, bot = top + h * .46, hw = h * (.17 + .1 * i);
      s += `<path d="M${f(x)} ${f(top)}L${f(x - hw)} ${f(bot)}L${f(x + hw)} ${f(bot)}Z" fill="${c}"/>`;
      if (snow) s += `<path d="M${f(x)} ${f(top)}L${f(x - hw * .42)} ${f(top + h * .19)}Q${f(x)} ${f(top + h * .15)} ${f(x + hw * .42)} ${f(top + h * .19)}Z" fill="${snow}"/>`;
    }
    return s;
  }
  function roundTree(x, y, h, c, c2) {
    return `<path d="M${f(x)} ${f(y)}V${f(y - h * .55)}" stroke="#4a3426" stroke-width="${f(h * .07)}" stroke-linecap="round"/><circle cx="${f(x)}" cy="${f(y - h * .64)}" r="${f(h * .34)}" fill="${c}"/><circle cx="${f(x - h * .1)}" cy="${f(y - h * .74)}" r="${f(h * .17)}" fill="${c2}"/>`;
  }
  function bareTree(x, y, h, c) {
    let s = '';
    const br = (x0, y0, len, ang, w, d) => {
      const x1 = x0 + Math.sin(ang) * len, y1 = y0 - Math.cos(ang) * len;
      s += `<path d="M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}" stroke="${c}" stroke-width="${f(w)}" stroke-linecap="round"/>`;
      if (d > 0) { br(x1, y1, len * .68, ang - .45, w * .62, d - 1); br(x1, y1, len * .72, ang + .4, w * .62, d - 1); if (d > 2) br(x1, y1, len * .5, ang + .05, w * .5, d - 2); }
    };
    br(x, y, h * .36, 0, h * .07, 4);
    return s;
  }
  const cloud = (x, y, s, c, o) => `<g fill="${c}" opacity="${o}"><circle cx="${f(x)}" cy="${f(y)}" r="${f(9 * s)}"/><circle cx="${f(x + 11 * s)}" cy="${f(y - 5 * s)}" r="${f(11 * s)}"/><circle cx="${f(x + 24 * s)}" cy="${f(y)}" r="${f(8.5 * s)}"/><rect x="${f(x)}" y="${f(y)}" width="${f(24 * s)}" height="${f(8.5 * s)}"/></g>`;
  const sun = (x, y, r, c, halo) => `<circle cx="${x}" cy="${y}" r="${f(r * 2.2)}" fill="${halo}" opacity=".18"/><circle cx="${x}" cy="${y}" r="${f(r * 1.5)}" fill="${halo}" opacity=".3"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const moon = (x, y, r, c, sky) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${f(x + r * .42)}" cy="${f(y - r * .22)}" r="${f(r * .86)}" fill="${sky}"/>`;
  const stars = (R, n, c, ymax) => Array.from({ length: n }, () => { const x = R() * W, y = R() * ymax, r = .6 + R() * 1.1; return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}" opacity="${f(.35 + R() * .5)}"/>`; }).join('');
  const sparkle = (x, y, s, c, o) => `<path d="M${x} ${f(y - s)}Q${x} ${y} ${f(x + s)} ${y}Q${x} ${y} ${x} ${f(y + s)}Q${x} ${y} ${f(x - s)} ${y}Q${x} ${y} ${x} ${f(y - s)}Z" fill="${c}" opacity="${o}"/>`;
  const snowfall = (R, n) => Array.from({ length: n }, () => `<circle cx="${f(R() * W)}" cy="${f(R() * H * .85)}" r="${f(.8 + R() * 1.6)}" fill="#fff" opacity="${f(.35 + R() * .5)}"/>`).join('');
  const heart = (x, y, s, c, o) => `<path transform="translate(${f(x)} ${f(y)}) scale(${f(s / 24)}) translate(-12 -12)" d="M12 21s-8.3-5.4-8.3-11.2A4.6 4.6 0 0 1 12 7.1a4.6 4.6 0 0 1 8.3 2.7C20.3 15.6 12 21 12 21z" fill="${c}" opacity="${o}"/>`;
  function flower(x, y, h, petal, center) {
    let s = `<path d="M${f(x)} ${f(y)}V${f(y - h)}" stroke="#3f7d3a" stroke-width="1.3"/>`;
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; s += `<circle cx="${f(x + Math.sin(a) * h * .16)}" cy="${f(y - h - Math.cos(a) * h * .16)}" r="${f(h * .13)}" fill="${petal}"/>`; }
    return s + `<circle cx="${f(x)}" cy="${f(y - h)}" r="${f(h * .09)}" fill="${center}"/>`;
  }
  function sunflower(x, y, h) {
    let s = `<path d="M${f(x)} ${f(y)}V${f(y - h)}" stroke="#3d6b2b" stroke-width="${f(h * .05)}"/><path d="M${f(x)} ${f(y - h * .45)}q${f(h * .18)} ${f(-h * .12)} ${f(h * .28)} ${f(-h * .02)}q${f(-h * .1)} ${f(h * .1)} ${f(-h * .28)} ${f(h * .02)}z" fill="#4f8a37"/>`;
    const r = h * .17;
    for (let i = 0; i < 12; i++) { const a = i / 12 * 360; s += `<ellipse cx="${f(x)}" cy="${f(y - h - r * .95)}" rx="${f(r * .28)}" ry="${f(r * .62)}" fill="#f6b81d" transform="rotate(${a} ${f(x)} ${f(y - h)})"/>`; }
    return s + `<circle cx="${f(x)}" cy="${f(y - h)}" r="${f(r * .62)}" fill="#6b3d17"/>`;
  }
  function pumpkin(x, y, s, c) {
    return `<ellipse cx="${f(x - s * .32)}" cy="${f(y - s * .45)}" rx="${f(s * .42)}" ry="${f(s * .45)}" fill="${c}"/><ellipse cx="${f(x + s * .32)}" cy="${f(y - s * .45)}" rx="${f(s * .42)}" ry="${f(s * .45)}" fill="${c}"/><ellipse cx="${f(x)}" cy="${f(y - s * .45)}" rx="${f(s * .36)}" ry="${f(s * .48)}" fill="${c}" stroke="#0002"/><path d="M${f(x)} ${f(y - s * .9)}q0 ${f(-s * .25)} ${f(s * .2)} ${f(-s * .35)}" stroke="#4e6b2e" stroke-width="${f(s * .12)}" fill="none" stroke-linecap="round"/>`;
  }
  function wheat(x, y, h, c, lean) {
    let s = `<path d="M${f(x)} ${f(y)}Q${f(x + lean * .4)} ${f(y - h * .5)} ${f(x + lean)} ${f(y - h)}" stroke="${c}" stroke-width="1.2" fill="none"/>`;
    for (let i = 0; i < 5; i++) {
      const t = .62 + i * .085, px = x + lean * t * t, py = y - h * t;
      s += `<ellipse cx="${f(px - 2.2)}" cy="${f(py)}" rx="1.6" ry="3.4" fill="${c}" transform="rotate(-28 ${f(px - 2.2)} ${f(py)})"/><ellipse cx="${f(px + 2.2)}" cy="${f(py)}" rx="1.6" ry="3.4" fill="${c}" transform="rotate(28 ${f(px + 2.2)} ${f(py)})"/>`;
    }
    return s;
  }
  const cross = (x, y, h, c) => `<rect x="${f(x - h * .05)}" y="${f(y - h)}" width="${f(h * .1)}" height="${f(h)}" fill="${c}"/><rect x="${f(x - h * .28)}" y="${f(y - h * .75)}" width="${f(h * .56)}" height="${f(h * .09)}" fill="${c}"/>`;
  function lily(x, y, h) {
    return `<path d="M${f(x)} ${f(y)}V${f(y - h)}" stroke="#3f7d3a" stroke-width="1.5"/><path d="M${f(x)} ${f(y - h * .35)}q${f(-h * .25)} ${f(-h * .1)} ${f(-h * .3)} ${f(-h * .4)}q${f(h * .2)} ${f(h * .1)} ${f(h * .3)} ${f(h * .4)}z" fill="#4f8a3f"/>` +
      `<path d="M${f(x)} ${f(y - h * .86)}L${f(x - h * .26)} ${f(y - h * 1.18)}Q${f(x)} ${f(y - h * 1.08)} ${f(x + h * .26)} ${f(y - h * 1.18)}Z" fill="#ffffff"/><path d="M${f(x)} ${f(y - h * .86)}L${f(x - h * .08)} ${f(y - h * 1.22)}L${f(x + h * .08)} ${f(y - h * 1.22)}Z" fill="#f1ede4"/><circle cx="${f(x)}" cy="${f(y - h * 1.12)}" r="1.2" fill="#f2b632"/>`;
  }
  function burst(x, y, r, c1, c2) {
    let s = '';
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r0 = r * .25, r1 = r * (i % 2 ? .78 : 1); s += `<path d="M${f(x + Math.sin(a) * r0)} ${f(y - Math.cos(a) * r0)}L${f(x + Math.sin(a) * r1)} ${f(y - Math.cos(a) * r1)}" stroke="${i % 2 ? c2 : c1}" stroke-width="1.6" stroke-linecap="round"/><circle cx="${f(x + Math.sin(a) * (r1 + 3))}" cy="${f(y - Math.cos(a) * (r1 + 3))}" r="1.1" fill="${i % 2 ? c2 : c1}"/>`; }
    return s;
  }
  const house = (x, y, s, wall, roof, win) => `<rect x="${f(x - s)}" y="${f(y - s * 1.1)}" width="${f(s * 2)}" height="${f(s * 1.1)}" fill="${wall}"/><path d="M${f(x - s * 1.25)} ${f(y - s * 1.05)}L${f(x)} ${f(y - s * 2.05)}L${f(x + s * 1.25)} ${f(y - s * 1.05)}Z" fill="${roof}"/><rect x="${f(x - s * .6)}" y="${f(y - s * .78)}" width="${f(s * .45)}" height="${f(s * .4)}" fill="${win}"/><rect x="${f(x + s * .15)}" y="${f(y - s * .78)}" width="${f(s * .45)}" height="${f(s * .4)}" fill="${win}"/>`;
  const leaf = (x, y, s, a, c) => `<path transform="translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${f(s / 24)}) translate(-12 -12)" d="M4 20C4 9.5 11 3 21 3c0 10-6.5 17-17 17z" fill="${c}"/>`;
  const clover = (x, y, s, c) => `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s / 24)}) translate(-12 -24)" fill="${c}"><circle cx="12" cy="7.2" r="4.4"/><circle cx="7.3" cy="12.6" r="4.4"/><circle cx="16.7" cy="12.6" r="4.4"/><path d="M11.2 12h1.6l1 12h-1.6z"/></g>`;
  const along = (hl, xs, fn) => xs.map((x, i) => fn(x, hl.y(x) + 2, i)).join('');

  /* ---------- the twelve scenes ---------- */
  const SCENES = [
    // January: winter mountains under a crescent moon, gold sparkles for the new year
    R => { const sky = '#1b3557'; let s = stars(R, 34, '#fff', 150) + moon(338, 42, 14, '#f4efd9', sky);
      [[300, 30, 4], [262, 64, 3], [356, 96, 3.5]].forEach(([x, y, z]) => s += sparkle(x, y, z, '#ecc96a', .9));
      const pk = [[0, 196], [38, 158], [80, 186], [128, 136], [182, 178], [236, 146], [286, 182], [344, 126], [400, 170]];
      s += ridge(pk, '#5a7aa3') + pk.filter((p, i) => i % 2).map(p => snowcap(p[0], p[1], '#e6eef8')).join('');
      const m = hill(220, 7, 1.3, 1, '#a8c0dc'); s += m.svg + along(m, [60, 76, 300, 318, 334], (x, y, i) => pine(x, y, 20 + (i % 2) * 6, '#2a4a6b', '#dfe9f5'));
      s += hill(239, 5, 1.1, 2.4, '#eef4fb').svg; return { sky, svg: s }; },
    // February: rose dusk, blossom trees, a drift of hearts
    R => { const sky = '#6e2340'; let s = `<circle cx="210" cy="214" r="78" fill="#a63b5e" opacity=".55"/><circle cx="210" cy="214" r="48" fill="#c95676" opacity=".6"/>`;
      [[262, 168, 9, .55], [282, 140, 12, .7], [306, 112, 9, .55], [334, 92, 14, .8], [360, 66, 10, .6], [312, 70, 7, .45], [244, 122, 7, .4]].forEach(([x, y, z, o]) => s += heart(x, y, z, '#ffd3de', o));
      s += hill(206, 9, 1.1, .5, '#943a59').svg;
      const m = hill(221, 8, 1.4, 2, '#c75f7c'); s += m.svg + along(m, [58, 86, 318, 350], (x, y, i) => roundTree(x, y, 34 + (i % 2) * 8, '#f6bfcf', '#fbd9e3'));
      s += hill(239, 6, 1, 3.1, '#efa9ba').svg; return { sky, svg: s }; },
    // March: teal spring sky, rainbow, green hills and clover
    R => { const sky = '#24636b'; let s = cloud(250, 46, 1.3, '#fff', .28) + cloud(330, 82, 1, '#fff', .2);
      ['#e85d5d', '#f29e4c', '#f2d04c', '#6cc27d', '#4c9be8', '#8c6ad8'].forEach((c, i) => s += `<path d="M${130 + i * 6} 236A${130 - i * 6} ${130 - i * 6} 0 0 1 ${390 - i * 6} 236" stroke="${c}" stroke-width="6" fill="none" opacity=".55"/>`);
      s += hill(204, 12, 1.1, .3, '#3b8c66').svg + hill(219, 8, 1.5, 1.8, '#57a86a').svg;
      const n = hill(237, 6, 1.2, 2.9, '#86c876'); s += n.svg + along(n, [24, 44, 70, 300, 330, 352, 378], (x, y, i) => clover(x, y + 4, 12 + (i % 3) * 3, '#2f7d3f')); return { sky, svg: s }; },
    // April: Easter sunrise behind three crosses, lilies in front
    R => { const sky = '#2f2556'; let s = `<circle cx="200" cy="206" r="150" fill="#4b3470" opacity=".8"/><circle cx="200" cy="206" r="106" fill="#874a77" opacity=".75"/><circle cx="200" cy="206" r="70" fill="#d9715f" opacity=".8"/>`;
      for (let i = 0; i < 9; i++) { const a = (-80 + i * 20) * Math.PI / 180; s += `<path d="M200 206L${f(200 + Math.sin(a - .05) * 260)} ${f(206 - Math.cos(a - .05) * 260)}L${f(200 + Math.sin(a + .05) * 260)} ${f(206 - Math.cos(a + .05) * 260)}Z" fill="#ffd88a" opacity=".07"/>`; }
      s += `<circle cx="200" cy="206" r="34" fill="#ffd88a"/>`;
      const far = hill(208, 5, .7, 1.6, '#241c44'); s += far.svg + cross(200, far.y(200) + 2, 38, '#171230') + cross(172, far.y(172) + 2, 27, '#171230') + cross(228, far.y(228) + 2, 27, '#171230');
      const n = hill(238, 6, 1.1, .4, '#5f8f4e'); s += n.svg + along(n, [26, 48, 70, 330, 352, 376], (x, y, i) => lily(x, y, 22 + (i % 3) * 5)); return { sky, svg: s }; },
    // May: blue sky, rolling green hills, round trees and wildflowers
    R => { const sky = '#3a7ec0'; let s = sun(342, 46, 15, '#ffe08a', '#fff3c4') + cloud(230, 60, 1.4, '#fff', .85) + cloud(290, 96, .9, '#fff', .7);
      s += hill(206, 10, 1.1, .8, '#8cc27a').svg;
      const m = hill(221, 8, 1.4, 2.2, '#68aa5e'); s += m.svg + along(m, [52, 80, 312, 344], (x, y, i) => roundTree(x, y, 32 + (i % 2) * 8, '#3f8a4a', '#58a35c'));
      const n = hill(239, 5, 1, 1.4, '#9ad084'); s += n.svg;
      const cols = ['#f28aa0', '#ffd166', '#ffffff', '#c9a0f0'];
      s += Array.from({ length: 26 }, (_, i) => { const x = 8 + i * 15.2 + R() * 6; return flower(x, n.y(x) + 10 + R() * 10, 9 + R() * 6, cols[i % 4], '#f6b81d'); }).join(''); return { sky, svg: s }; },
    // June: bright summer sea, sailboat and a beach umbrella
    R => { const sky = '#2a9cc6'; let s = sun(336, 58, 18, '#ffd75e', '#fff0b3') + cloud(220, 52, 1.2, '#fff', .8) + cloud(120, 120, .8, '#fff', .45);
      s += `<rect y="194" width="400" height="66" fill="#1b7fa6"/>`;
      s += `<path d="M96 196h34l-5 6h-25z" fill="#f4f1ea"/><path d="M111 194V160l16 32z" fill="#fff"/><path d="M109 194V168l-12 24z" fill="#f2c94c"/>`;
      s += hill(210, 3, 3, .5, '#239ac0').svg;
      for (let i = 0; i < 6; i++) s += `<path d="M${20 + i * 66} 214q8 -5 16 0t16 0" stroke="#fff" stroke-width="1.6" fill="none" opacity=".55"/>`;
      const n = hill(236, 6, .9, 2, '#f3d9a4'); s += n.svg;
      const ux = 318, uy = n.y(318) + 4; s += `<path d="M${ux} ${uy}V${uy - 40}" stroke="#7a5a3a" stroke-width="2"/><path d="M${ux - 30} ${uy - 36}A30 22 0 0 1 ${ux + 30} ${uy - 36}Z" fill="#e85d5d"/><path d="M${ux - 10} ${uy - 36}A10 22 0 0 1 ${ux + 10} ${uy - 36}Z" fill="#fff"/>`; return { sky, svg: s }; },
    // July: night fireworks over a small town, a flag on the hill
    R => { const sky = '#0e1a38'; let s = stars(R, 26, '#fff', 170) + burst(300, 58, 30, '#ffffff', '#e23b4a') + burst(360, 118, 20, '#5b8cff', '#ffffff') + burst(232, 120, 17, '#e23b4a', '#f4d35e');
      const far = hill(212, 4, 1, 1, '#1b2a52'); s += far.svg + along(far, [150, 172, 196, 222, 248, 270], (x, y, i) => house(x, y, 6 + (i % 3) * 1.5, '#24375f', '#1a2a4f', '#f4d35e'));
      const n = hill(236, 7, .9, 2.4, '#26396b'); s += n.svg;
      const fx = 62, fy = n.y(62) + 2; s += `<path d="M${fx} ${fy}V${fy - 56}" stroke="#c9ccd3" stroke-width="2"/>` + [0, 1, 2, 3, 4, 5].map(i => `<rect x="${fx + 1}" y="${fy - 55 + i * 4}" width="36" height="4" fill="${i % 2 ? '#fff' : '#d22e3c'}"/>`).join('') + `<rect x="${fx + 1}" y="${fy - 55}" width="15" height="12" fill="#1d3c8f"/>` + stars(rng(4), 0, '#fff', 0); return { sky, svg: s }; },
    // August: a field of sunflowers under late-summer sky
    R => { const sky = '#4b8fc6'; let s = sun(330, 64, 17, '#ffdd6e', '#fff3c4') + cloud(200, 56, 1.3, '#fff', .8);
      s += hill(208, 9, 1.1, .2, '#a7c66a').svg;
      const m = hill(224, 6, 1.4, 1.7, '#7aa64c'); s += m.svg + along(m, [40, 68, 96, 290, 318, 346, 374], (x, y, i) => sunflower(x, y + 4, 20 + (i % 3) * 3));
      const n = hill(242, 5, 1, 2.6, '#5c8a3a'); s += n.svg + along(n, [22, 58, 336, 376], (x, y, i) => sunflower(x, y + 8, 38 + (i % 2) * 8)); return { sky, svg: s }; },
    // September: first color in the trees, leaves drifting
    R => { const sky = '#38566f'; let s = cloud(240, 50, 1.3, '#fff', .2);
      [[260, 70, 12, 20, '#e07b2a'], [300, 110, 10, 140, '#e8b13a'], [338, 60, 11, 70, '#d14b2b'], [228, 140, 8, 200, '#e8b13a'], [370, 150, 9, 300, '#e07b2a']].forEach(([x, y, z, a, c]) => s += leaf(x, y, z, a, c));
      s += hill(205, 10, 1.1, 1.2, '#c08a45').svg;
      const m = hill(221, 8, 1.4, 2.6, '#9c6a32'); const tc = ['#e07b2a', '#d14b2b', '#e8b13a', '#6f9a3a'];
      s += m.svg + along(m, [44, 72, 98, 300, 328, 356], (x, y, i) => roundTree(x, y, 30 + (i % 3) * 7, tc[i % 4], '#ffffff22'));
      s += hill(240, 5, 1, .9, '#6f4a26').svg; return { sky, svg: s }; },
    // October: harvest moon, bare trees, a pumpkin patch
    R => { const sky = '#2a1c40'; let s = stars(R, 16, '#fff', 120) + sun(306, 78, 32, '#f5d27a', '#f5d27a');
      s += hill(206, 8, 1, .5, '#3a2850').svg;
      const m = hill(222, 7, 1.3, 2.1, '#221631'); s += m.svg + bareTree(40, m.y(40) + 2, 84, '#180f24') + bareTree(372, m.y(372) + 2, 70, '#180f24');
      const n = hill(240, 5, 1, 1.4, '#170e21'); s += n.svg + along(n, [100, 128, 150, 236, 262, 300], (x, y, i) => pumpkin(x, y + 6, 13 + (i % 3) * 4, i % 4 ? '#ee7a1c' : '#f39a2e')); return { sky, svg: s }; },
    // November: golden-hour harvest field, hay bales and wheat
    R => { const sky = '#7a3d1f'; let s = `<circle cx="214" cy="214" r="96" fill="#9c5326" opacity=".6"/>` + sun(214, 212, 30, '#f6b45a', '#f6b45a');
      [[292, 52], [312, 62], [272, 62], [332, 72], [252, 72]].forEach(([x, y]) => s += `<path d="M${x - 5} ${y - 2}l5 3 5-3" stroke="#3b1d0e" stroke-width="1.4" fill="none" stroke-linecap="round"/>`);
      s += hill(208, 6, 1, 2, '#a35722').svg;
      const m = hill(222, 5, 1.2, .6, '#d4964a'); s += m.svg + Array.from({ length: 9 }, (_, i) => `<path d="M${i * 50 - 20} ${f(m.y(Math.max(0, i * 50)) + 4)}L${i * 50 + 10} 260" stroke="#e8b46a" stroke-width="2" opacity=".5"/>`).join('');
      s += along(m, [300, 336], (x, y) => `<circle cx="${x}" cy="${f(y - 8)}" r="11" fill="#e6b45e"/><circle cx="${x}" cy="${f(y - 8)}" r="6.5" fill="none" stroke="#c18b3a" stroke-width="1.4"/><circle cx="${x}" cy="${f(y - 8)}" r="2.5" fill="#c18b3a"/>`);
      const n = hill(242, 5, 1, 2.8, '#5e3418'); s += n.svg + along(n, [14, 26, 38, 50, 62, 74, 350, 362, 374, 386], (x, y, i) => wheat(x, y + 8, 30 + (i % 3) * 6, '#ebbb5e', (i % 2 ? 4 : -3))); return { sky, svg: s }; },
    // December: snowy night village, pines, falling snow
    R => { const sky = '#13284d'; let s = stars(R, 20, '#fff', 110);
      const far = hill(203, 9, 1.2, .4, '#2c4a78'); s += far.svg + along(far, [20, 36, 52, 150, 166, 250, 266, 282, 380], (x, y, i) => pine(x, y + 2, 16 + (i % 3) * 4, '#23406a'));
      const m = hill(217, 8, 1.6, 2.1, '#c7d6ea'); s += m.svg + house(300, m.y(300) + 3, 10, '#b3262c', '#eef3f9', '#ffd36b') + house(330, m.y(330) + 3, 7, '#2f5d8a', '#eef3f9', '#ffd36b');
      const n = hill(234, 7, 1.1, 1, '#f4f8fc'); s += n.svg + along(n, [34, 86, 370], (x, y, i) => pine(x, y + 2, 44 + (i % 2) * 12, '#1f5c45', '#f4f8fc'));
      const tx = 62, ty = n.y(62) + 2; s += pine(tx, ty, 66, '#24704f') + sparkle(tx, ty - 68, 6, '#f4d35e', 1);
      [[-8, 42, '#e23b4a'], [9, 36, '#f4d35e'], [-12, 26, '#5b8cff'], [12, 22, '#e23b4a'], [-3, 16, '#f4d35e'], [4, 50, '#5b8cff'], [-16, 10, '#f4d35e'], [17, 8, '#e23b4a']].forEach(([dx, dy, c]) => s += `<circle cx="${tx + dx}" cy="${ty - dy}" r="2" fill="${c}"/>`);
      s += snowfall(R, 46); return { sky, svg: s }; }
  ];

  function scene(month) {
    const { sky, svg } = SCENES[month](rng(1000 + month * 31));
    return { sky, svg: `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg"><rect width="${W}" height="${H}" fill="${sky}"/>${svg}</svg>` };
  }
  root.WallScenes = { scene };
})(typeof window !== 'undefined' ? window : globalThis);
