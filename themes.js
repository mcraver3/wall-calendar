/* Themes, holiday months and holiday dates. */
(function (root) {
  /* ---------- themes ----------
     Each has a day (light) and evening (dark) look. Keys become CSS variables. */
  const THEMES = [
    { id: 'studio', name: 'Studio', tag: 'Charcoal and coral', disp: '"Instrument Serif"', dw: 400, ui: '"Instrument Sans"',
      light: { bg: '#ffffff', ink: '#191b20', mute: '#6b6f78', line: '#e6e5e0', soft: '#f4f3ef', side: '#16181c', sideink: '#f3f1ea', smute: '#a9a7a0', sline: '#2c2f35', card: '#1f2227', acc: '#ff5a3c' },
      dark: { bg: '#121316', ink: '#ecebe6', mute: '#9a9ca3', line: '#26282d', soft: '#1b1c20', side: '#0b0c0e', sideink: '#f3f1ea', smute: '#9b998f', sline: '#23262b', card: '#17191d', acc: '#ff6a4d' } },
    { id: 'harbor', name: 'Harbor', tag: 'Sea blue and sea glass', disp: '"Outfit"', dw: 300, ui: '"Outfit"',
      light: { bg: '#ffffff', ink: '#0f1b2d', mute: '#5d6b7e', line: '#e1e7ee', soft: '#eef2f7', side: '#1f4e79', sideink: '#f4f8fb', smute: '#a9c3db', sline: '#2f6091', card: '#265a8a', acc: '#18a7b5' },
      dark: { bg: '#0c1520', ink: '#e6edf4', mute: '#8798ab', line: '#1c2938', soft: '#132030', side: '#0a1928', sideink: '#e6eef5', smute: '#7f9bb6', sline: '#1b3047', card: '#12263b', acc: '#34c3d0' } },
    { id: 'sage', name: 'Sage', tag: 'Soft green and clay', disp: '"Fraunces"', dw: 400, ui: '"Instrument Sans"',
      light: { bg: '#ffffff', ink: '#1e2a22', mute: '#66736a', line: '#e2e8e1', soft: '#f0f4ee', side: '#5b7b62', sideink: '#fbfcf8', smute: '#d2dfd2', sline: '#6f8f76', card: '#6a8a71', acc: '#d0602b' },
      dark: { bg: '#101612', ink: '#e7ece5', mute: '#93a096', line: '#212b24', soft: '#18201a', side: '#1b291f', sideink: '#eef2ea', smute: '#9fb3a2', sline: '#2a3b2f', card: '#23342a', acc: '#e7743c' } },
    { id: 'paper', name: 'Paper', tag: 'Black on white, red dot', disp: '"Inter Tight"', dw: 800, ui: '"Inter Tight"',
      light: { bg: '#ffffff', ink: '#111111', mute: '#6f6f6f', line: '#e5e5e5', soft: '#f3f3f3', side: '#ffffff', sideink: '#111111', smute: '#777777', sline: '#e5e5e5', card: '#f3f3f3', acc: '#e0251b', sbord: '#e5e5e5' },
      dark: { bg: '#0d0d0d', ink: '#f2f2f2', mute: '#8a8a8a', line: '#242424', soft: '#1a1a1a', side: '#0d0d0d', sideink: '#f2f2f2', smute: '#8a8a8a', sline: '#242424', card: '#1a1a1a', acc: '#ff4136', sbord: '#242424' } },
    { id: 'rose', name: 'Rose', tag: 'Dusty rose and cobalt', disp: '"Instrument Serif"', dw: 400, ui: '"Instrument Sans"',
      light: { bg: '#ffffff', ink: '#2b1d22', mute: '#7a6870', line: '#f0e2e6', soft: '#fbf0f2', side: '#b5576f', sideink: '#fff6f7', smute: '#f3cdd6', sline: '#c46c82', card: '#c0667d', acc: '#3557d6' },
      dark: { bg: '#160e11', ink: '#f3e8eb', mute: '#a8939a', line: '#2a1c21', soft: '#20151a', side: '#3a1822', sideink: '#fbeef1', smute: '#c89aa6', sline: '#4b2230', card: '#4a2230', acc: '#7590ff' } },
    { id: 'nordic', name: 'Nordic', tag: 'Pale oak and cobalt', disp: '"Manrope"', dw: 300, ui: '"Manrope"',
      light: { bg: '#ffffff', ink: '#1c1f24', mute: '#6c7078', line: '#ebe7e1', soft: '#f5f2ee', side: '#e2d6c4', sideink: '#22252b', smute: '#6f6558', sline: '#cdbfa9', card: '#ece2d4', acc: '#2b59c3' },
      dark: { bg: '#121315', ink: '#ebe8e3', mute: '#959089', line: '#25262a', soft: '#1c1d20', side: '#2a241d', sideink: '#f1ebe2', smute: '#a89c8c', sline: '#3a3229', card: '#332b23', acc: '#5b84e6' } },
    { id: 'midnight', name: 'Midnight', tag: 'Indigo and mint', disp: '"Space Grotesk"', dw: 500, ui: '"Space Grotesk"',
      light: { bg: '#ffffff', ink: '#161a33', mute: '#5f6483', line: '#e4e6f0', soft: '#f0f1f8', side: '#1d2147', sideink: '#eef0ff', smute: '#9ca3d6', sline: '#2d3266', card: '#272c5c', acc: '#12a88c' },
      dark: { bg: '#0c0e1d', ink: '#e8eaf7', mute: '#8b90b3', line: '#1d2140', soft: '#14172c', side: '#090b19', sideink: '#e8eaf7', smute: '#7d84b8', sline: '#1c2045', card: '#151936', acc: '#3ddbb8' } },
    { id: 'citrus', name: 'Citrus', tag: 'Sunny yellow and berry', disp: '"Syne"', dw: 700, ui: '"Archivo"',
      light: { bg: '#ffffff', ink: '#1d1a12', mute: '#6e6a5c', line: '#ece8dc', soft: '#f7f4ea', side: '#ffd23f', sideink: '#1d1a12', smute: '#6b5a14', sline: '#e6b91c', card: '#ffe27a', acc: '#e5375b' },
      dark: { bg: '#13120e', ink: '#f2efe6', mute: '#9c978a', line: '#27251f', soft: '#1d1c17', side: '#2b2410', sideink: '#ffe27a', smute: '#c2a95a', sline: '#3d3418', card: '#3a3115', acc: '#ff5f7e' } },
    { id: 'library', name: 'Library', tag: 'Burgundy, brass, classic serif', disp: '"Playfair Display"', dw: 500, ui: '"Source Sans 3"',
      light: { bg: '#ffffff', ink: '#23181a', mute: '#73666a', line: '#ece4e2', soft: '#f6f0ee', side: '#5a1f2b', sideink: '#fbf3ef', smute: '#d4a9a5', sline: '#723040', card: '#6b2837', acc: '#a87a22' },
      dark: { bg: '#140d0f', ink: '#f1e8e5', mute: '#a3959a', line: '#2a1c20', soft: '#1e1417', side: '#2e0f16', sideink: '#f6ebe6', smute: '#b88a8e', sline: '#43202a', card: '#3d1820', acc: '#d6a84a' } },
    { id: 'lavender', name: 'Lavender', tag: 'Soft purple, rounded type', disp: '"Quicksand"', dw: 600, ui: '"Quicksand"',
      light: { bg: '#ffffff', ink: '#241f36', mute: '#6d6787', line: '#ebe7f4', soft: '#f4f1fb', side: '#7b68d6', sideink: '#ffffff', smute: '#ded7fc', sline: '#8f7ee0', card: '#8a78dd', acc: '#f0703f' },
      dark: { bg: '#120f1c', ink: '#ece8f7', mute: '#9a93b5', line: '#241f35', soft: '#1b1729', side: '#251d45', sideink: '#f1edff', smute: '#a99ce0', sline: '#342a5c', card: '#2f2656', acc: '#ff9d73' } }
  ];

  /* ---------- little drawings (24x24 each) ---------- */
  const M = {
    ornament: (a, b) => `<circle cx="12" cy="14" r="7.5" fill="${a}"/><path d="M4.8 12.5h14.4M4.8 15.8h14.4" stroke="${b}" stroke-width="1.4" opacity=".75"/><rect x="9.5" y="4.6" width="5" height="3" rx="1" fill="#c9a227"/><circle cx="12" cy="3.4" r="1.5" fill="none" stroke="#c9a227" stroke-width="1.1"/><circle cx="9" cy="10.6" r="1.6" fill="#fff" opacity=".55"/>`,
    snowflake: a => `<g stroke="${a}" stroke-width="1.6" stroke-linecap="round" fill="none"><path d="M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10"/><path d="M9.5 3.6 12 6l2.5-2.4M9.5 20.4 12 18l2.5 2.4M3.6 10.2l3.2-1-1-3.2M20.4 13.8l-3.2 1 1 3.2M5.8 17.4l1-3.2-3.2-1M18.2 6.6l-1 3.2 3.2 1"/></g>`,
    star: a => `<polygon points="12,2 14.9,8.6 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.6" fill="${a}"/>`,
    holly: (a, b) => `<path d="M12 12C9 6 4.5 8 2 5c1 4 0 6 2 8 2 1.2 5 .2 8-1z" fill="${a}"/><path d="M12 12c3-6 7.5-4 10-7-1 4 0 6-2 8-2 1.2-5 .2-8-1z" fill="${a}"/><circle cx="10.3" cy="14.2" r="2.1" fill="${b}"/><circle cx="13.7" cy="14.2" r="2.1" fill="${b}"/><circle cx="12" cy="17" r="2.1" fill="${b}"/>`,
    tree: (a, b) => `<path d="M12 2.5 4.5 12.5h3.8L3.5 19.5h17l-4.8-7h3.8z" fill="${a}"/><rect x="10.6" y="19.5" width="2.8" height="3" fill="#7a4b2a"/><circle cx="12" cy="2.8" r="1.7" fill="#e8c547"/><circle cx="9.5" cy="15.5" r="1.1" fill="${b}"/><circle cx="14.5" cy="11.5" r="1.1" fill="${b}"/>`,
    gift: (a, b) => `<rect x="3.5" y="9" width="17" height="12" rx="1.5" fill="${a}"/><rect x="2.5" y="7" width="19" height="4" rx="1" fill="${a}"/><path d="M12 7v14" stroke="${b}" stroke-width="2.4"/><path d="M12 7c-2-4-6-4-5-1.5S12 7 12 7zm0 0c2-4 6-4 5-1.5S12 7 12 7z" fill="none" stroke="${b}" stroke-width="1.6"/>`,
    heart: a => `<path d="M12 21s-8.3-5.4-8.3-11.2A4.6 4.6 0 0 1 12 7.1a4.6 4.6 0 0 1 8.3 2.7C20.3 15.6 12 21 12 21z" fill="${a}"/>`,
    clover: a => `<g fill="${a}"><circle cx="12" cy="7.2" r="4.4"/><circle cx="7.3" cy="12.6" r="4.4"/><circle cx="16.7" cy="12.6" r="4.4"/></g><path d="M12 12.5q1 5.5 4.5 9.5" stroke="${a}" stroke-width="1.9" fill="none" stroke-linecap="round"/>`,
    egg: (a, b) => `<ellipse cx="12" cy="13" rx="7" ry="9" fill="${a}"/><path d="M5.3 11.5q3.3 2 6.7 0t6.7 0" stroke="${b}" stroke-width="1.9" fill="none"/><path d="M5.6 15.6q3.2 1.8 6.4 0t6.4 0" stroke="#fff" stroke-width="1.5" fill="none" opacity=".75"/>`,
    lily: (a, b) => `<path d="M12 22v-9" stroke="#4e8a3e" stroke-width="1.7"/><path d="M12 22q-4-1-6-4" stroke="#4e8a3e" stroke-width="1.5" fill="none"/><path d="M12 13 5 3.5q4 .8 7 4.5 3-3.7 7-4.5z" fill="${a}"/><path d="M12 13 9 9M12 13l3-4" stroke="${b}" stroke-width="1.1"/>`,
    flower: (a, b) => `<g fill="${a}">${[0, 72, 144, 216, 288].map(r => `<circle cx="${12 + 5.2 * Math.sin(r * Math.PI / 180)}" cy="${12 - 5.2 * Math.cos(r * Math.PI / 180)}" r="4"/>`).join('')}</g><circle cx="12" cy="12" r="3" fill="${b}"/>`,
    sun: a => `<circle cx="12" cy="12" r="5" fill="${a}"/><g stroke="${a}" stroke-width="1.9" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map(r => { const s = Math.sin(r * Math.PI / 180), c = Math.cos(r * Math.PI / 180); return `<path d="M${12 + 7.5 * s} ${12 - 7.5 * c}L${12 + 10.5 * s} ${12 - 10.5 * c}"/>`; }).join('')}</g>`,
    firework: (a, b) => `<g stroke-width="1.7" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => { const r = i * 30 * Math.PI / 180, s = Math.sin(r), c = Math.cos(r); return `<path d="M${12 + 3 * s} ${12 - 3 * c}L${12 + 9.5 * s} ${12 - 9.5 * c}" stroke="${i % 2 ? b : a}"/>`; }).join('')}</g><circle cx="12" cy="12" r="1.6" fill="${a}"/>`,
    leaf: a => `<path d="M4 20C4 9.5 11 3 21 3c0 10-6.5 17-17 17z" fill="${a}"/><path d="M4.5 19.5 15 9" stroke="#0003" stroke-width="1.3"/>`,
    pumpkin: a => `<ellipse cx="8" cy="14.5" rx="5" ry="6.8" fill="${a}"/><ellipse cx="16" cy="14.5" rx="5" ry="6.8" fill="${a}"/><ellipse cx="12" cy="14.5" rx="4.6" ry="7.3" fill="${a}" stroke="#0002"/><path d="M12 7.5q0-3 2.6-4.3" stroke="#4e6b2e" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    acorn: a => `<ellipse cx="12" cy="15" rx="5.4" ry="6.6" fill="${a}"/><path d="M5.2 11.5q6.8-6.5 13.6 0z" fill="#6b4423"/><path d="M12 5v3" stroke="#6b4423" stroke-width="2" stroke-linecap="round"/>`,
    confetti: (a, b) => `<rect x="3" y="4" width="3" height="6" rx="1" fill="${a}" transform="rotate(-20 4.5 7)"/><rect x="14" y="2" width="3" height="6" rx="1" fill="${b}" transform="rotate(30 15.5 5)"/><circle cx="10" cy="14" r="2" fill="${b}"/><rect x="16" y="14" width="3" height="6" rx="1" fill="${a}" transform="rotate(-35 17.5 17)"/><circle cx="5" cy="19" r="1.6" fill="${a}"/>`,
    wave: a => `<path d="M1 10q2.75-4 5.5 0t5.5 0 5.5 0 5.5 0M1 16q2.75-4 5.5 0t5.5 0 5.5 0 5.5 0" stroke="${a}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`
  };

  /* ---------- holiday months ---------- */
  const MONTHS = [
    { name: 'New Year', motifs: ['snowflake', 'star', 'confetti'], c: ['#3a7bd5', '#8fb0dd', '#d4a017'], acc: '#3a7bd5' },
    { name: "Valentine's", motifs: ['heart'], c: ['#e2457a', '#ff9ab5', '#b3123f'], acc: '#d6336c' },
    { name: "St. Patrick's", motifs: ['clover'], c: ['#2f9e44', '#6cc27d', '#1f7a35'], acc: '#2f9e44' },
    { name: 'Easter and spring', motifs: ['lily', 'egg', 'flower'], c: ['#a487dc', '#f2c94c', '#f5a3c0'], acc: '#8a63d2' },
    { name: 'Spring blooms', motifs: ['flower', 'leaf'], c: ['#f08a8a', '#f6c453', '#6aa56a'], acc: '#e0607e' },
    { name: 'Summer', motifs: ['sun', 'wave'], c: ['#f4a52a', '#2bb3c0', '#f7d154'], acc: '#e8890c' },
    { name: 'Fourth of July', motifs: ['firework', 'star'], c: ['#c8102e', '#1d4ed8', '#9ca3af'], acc: '#c8102e', bunting: true },
    { name: 'Late summer', motifs: ['sun', 'wave', 'leaf'], c: ['#1a9aa6', '#f4a52a', '#5bbf8a'], acc: '#1a9aa6' },
    { name: 'Early fall', motifs: ['leaf', 'acorn'], c: ['#d98324', '#b5651d', '#8a9a3b'], acc: '#c46a1a' },
    { name: 'Fall and Halloween', motifs: ['pumpkin', 'leaf'], c: ['#e86a17', '#b8461b', '#c79a2b'], acc: '#e0621a' },
    { name: 'Thanksgiving', motifs: ['leaf', 'acorn', 'pumpkin'], c: ['#b5651d', '#d98324', '#8c3b1f'], acc: '#b0561c' },
    { name: 'Christmas', motifs: ['ornament', 'snowflake', 'star', 'holly', 'tree', 'gift'], c: ['#c8102e', '#1f7a4d', '#d4a017'], acc: '#c8102e', garland: true }
  ];

  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const motif = (name, cfg, i) => M[name](cfg.c[i % cfg.c.length], cfg.c[(i + 1) % cfg.c.length]);
  const place = (inner, x, y, s, r, o) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(0)}) scale(${s.toFixed(2)}) translate(-12 -12)" opacity="${o}">${inner}</g>`;

  // a strip of scattered drawings, plus a garland or bunting where the month has one
  function band(month, opts) {
    const cfg = MONTHS[month]; const { w, h, n, o, dark, seed, edge, bottom } = opts;
    const R = rng(seed + month * 97);
    let out = '';
    if (edge && cfg.garland) {
      const sag = 22, step = w / 6; let d = 'M0 6';
      for (let i = 0; i < 6; i++) d += ` Q${step * i + step / 2} ${6 + sag} ${step * (i + 1)} 6`;
      out += `<path d="${d}" stroke="#2f6b3f" stroke-width="9" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#3f8a52" stroke-width="4" fill="none" stroke-dasharray="2 5" stroke-linecap="round"/>`;
      for (let i = 0; i < 6; i++) out += `<path d="M${step * i + step / 2} ${6 + sag / 2}v10" stroke="#c9a227" stroke-width="1.4"/>` + place(M.ornament(cfg.c[i % 3], '#fff'), step * i + step / 2, 6 + sag / 2 + 22, 1.15, 0, 1);
    }
    if (edge && cfg.bunting) {
      const step = w / 14; let d = 'M0 4'; const pts = [];
      for (let i = 0; i <= 14; i++) { const x = step * i, y = 4 + 10 * Math.sin(Math.PI * (i % 7) / 7); pts.push([x, y]); }
      out += `<path d="${pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')}" stroke="#8a8f98" stroke-width="1.5" fill="none"/>`;
      pts.slice(0, -1).forEach((p, i) => { const q = pts[i + 1], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2 + 20; out += `<path d="M${p[0] + 3} ${p[1]}L${q[0] - 3} ${q[1]}L${mx} ${my}z" fill="${['#c8102e', '#f5f5f5', '#1d4ed8'][i % 3]}" stroke="#0001"/>`; });
    }
    const top0 = edge && (cfg.garland || cfg.bunting) ? 40 : 6;
    for (let i = 0; i < n; i++) {
      const x = (i + .15 + R() * .7) / n * w;
      const y = bottom ? h - 14 - R() * (h * .75) : top0 + 14 + R() * (h - top0 - 28);
      const name = cfg.motifs[i % cfg.motifs.length];
      out += place(motif(name, cfg, i + (R() * 3 | 0)), x, y, .9 + R() * .9, (R() - .5) * 50, (o * (dark ? 1.25 : 1)).toFixed(2));
    }
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMin slice" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
  }
  const icon = (name, cfg) => `<svg viewBox="0 0 24 24">${M[name](cfg.c[0], cfg.c[1])}</svg>`;


  /* ---------- the patterned ribbon along the top of the calendar ---------- */
  const st = (a, b, w, ang) => `<pattern id="p" width="${w * 2}" height="${w * 2}" patternUnits="userSpaceOnUse" patternTransform="rotate(${ang})"><rect width="${w * 2}" height="${w * 2}" fill="${a}"/><rect width="${w}" height="${w * 2}" fill="${b}"/></pattern>`;
  const RIB = [
    `<pattern id="p" width="18" height="12" patternUnits="userSpaceOnUse"><rect width="18" height="12" fill="#1b3557"/><circle cx="4" cy="4" r="1.3" fill="#fff"/><circle cx="13" cy="8.5" r="1" fill="#e8f0fb"/></pattern>`,
    `<pattern id="p" width="22" height="12" patternUnits="userSpaceOnUse"><rect width="22" height="12" fill="#f8cbd6"/><path transform="translate(6 1.5) scale(.42)" d="M12 21s-8.3-5.4-8.3-11.2A4.6 4.6 0 0 1 12 7.1a4.6 4.6 0 0 1 8.3 2.7C20.3 15.6 12 21 12 21z" fill="#d6336c"/></pattern>`,
    `<pattern id="p" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#2f9e44"/><rect width="6" height="12" fill="#fff" opacity=".28"/><rect width="12" height="6" fill="#fff" opacity=".28"/></pattern>`,
    `<pattern id="p" width="40" height="12" patternUnits="userSpaceOnUse"><rect width="10" height="12" fill="#b9a3e6"/><rect x="10" width="10" height="12" fill="#f6d76b"/><rect x="20" width="10" height="12" fill="#f5a9c3"/><rect x="30" width="10" height="12" fill="#a8dcc0"/></pattern>`,
    `<pattern id="p" width="20" height="12" patternUnits="userSpaceOnUse"><rect width="20" height="12" fill="#ffe1e6"/>${[0, 72, 144, 216, 288].map(r => `<circle cx="${10 + 2.6 * Math.sin(r * Math.PI / 180)}" cy="${6 - 2.6 * Math.cos(r * Math.PI / 180)}" r="2" fill="#f28aa0"/>`).join('')}<circle cx="10" cy="6" r="1.4" fill="#ffd166"/></pattern>`,
    `<pattern id="p" width="24" height="12" patternUnits="userSpaceOnUse"><rect width="24" height="12" fill="#ffd166"/><path d="M0 7q6-5 12 0t12 0" stroke="#2bb3c0" stroke-width="2" fill="none"/></pattern>`,
    null,
    `<pattern id="p" width="18" height="12" patternUnits="userSpaceOnUse"><rect width="18" height="12" fill="#1a9aa6"/><circle cx="9" cy="6" r="3.4" fill="#f6b81d"/><circle cx="9" cy="6" r="1.5" fill="#6b3d17"/></pattern>`,
    `<pattern id="p" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#d98324"/><rect x="5" width="4" height="16" fill="#8a4a14" opacity=".45"/><rect y="5" width="16" height="4" fill="#8a4a14" opacity=".45"/><rect x="12" width="1" height="16" fill="#f3d9a4" opacity=".6"/></pattern>`,
    st('#e86a17', '#2a1c40', 7, 45),
    `<pattern id="p" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#9c4e1c"/><rect x="5" width="4" height="16" fill="#5e2e10" opacity=".5"/><rect y="5" width="16" height="4" fill="#5e2e10" opacity=".5"/><rect x="11" width="1" height="16" fill="#f3d9a4" opacity=".7"/><rect y="11" width="16" height="1" fill="#f3d9a4" opacity=".7"/></pattern>`,
    st('#c8102e', '#ffffff', 6, 45)
  ];
  function ribbon(month) {
    if (month === 6) return `<svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="s" width="16" height="12" patternUnits="userSpaceOnUse"><rect width="16" height="12" fill="#1d3c8f"/><circle cx="4" cy="3.5" r="1.1" fill="#fff"/><circle cx="12" cy="8.5" r="1.1" fill="#fff"/></pattern><pattern id="r" width="10" height="6" patternUnits="userSpaceOnUse"><rect width="10" height="3" fill="#d22e3c"/><rect y="3" width="10" height="3" fill="#fff"/></pattern></defs><rect width="100%" height="100%" fill="url(#r)"/><rect width="22%" height="100%" fill="url(#s)"/></svg>`;
    return `<svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><defs>${RIB[month]}</defs><rect width="100%" height="100%" fill="url(#p)"/></svg>`;
  }

  /* ---------- holiday dates (US) ---------- */
  const pad = n => String(n).padStart(2, '0');
  const key = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const nth = (y, m, dow, n) => { const f = new Date(y, m, 1).getDay(); return 1 + (dow - f + 7) % 7 + (n - 1) * 7; };
  const last = (y, m, dow) => { const L = new Date(y, m + 1, 0); return L.getDate() - (L.getDay() - dow + 7) % 7; };
  function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = (h + l - 7 * m + 114) % 31 + 1; return new Date(y, mo - 1, da); }
  const cache = {};
  function holidays(y) {
    if (cache[y]) return cache[y];
    const H = {}; const add = (m, d, name, mo) => { H[key(y, m, d)] = { name, motif: mo }; };
    add(0, 1, "New Year's Day", 'confetti'); add(0, nth(y, 0, 1, 3), 'MLK Day', 'star');
    add(1, 14, "Valentine's Day", 'heart'); add(1, nth(y, 1, 1, 3), "Presidents' Day", 'star');
    add(2, 17, "St. Patrick's Day", 'clover');
    const E = easter(y); const ed = (n, name, mo) => { const d = new Date(E.getFullYear(), E.getMonth(), E.getDate() + n); add(d.getMonth(), d.getDate(), name, mo); };
    ed(-7, 'Palm Sunday', 'leaf'); ed(-2, 'Good Friday', 'lily'); ed(0, 'Easter', 'lily');
    add(4, nth(y, 4, 0, 2), "Mother's Day", 'flower'); add(4, last(y, 4, 1), 'Memorial Day', 'star');
    add(5, nth(y, 5, 0, 3), "Father's Day", 'sun'); add(5, 19, 'Juneteenth', 'star');
    add(6, 4, 'Independence Day', 'firework');
    add(8, nth(y, 8, 1, 1), 'Labor Day', 'leaf');
    add(9, 31, 'Halloween', 'pumpkin');
    add(10, 11, 'Veterans Day', 'star'); add(10, nth(y, 10, 4, 4), 'Thanksgiving', 'pumpkin');
    add(11, 24, 'Christmas Eve', 'star'); add(11, 25, 'Christmas', 'tree'); add(11, 31, "New Year's Eve", 'confetti');
    return (cache[y] = H);
  }
  function holidayOn(ds) { const y = +ds.slice(0, 4); return holidays(y)[ds] || null; }
  const monthOf = ds => +ds.slice(5, 7) - 1;
  const holIcon = (ds) => { const h = holidayOn(ds); if (!h) return ''; const cfg = MONTHS[monthOf(ds)]; return icon(h.motif, cfg); };

  root.WallThemes = { THEMES, MONTHS, ribbon, icon, holidayOn, holIcon };
})(typeof window !== 'undefined' ? window : globalThis);
