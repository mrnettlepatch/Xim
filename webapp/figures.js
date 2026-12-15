// Ilustraciones esquemáticas por fases de cada ejercicio.
// Una figura articulada (vista lateral o frontal) se coloca con ángulos o con
// puntos de destino (cinemática inversa de dos segmentos) y se dibuja en SVG.
const FIG = (() => {
const L = {tr:46, nk:7, hr:8, ua:26, fa:24, th:38, sh:36, ft:11};
const G = 150, RAD = Math.PI/180;
const dir = a => [Math.sin(a*RAD), Math.cos(a*RAD)];          // 0 = abajo, 90 = delante (derecha), 180 = arriba
const ang = v => Math.atan2(v[0], v[1])/RAD;
const add = (p, v, k=1) => [p[0]+v[0]*k, p[1]+v[1]*k];
const sub = (a, b) => [a[0]-b[0], a[1]-b[1]];
const len = v => Math.hypot(v[0], v[1]);
const mid = (a, b, k=.5) => [a[0]+(b[0]-a[0])*k, a[1]+(b[1]-a[1])*k];
const f1 = n => Math.round(n*10)/10;

function ik(b, t, l1, l2, s){
  const v = sub(t, b);
  let d = len(v); d = Math.max(Math.abs(l1-l2)+.01, Math.min(d, l1+l2-.01));
  const a0 = ang(v);
  const c = (l1*l1 + d*d - l2*l2)/(2*l1*d);
  const a1 = a0 + s*Math.acos(Math.max(-1, Math.min(1, c)))/RAD;
  const m = add(b, dir(a1), l1);
  return [a1, ang(sub(t, m))];
}
function limb(base, spec, l1, l2, J){
  if (Array.isArray(spec)) return spec;
  let t = typeof spec.to === 'function' ? spec.to(J) : typeof spec.to === 'string' ? J[spec.to] : spec.to;
  if (spec.o) t = add(t, spec.o);
  return ik(base, t, l1, l2, spec.b ?? 1);
}
function chain(J, base, spec, l1, l2, names){
  const [a, b] = limb(base, spec, l1, l2, J);
  J[names[0]] = add(base, dir(a), l1);
  J[names[1]] = add(J[names[0]], dir(b), l2);
  return b;
}

// --- postura en vista lateral (la figura mira a la derecha)
function side(p){
  const J = {side:true};
  J.hip = p.hip;
  let t = p.t ?? 0;
  if (p.sp) { const v = sub(p.sp, p.hip); t = Math.atan2(v[0], -v[1])/RAD; }
  const u = [Math.sin(t*RAD), -Math.cos(t*RAD)], f = [Math.cos(t*RAD), Math.sin(t*RAD)];
  J.u = u; J.f = f; J.bk = p.bk || 0;
  J.sh = add(J.hip, u, L.tr);
  const tn = t + (p.n || 0), un = [Math.sin(tn*RAD), -Math.cos(tn*RAD)];
  J.nk = add(J.sh, un, 3);
  J.hd = add(J.sh, un, L.nk + L.hr);
  J.fn = [Math.cos(tn*RAD), Math.sin(tn*RAD)];
  J.ch = add(add(J.sh, u, -12), f, 7);
  J.belly = add(add(J.hip, u, 14), f, 8);
  J.lb = add(add(J.hip, u, 12), f, -7);
  for (const [k, spec, ft] of [['2', p.l2 ?? p.l1 ?? [0,0], p.ft2 ?? p.ft1], ['', p.l1 ?? [0,0], p.ft1]]) {
    const sh = chain(J, J.hip, spec, L.th, L.sh, ['kn'+k, 'an'+k]);
    J['to'+k] = add(J['an'+k], dir(ft ?? sh + 90), L.ft);
  }
  chain(J, J.sh, p.a1 ?? [4,4], L.ua, L.fa, ['el', 'hn']);
  chain(J, J.sh, p.a2 ?? p.a1 ?? [4,4], L.ua, L.fa, ['el2', 'hn2']);
  return J;
}

// --- postura en vista frontal (o desde arriba). a1/l1 = lado izquierdo de la pantalla; a2/l2 por defecto en espejo
const mirror = s => Array.isArray(s) ? s.map(x => -x) : s;
function front(p){
  const J = {side:false};
  const [x, y] = p.hip;
  J.hip = [x, y];
  J.shL = [x-14, y-44]; J.shR = [x+14, y-44];
  J.hipL = [x-9, y]; J.hipR = [x+9, y];
  J.sh = [x, y-44];
  J.hd = [x + (p.tilt || 0), y-44-L.nk-L.hr];
  chain(J, J.shL, p.a1 ?? [-8,-4], L.ua, L.fa, ['el', 'hn']);
  chain(J, J.shR, p.a2 ?? mirror(p.a1 ?? [-8,-4]), L.ua, L.fa, ['el2', 'hn2']);
  chain(J, J.hipL, p.l1 ?? [-3,0], L.th, L.sh, ['kn', 'an']);
  chain(J, J.hipR, p.l2 ?? mirror(p.l1 ?? [-3,0]), L.th, L.sh, ['kn2', 'an2']);
  J.to = add(J.an, [-7, 0]); J.to2 = add(J.an2, [7, 0]);
  J.ch = [x, y-34];
  return J;
}

// --- dibujo
const P = a => f1(a[0])+','+f1(a[1]);
const ln = (a, b, w, c) => '<line x1="'+f1(a[0])+'" y1="'+f1(a[1])+'" x2="'+f1(b[0])+'" y2="'+f1(b[1])+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"/>';
const FG = 'var(--fig)', FG2 = 'var(--fig2)', EQ = 'var(--eq)', AC = 'var(--acc)';

function prop(q){
  const [k, ...a] = q;
  if (k === 'ln') return ln(a[0], a[1], a[2] || 4, EQ);
  if (k === 'rc') return '<rect x="'+f1(a[0])+'" y="'+f1(a[1])+'" width="'+f1(a[2])+'" height="'+f1(a[3])+'" rx="2" fill="'+EQ+'"/>';
  if (k === 'ci') return '<circle cx="'+f1(a[0][0])+'" cy="'+f1(a[0][1])+'" r="'+a[1]+'" fill="'+(a[2] || EQ)+'"/>';
  if (k === 'db') return '<circle cx="'+f1(a[0][0])+'" cy="'+f1(a[0][1])+'" r="5.5" fill="var(--bg)" stroke="'+FG+'" stroke-width="3"/>';
  if (k === 'bb') return '<circle cx="'+f1(a[0][0])+'" cy="'+f1(a[0][1])+'" r="'+(a[1] || 11)+'" fill="var(--bg)" stroke="'+FG+'" stroke-width="3"/><circle cx="'+f1(a[0][0])+'" cy="'+f1(a[0][1])+'" r="2" fill="'+FG+'"/>';
  if (k === 'cb') return ln(a[0], a[1], 1.6, FG2) + '<circle cx="'+f1(a[0][0])+'" cy="'+f1(a[0][1])+'" r="4" fill="none" stroke="'+EQ+'" stroke-width="3"/>';
  if (k === 'ar') return arrow(a[0], a[1]);
  if (k === 'tx') return '<text x="'+f1(a[0])+'" y="'+f1(a[1])+'" font-size="11" fill="var(--mute)" text-anchor="'+(a[3] || 'middle')+'">'+a[2]+'</text>';
  return '';
}
function arrow(a, b){
  const v = sub(b, a), d = len(v); if (d < 5) return '';
  const n = [v[0]/d, v[1]/d], h = add(b, n, -7), w = [-n[1]*4, n[0]*4];
  return ln(a, h, 2.6, AC) + '<path d="M'+P(b)+' L'+P(add(h, w))+' L'+P(add(h, w, -1))+'Z" fill="'+AC+'"/>';
}
function body(J){
  let s = '';
  if (J.side) {
    const lim = (k, c, w) => ln(J['kn'+k] ? J.hip : J.hip, J['kn'+k], w, c);
    const leg = (k, c) => ln(J.hip, J['kn'+k], 8, c) + ln(J['kn'+k], J['an'+k], 7, c) + ln(J['an'+k], J['to'+k], 5, c);
    const arm = (k, c) => ln(J.sh, J['el'+k], 6.5, c) + ln(J['el'+k], J['hn'+k], 5.5, c);
    s += leg('2', FG2) + arm('2', FG2);
    const m = mid(J.hip, J.sh), c = add(m, J.f, -J.bk);
    s += '<path d="M'+P(J.hip)+' Q'+P(c)+' '+P(J.sh)+'" fill="none" stroke="'+FG+'" stroke-width="13" stroke-linecap="round"/>';
    s += ln(J.sh, J.nk, 6, FG) + '<circle cx="'+f1(J.hd[0])+'" cy="'+f1(J.hd[1])+'" r="'+L.hr+'" fill="'+FG+'"/>' + ln(add(J.hd, J.fn, 6), add(J.hd, J.fn, 10.5), 3.5, FG);
    s += leg('', FG) + arm('', FG);
  } else {
    const leg = (h, k, c) => ln(h, J['kn'+k], 8, c) + ln(J['kn'+k], J['an'+k], 7, c) + ln(J['an'+k], J['to'+k], 5, c);
    s += leg(J.hipL, '', FG) + leg(J.hipR, '2', FG);
    s += '<path d="M'+P(J.shL)+' L'+P(J.shR)+' L'+P(J.hipR)+' L'+P(J.hipL)+'Z" fill="'+FG+'" stroke="'+FG+'" stroke-width="6" stroke-linejoin="round"/>';
    s += ln(J.sh, J.hd, 6, FG) + '<circle cx="'+f1(J.hd[0])+'" cy="'+f1(J.hd[1])+'" r="'+(L.hr+.5)+'" fill="'+FG+'"/>';
    s += ln(J.shL, J.el, 6.5, FG) + ln(J.el, J.hn, 5.5, FG) + ln(J.shR, J.el2, 6.5, FG) + ln(J.el2, J.hn2, 5.5, FG);
  }
  return s;
}
// encuadre común para todas las fases de un ejercicio (proporción 4:3)
function box(ex){
  if (ex._box) return ex._box;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = G + 2;
  const put = p => { if (!Array.isArray(p) || typeof p[0] !== 'number' || p.length !== 2) return; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); };
  for (const fr of ex.f) {
    const J = (ex.v === 'front' ? front : side)(fr);
    for (const [k, v] of Object.entries(J)) if (!['u','f','fn','bk','side'].includes(k)) put(v);
    put(add(J.hd, [-9,-9])); put(add(J.hd, [9,9]));
    for (const src of [ex.pr, fr.pr]) if (src) for (const q of src(J)) {
      if (q[0] === 'rc') { if (q[4] < 150) { put([q[1], q[2]]); put([q[1]+q[3], q[2]+q[4]]); } }
      else if (q[0] === 'ci' || q[0] === 'bb' || q[0] === 'db') { const r = q[2] && typeof q[2] === 'number' ? q[2] : 11; put(add(q[1], [-r,-r])); put(add(q[1], [r,r])); }
      else if (q[0] === 'tx') put([q[1], q[2]-10]);
      else q.slice(1).forEach(put);
    }
  }
  const pad = 12; x0 -= pad; y0 -= pad; x1 += pad; y1 += 6;
  let w = x1 - x0, h = y1 - y0;
  if (w/h > 4/3) { const nh = w*3/4; y0 -= nh - h; h = nh; } else { const nw = h*4/3; x0 -= (nw - w)/2; w = nw; }
  return ex._box = [f1(x0), f1(y0), f1(w), f1(h)];
}
function frame(ex, i){
  const fr = ex.f[i], J = (ex.v === 'front' ? front : side)(fr);
  const nx = ex.f[i+1] && !fr.noar ? (ex.v === 'front' ? front : side)(ex.f[i+1]) : null;
  const bx = box(ex);
  let s = '<line x1="'+(bx[0]-5)+'" y1="'+(G+.5)+'" x2="'+(bx[0]+bx[2]+5)+'" y2="'+(G+.5)+'" stroke="var(--line)" stroke-width="2"/>';
  const back = [], fore = [];
  for (const src of [ex.pr, fr.pr]) if (src) for (const q of src(J)) (q[0] === 'db' || q[0] === 'bb' || q[0] === 'ar' || q[0] === 'cb' || q.fore ? fore : back).push(q);
  s += back.map(prop).join('') + body(J) + fore.map(prop).join('');
  const tr = fr.tr ?? ex.tr;
  if (nx && tr) for (const k of [].concat(tr)) {
    const a = J[k], b = nx[k];
    if (a && b && len(sub(b, a)) > 6) s += arrow(mid(a, b, .12), mid(a, b, .88));
  }
  if (fr.bad) { const x = bx[0]+bx[2]-24, y = bx[1]+6; s += '<path d="M'+x+' '+y+' l16 16 M'+(x+16)+' '+y+' l-16 16" stroke="'+AC+'" stroke-width="4" stroke-linecap="round"/>'; }
  return '<svg viewBox="'+bx.join(' ')+'" role="img" aria-label="'+(fr.c || '')+'">'+s+'</svg>';
}

// --- ayudas de postura
const st = o => ({hip:[100,76], t:0, a1:[4,4], l1:[0,0], ...o});
const sup = o => ({hip:[110,144], t:-90, a1:[92,92], l1:[150,25], ...o});
const pro = o => ({hip:[92,144], t:90, a1:[-90,-90], l1:[-90,-90], ...o});
const quad = o => ({hip:[70,108], t:80, a1:[0,0], l1:[0,-90], ...o});
const seat = o => ({hip:[86,112], t:0, a1:[4,4], l1:[90,0], ...o});
const fst = o => ({hip:[100,76], a1:[-8,-4], l1:[-3,0], ...o});
// cuerpo recto desde los tobillos con una inclinación dada (grados sobre el suelo)
function plank(ax, ay, deg, o){
  const v = [Math.cos(deg*RAD), -Math.sin(deg*RAD)];
  const hip = add([ax, ay], v, L.th + L.sh);
  const la = ang([-v[0], -v[1]]);
  return {hip, t: Math.atan2(v[0], -v[1])/RAD, l1:[la, la], ...o};
}
const bench = (x1, x2, y) => [['rc', x1, y, x2-x1, 6], ['ln', [x1+6, y+6], [x1+6, G], 3], ['ln', [x2-6, y+6], [x2-6, G], 3]];
const seatPad = (x, y) => [['rc', x-16, y+6, 34, 6], ['ln', [x, y+12], [x, G], 3]];
const wall = x => [['rc', x, -30, 8, 180]];
const both = J => [['db', J.hn], ['db', J.hn2]];

// --- ejercicios (clave = nombre de la nota de técnica)
const E = {};
E['Respiración diafragmática en supino'] = {pr: J => [['rc', 120, 102, 44, 5], ['ln', [126,107], [126,G], 3], ['ln', [158,107], [158,G], 3]],
  f:[sup({hip:[100,144], l1:[180,90], pr: J => [['ar', [64,140], [64,122]]], c:'Inhala suave: se abren los lados de las costillas'}),
     sup({hip:[100,144], l1:[180,90], pr: J => [['ar', [64,122], [64,138]]], c:'Exhala lento 6-10 s: costillas abajo, hombros quietos'})]};
E['Chin tuck (retracción cervical)'] = {tr:'hd', pr: J => [['ci', add(J.sh, [-5, 3]), 4.5]],
  f:[sup({n:-10, c:'Cabeza apoyada, toalla bajo el cuello'}), sup({n:14, c:'Gesto de «sí»: nuca larga, papada, sin apretar'})]};
E['Extensión torácica sobre toalla o foam roller'] = {tr:'sh', pr: J => [['ci', [82,140], 8]],
  f:[{hip:[120,144], sp:[78,124], n:-10, bk:5, a1:{to: J => add(J.hd, [-4,-6]), b:-1}, l1:[150,25], c:'Rodillo bajo las escápulas, manos en la nuca'},
     {hip:[120,144], sp:[74,138], n:-20, bk:-7, a1:{to: J => add(J.hd, [-4,-6]), b:-1}, l1:[150,25], c:'Exhala y extiende solo la zona dorsal, sin arquear la lumbar'}]};
E['W y Y en prono'] = {v:'front', tr:'hn',
  f:[fst({hip:[100,90], a1:[-60,-170], pr: () => [['tx', 100, -20, 'Vista desde arriba']], c:'W: codos atrás y abajo, pulgares arriba'}),
     fst({hip:[100,90], a1:[-150,-150], c:'Y: brazos en diagonal, despega unos centímetros'})]};
E['Wall angels / wall slides'] = {v:'front', tr:'hn',
  f:[fst({a1:[-88,-178], c:'Brazos en W contra la pared, lumbar apoyada'}), fst({a1:[-155,-160], c:'Desliza a Y sin encoger los hombros y vuelve'})]};
E['Isométrico cervical frontal'] = {
  f:[st({a1:{to: J => add(J.hd, [11, 0]), b:-1}, pr: J => [['ar', add(J.hd, [26, 0]), add(J.hd, [14, 0])], ['tx', 158, 40, '10-15 %, 6 s']], c:'Palma en la frente: empuja sin que la cabeza se mueva'})]};
E['Rodillas al pecho y balanceo lateral'] = {tr:'kn',
  f:[sup({c:'Boca arriba, rodillas dobladas'}), sup({l1:[-150,120], a1:{to:'kn', b:-1}, c:'Abraza las rodillas hacia el pecho y suelta; luego déjalas caer a un lado y al otro'})]};
E['Descompresión en prono (esfinge)'] = {
  f:[pro({hip:[84,144], t:58, n:10, a1:[0,90], pr: () => [['tx', 150, 90, '40-60 s']], c:'Codos bajo los hombros, pelvis en el suelo, espalda relajada'})]};
E['Disociación lumbopélvica en cuadrupedia'] = {tr:'hip',
  f:[quad({bk:-9, hip:[68,107], c:'Bascula la pelvis: lumbar se curva'}), quad({bk:9, hip:[72,109], c:'Mete el coxis; la espalda alta no se mueve'})]};
E['Dead bug'] = {tr:['an','hn2'],
  f:[sup({hip:[115,144], a1:[180,180], l1:[180,90], c:'Brazos al techo, caderas y rodillas a 90°, lumbar pegada'}),
     sup({hip:[115,144], a1:[180,180], a2:[-100,-96], l1:[100,96], l2:[180,90], c:'Baja pierna y brazo contrarios sin despegar la lumbar'})]};
E['Puente de glúteo en retroversión'] = {tr:'hip',
  f:[sup({hip:[104,144], l1:{to:[132,147], b:1}, c:'Talones cerca de los glúteos, mete el coxis'}),
     {hip:[106,118], sp:[64,146], t:0, a1:[92,92], l1:{to:[132,147], b:1}, c:'Empuja con los talones hasta alinear rodilla, cadera y hombro'}]};
E['Plancha lateral'] = {tr:'hip',
  f:[{hip:[86,138], sp:[124,104], a1:[0,90], l1:{to:[50,146], b:-1}, ft1:-90, c:'De lado, codo bajo el hombro'},
     {hip:[88,120], sp:[124,104], a1:[0,90], l1:{to:[50,146], b:-1}, ft1:-90, c:'Sube la cadera en línea y respira'}]};
E['Estiramiento de piramidal/glúteo tumbado'] = {tr:'kn2',
  f:[sup({hip:[118,144], l2:[150,25], l1:{to: J => add(J.kn2, [0,-4]), b:-1}, c:'Tobillo sobre la rodilla contraria'}),
     sup({hip:[118,144], l2:[-165,112], l1:{to: J => add(J.kn2, [6,-2]), b:-1}, a1:{to:'kn2', b:-1}, c:'Acerca el muslo al pecho: estira el glúteo'})]};
E['Liberación del pectoral menor con pelota'] = {tr:'hn', pr: J => [...wall(140), ['ci', add(J.sh, [10, 4]), 5, 'var(--acc)']],
  f:[st({hip:[110,76], t:6, c:'Pelota bajo la clavícula, contra la pared'}), st({hip:[110,76], t:6, a1:[160,170], c:'Mueve el brazo arriba y abajo despacio'})]};
E['Protracción en cuadrupedia (serrato)'] = {tr:'sh',
  f:[quad({bk:-4, hip:[70,110], c:'Brazos rectos: deja que el pecho baje entre los omóplatos'}), quad({bk:10, hip:[70,106], c:'Empuja el suelo y separa los omóplatos, 3 s'})]};
E['Retracción interescapular de pie'] = {v:'front', tr:'hn',
  f:[fst({a1:[-4,40], c:'Codos pegados, antebrazos delante'}), fst({a1:[-4,-95], c:'Gira los antebrazos hacia fuera y junta los omóplatos'})]};
E['Liberación de cápsula posterior (sleeper suave)'] = {tr:'hn',
  f:[sup({a1:[180,180], pr: () => [['tx', 100, 70, 'Tumbado sobre el lado rígido']], c:'Brazo de abajo a 90°, antebrazo vertical'}),
     sup({a1:[180,130], pr: J => [['ar', add(J.hn, [-6,-16]), add(J.hn, [2,-4])]], c:'Empuja suave el antebrazo hacia el suelo'})]};
E['Deslizamiento neural de brazo'] = {v:'front', tr:'hn',
  f:[fst({a1:[-90,-170], c:'Brazo a la altura del hombro, codo doblado'}), fst({a1:[-90,-90], tilt:6, c:'Estira el codo y, si lo toleras, inclina la cabeza al otro lado'})]};
E['Pectoral en marco de puerta'] = {pr: () => [['rc', 74, -30, 8, 180]],
  f:[st({hip:[100,76], a1:{to:[80,18], b:1}, c:'Antebrazo en el marco, codo a la altura del hombro'}),
     st({hip:[112,76], l1:[18,0], l2:[-10,0], a1:{to:[80,18], b:1}, c:'Da un paso adelante hasta notar el pecho'})]};
E['«Mejor estiramiento del mundo»'] = {tr:'hn',
  f:[{hip:[92,116], t:62, n:20, l1:{to:[140,147], b:1}, l2:[-56,-92], a1:{to:[128,148], b:1}, a2:{to:[134,148], b:1}, c:'Zancada, mano por dentro del pie'},
     {hip:[92,116], t:62, n:-40, l1:{to:[140,147], b:1}, l2:[-56,-92], a1:[176,180], a2:{to:[134,148], b:1}, c:'Gira el tronco y abre el brazo al techo'}]};
E['Rotación de cadera sentado (90/90)'] = {v:'front', tr:'kn',
  f:[{hip:[100,142], a1:[-40,-10], a2:[40,10], l1:[-120,-40], l2:[-70,-5], c:'Sentado, rodillas a 90°, manos atrás'},
     {hip:[100,142], a1:[-40,-10], a2:[40,10], l1:[70,5], l2:[120,40], c:'Gira las dos rodillas al otro lado'}]};
E['Zancada semiarrodillada con retroversión (psoas activo)'] = {tr:'hip',
  f:[{hip:[86,108], t:0, l1:{to:[124,148], b:1}, l2:[-8,-90], c:'Rodilla de atrás en el suelo'},
     {hip:[92,108], t:-2, bk:5, l1:{to:[124,148], b:1}, l2:[-18,-90], a2:[178,180], c:'Mete el coxis, aprieta el glúteo y sube el brazo'}]};
E['Sentadilla profunda mantenida con apoyo'] = {pr: () => [['rc', 160, -30, 6, 180]],
  f:[st({a1:{to:[160,40], b:-1}, c:'Agarrado a un apoyo'}), {hip:[96,130], t:30, l1:{to:[116,148], b:1}, a1:{to:[160,80], b:-1}, c:'Baja tan profundo como permita la espalda y respira'}]};
E['Liberación de isquiotibiales con pelota'] = {tr:'an', pr: J => [...seatPad(86, 112), ['ci', [104,123], 5, 'var(--acc)']],
  f:[seat({c:'Pelota bajo el muslo, cerca del glúteo'}), seat({l1:[90,80], c:'Estira y dobla la rodilla despacio'})]};

// gimnasio
const jalon = (h, c) => seat({hip:[86,112], t:-12, l1:[88,0], a1:{to:h, b:-1}, c,
  pr: J => [['rc', 112, 92, 12, 10], ['cb', [96,-30], J.hn], ['ln', [80,J.hn[1]], [114,J.hn[1]], 4]]});
E['Jalón al pecho (agarre neutro, prono o supino)'] = {tr:'hn', pr: () => seatPad(86, 112),
  f:[jalon([94,-12], 'Muslos bloqueados, brazos arriba'), jalon([90,60], 'Baja hombros y lleva la barra a la parte alta del pecho')]};
const hang = (sy, c, extra) => ({hip:[98, sy+46], t:-4, a1:{to:[100,-14], b:-1}, l1:[2,-60], c, ...extra});
E['Dominadas asistidas en máquina'] = {tr:'sh', pr: J => [['ln', [70,-14], [130,-14], 4], ['rc', J.kn[0]-16, J.kn[1]+4, 30, 6]],
  f:[hang(36, 'Colgado con los hombros activos, rodillas en la plataforma'), hang(-4, 'Pecho hacia la barra y baja controlado')]};
const rowMach = (hx, c) => seat({hip:[78,112], t:8, l1:{to:[118,148], b:1}, a1:{to:[hx,82], b:1}, a2:{to:[hx,82], b:1}, c,
  pr: J => [['rc', J.sh[0]+10, 66, 7, 30], ['ln', [hx,82], [hx+6,82], 6]]});
E['Remo en máquina con apoyo de pecho'] = {tr:'hn', pr: () => [...seatPad(78,112), ['rc', 150, 40, 8, 110]],
  f:[rowMach(146, 'Pecho apoyado, brazos estirados'), rowMach(108, 'Codos atrás y junta los omóplatos')]};
const cableRow = (h, c, a2) => ({hip:[66,128], t:0, l1:{to:[126,136], b:1}, ft1:200, a1:{to:h, b:1}, a2: a2 || {to:h, b:1}, c,
  pr: J => [['cb', [158,116], J.hn]]});
E['Remo en polea baja (agarre neutro; agarre ancho con codos abiertos)'] = {tr:'hn', pr: () => [['rc', 40, 134, 50, 6], ['rc', 128, 112, 6, 38], ['rc', 156, 100, 10, 50]],
  f:[cableRow([122,108], 'Tronco vertical, brazos estirados'), cableRow([86,112], 'Tira hacia el ombligo sin balancear el tronco')]};
E['Remo en polea baja a una mano'] = {tr:'hn', pr: () => [['rc', 40, 134, 50, 6], ['rc', 128, 112, 6, 38], ['rc', 156, 100, 10, 50]],
  f:[cableRow([122,108], 'Un brazo estirado, tronco quieto', [10,0]), cableRow([84,112], 'Codo al costado sin adelantar el hombro', [10,0])]};
E['Face pull en polea con cuerda'] = {tr:'hn', pr: J => [['rc', 172, -30, 10, 180], ['cb', [172,8], J.hn]],
  f:[st({hip:[96,76], a1:{to:[146,22], b:1}, c:'Polea a la altura de la frente, brazos estirados'}),
     st({hip:[96,76], a1:{to: J => add(J.hd, [6,4]), b:-1}, c:'Tira a la cara con codos altos, puños junto a las orejas'})]};
E['Pullover en polea alta (brazos rectos)'] = {tr:'hn', pr: J => [['rc', 172, -30, 10, 180], ['cb', [172,-20], J.hn]],
  f:[st({hip:[96,76], t:16, l1:[-6,0], l2:[10,0], a1:[148,148], c:'Paso atrás, brazos casi rectos a la altura de los ojos'}),
     st({hip:[96,76], t:16, l1:[-6,0], l2:[10,0], a1:[20,20], c:'Arco hasta los muslos sin arquear la lumbar'})]};
E['Rotación externa en polea'] = {v:'front', tr:'hn', pr: J => [['rc', 180, -30, 10, 180], ['cb', [180,52], J.hn]],
  f:[fst({a1:[-4,-4], a2:[4,-60], c:'Codo pegado (toalla), antebrazo cruzado delante'}), fst({a1:[-4,-4], a2:[4,80], c:'Gira el antebrazo hacia fuera y vuelve despacio'})]};
E['Pallof press'] = {tr:'hn', pr: J => [['ci', [60,34], 5], ['ln', [60,34], J.hn, 1.6], ['tx', 50, 18, 'polea a tu lado', 'middle']],
  f:[st({l1:[-8,0], l2:[8,0], a1:{to: J => add(J.sh, [8,12]), b:1}, c:'De lado a la polea, agarre en el pecho'}),
     st({l1:[-8,0], l2:[8,0], a1:[90,90], c:'Empuja y aguanta 2 s sin que el tronco gire'})]};
E['Leñador en polea (alto a bajo)'] = {v:'front', tr:'hn', pr: J => [['rc', 6, -30, 10, 180], ['cb', [16,-14], J.hn]],
  f:[fst({l1:[-10,0], a1:{to:[52,6], b:-1}, a2:{to:[58,10], b:1}, c:'Polea alta, manos arriba a un lado'}),
     fst({l1:[-10,0], a1:{to:[128,82], b:-1}, a2:{to:[134,86], b:-1}, c:'Diagonal hasta la cadera contraria girando con caderas y pies'})]};
E['Y en polea baja'] = {v:'front', tr:'hn', pr: J => [['rc', 180, 140, 14, 10], ['cb', [186,140], J.hn]],
  f:[fst({a1:{to:[104,74], b:-1}, c:'Mano delante de la cadera contraria'}), fst({a1:[-152,-150], c:'Sube en diagonal a Y, pulgar arriba'})]};
E['Pájaros en máquina (contractora inversa) / en polea cruzada'] = {v:'front', tr:'hn',
  f:[fst({a1:{to:[94,36], b:-1}, c:'Brazos al frente a la altura de los hombros'}), fst({a1:[-92,-95], c:'Abre en cruz sin encoger los hombros'})]};
const pressMach = (hx, c) => seat({hip:[78,112], t:-4, l1:{to:[118,148], b:1}, a1:{to:[hx,46], b:-1}, c,
  pr: J => [['rc', J.sh[0]-14, 50, 7, 62], ['ln', [hx,40], [hx,52], 6]]});
E['Press de pecho en máquina'] = {tr:'hn', pr: () => seatPad(78,112),
  f:[pressMach(98, 'Espalda apoyada, agarres a la altura del pecho'), pressMach(124, 'Empuja sin bloquear los codos')]};
E['Press de hombro en máquina (agarre neutro)'] = {tr:'hn', pr: J => [...seatPad(78,112), ['rc', J.sh[0]-14, 40, 7, 72]],
  f:[seat({hip:[78,112], t:-4, l1:{to:[118,148], b:1}, a1:{to: J => add(J.sh, [6,-6]), b:-1}, c:'Agarres a la altura de los hombros'}),
     seat({hip:[78,112], t:-4, l1:{to:[118,148], b:1}, a1:[176,178], c:'Empuja arriba sin encoger ni bloquear'})]};
E['Push-up plus en pared / de rodillas'] = {tr:'sh', pr: () => wall(150),
  f:[st({hip:[96,76], t:24, a1:{to:[150,30], b:-1}, c:'Manos en la pared, haz la flexión'}),
     st({hip:[96,76], t:24, bk:7, a1:{to:[150,30], b:-1}, pr: J => [['ar', add(J.ch, [-26,-6]), add(J.ch, [-26,-18])]], c:'Al final empuja un poco más y separa los omóplatos'})]};
const press45 = (k, c) => ({hip:[62,124], t:-62, n:30, a1:{to:[78,128], b:1}, l1:{to:k, b:1}, c,
  pr: J => [['ln', add(J.an, [-12,-12]), add(J.an, [14,14]), 5], ['ln', [20,98], [64,132], 6], ['ln', [64,132], [120,132], 6]]});
E['Prensa de piernas (y a una pierna)'] = {tr:'an',
  f:[press45([96,90], 'Espalda y glúteos pegados, rodillas a unos 90°'), press45([124,62], 'Empuja con todo el pie sin bloquear las rodillas')]};
E['Gemelos en prensa / de pie'] = {tr:'hip', pr: () => [['rc', 98, 138, 50, 12]],
  f:[st({hip:[90,68], ft1:100, c:'Puntas en el borde, talón abajo'}), st({hip:[90,58], ft1:52, c:'Sube de puntillas y pausa arriba'})]};
E['Curl femoral sentado / tumbado (y a una pierna)'] = {tr:'an', pr: J => [...seatPad(80,112), ['rc', 96, 98, 30, 6], ['ci', add(J.an, [2,6]), 5]],
  f:[seat({hip:[80,112], t:-10, l1:[92,92], c:'Rodillo encima del talón, piernas estiradas'}), seat({hip:[80,112], t:-10, l1:[92,-20], c:'Dobla la rodilla al máximo y vuelve en 2-3 s'})]};
E['Extensión de cuádriceps'] = {tr:'an', pr: J => [...seatPad(80,112), ['rc', J.hip[0]-14, 60, 7, 54], ['ci', add(J.an, [5,-3]), 5]],
  f:[seat({hip:[80,112], c:'Espalda apoyada, rodillo delante del tobillo'}), seat({hip:[80,112], l1:[90,82], c:'Extiende sin bloquear y baja despacio'})]};
E['Abductores en máquina'] = {v:'front', tr:'kn', pr: J => [['rc', 78, 118, 44, 6], ['ci', add(J.kn, [-7,0]), 5], ['ci', add(J.kn2, [7,0]), 5]],
  f:[fst({hip:[100,112], l1:[-2,0], a1:[-20,-10], c:'Sentado, rodillas juntas'}), fst({hip:[100,112], l1:[-34,-4], a1:[-20,-10], c:'Abre las piernas contra las almohadillas'})]};
const thrust = (hy, c) => ({hip:[102,hy], sp:[60,112], n:30, a1:{to: J => add(J.hip, [-2,-2]), b:1}, l1:{to:[134,147], b:1}, c,
  pr: J => [['bb', add(J.hip, [0,-10]), 10]]});
E['Hip thrust en máquina / con barra'] = {tr:'hip', pr: () => bench(20, 62, 112),
  f:[thrust(140, 'Espalda alta en el banco, barbilla un poco abajo'), thrust(112, 'Empuja con talones, aprieta glúteos sin arquear')]};
E['Hiperextensión a 45° (banco romano)'] = {tr:'sh', pr: J => [['ln', [56,140], [110,86], 7], ['ci', add(J.hip, [5,6]), 6], ['ci', [58,142], 5]],
  f:[{hip:[100,84], t:155, a1:{to:'ch', b:-1}, l1:[-45,-45], c:'Cadera en la almohadilla: baja doblando por la cadera'},
     {hip:[100,84], t:45, a1:{to:'ch', b:-1}, l1:[-45,-45], c:'Sube hasta alinear el cuerpo, sin pasarte atrás'}]};
const stick = J => [['ln', add(add(J.hip, J.u, -4), J.f, -9), add(add(J.sh, J.u, 26), J.f, -9), 3]];
E['Bisagra de cadera con pica'] = {tr:'sh', pr: stick,
  f:[st({a1:{to: J => add(add(J.sh, J.u, 12), J.f, -9), b:-1}, a2:{to: J => add(J.lb, J.f, -3), b:1}, c:'Pica en cabeza, espalda alta y sacro'}),
     st({hip:[88,80], t:58, l1:{to:[100,148], b:1}, a1:{to: J => add(add(J.sh, J.u, 12), J.f, -9), b:-1}, a2:{to: J => add(J.lb, J.f, -3), b:1}, c:'Culo atrás sin que la pica deje de tocar'})]};
E['Peso muerto rumano con mancuernas (y a una pierna)'] = {tr:'hn', pr: both,
  f:[st({c:'Mancuernas delante de los muslos'}), st({hip:[86,80], t:62, n:8, l1:{to:[100,148], b:1}, a1:[2,2], c:'Cadera atrás, espalda neutra, hasta notar los isquios'})]};
E['Peso muerto con barra hexagonal (trap bar)'] = {tr:'hip', pr: J => [['bb', [J.hn[0], J.hn[1]+2], 13]],
  f:[{hip:[86,106], t:42, n:10, l1:{to:[104,148], b:1}, a1:{to:[104,124], b:1}, c:'Asas en la mano, pecho alto, espalda neutra'},
     st({hip:[100,76], a1:[0,0], c:'Empuja el suelo y termina de pie apretando glúteos'})]};
E['Goblet squat (a cajón, pesada, con pausa)'] = {tr:'hip', pr: J => [['rc', 58, 118, 30, 32], ['db', add(J.ch, [10,0])]],
  f:[st({a1:{to: J => add(J.ch, [8,2]), b:-1}, c:'Mancuerna pegada al pecho'}), {hip:[86,116], t:28, l1:{to:[110,148], b:1}, a1:{to: J => add(J.ch, [8,2]), b:-1}, c:'Baja hasta rozar el cajón con el pecho alto'}]};
E['Sentadilla en multipower'] = {tr:'hip', pr: J => [['ln', [J.sh[0]-6,-30], [J.sh[0]-6,G], 3], ['bb', add(J.sh, [-6,-2]), 11]],
  f:[st({hip:[96,76], a1:{to: J => add(J.sh, [-2,-6]), b:1}, c:'Barra sobre el trapecio, pies un poco delante'}),
     {hip:[80,114], t:30, l1:{to:[110,148], b:1}, a1:{to: J => add(J.sh, [-2,-6]), b:1}, c:'Baja con el pecho alto; seguros a tu altura mínima'}]};
E['Step-up a cajón (bajo / alto)'] = {tr:'hip', pr: () => [['rc', 108, 112, 48, 38]],
  f:[{hip:[100,82], t:6, l1:{to:[124,110], b:1}, l2:{to:[88,148], b:1}, c:'Pie entero sobre el cajón'}, {hip:[124,36], t:0, l1:[0,0], l2:[6,-20], c:'Sube empujando con la pierna de arriba'}]};
E['Zancada atrás (con apoyo, con mancuernas, en déficit)'] = {tr:'hip', pr: both,
  f:[st({c:'De pie, mancuernas a los lados'}), {hip:[94,104], t:4, l1:{to:[114,148], b:1}, l2:{to:[50,144], b:1}, ft2:150, c:'Paso largo atrás y baja hasta casi tocar con la rodilla'}]};
E['Zancada caminando con mancuernas'] = {tr:'hip', pr: both,
  f:[st({hip:[70,76], c:'De pie, tronco firme'}), {hip:[112,104], t:2, l1:{to:[134,148], b:1}, l2:{to:[72,144], b:1}, ft2:150, c:'Paso largo adelante y baja; sigue con la otra pierna'}]};
E['Sentadilla búlgara'] = {tr:'hip', pr: () => bench(14, 60, 108),
  f:[{hip:[100,80], t:4, l1:{to:[118,148], b:1}, l2:{to:[54,104], b:1}, ft2:160, c:'Empeine de atrás sobre el banco'}, {hip:[96,110], t:14, l1:{to:[118,148], b:1}, l2:{to:[54,104], b:1}, ft2:160, c:'Baja en vertical hasta que el muslo quede casi paralelo'}]};
E['Curl nórdico asistido'] = {tr:'sh', pr: J => [['ci', [42,140], 6], ['rc', 60, 146, 34, 4]],
  f:[{hip:[78,108], t:0, l1:[0,-90], a1:[10,10], c:'De rodillas con los tobillos sujetos'}, {hip:[104,118], t:48, l1:[-46,-90], a1:[40,40], c:'Déjate caer con el cuerpo recto tan lento como puedas'}]};
E['Copenhagen corto'] = {tr:'hip', pr: () => bench(8, 60, 112),
  f:[{hip:[94,138], sp:[136,104], a1:[0,90], l1:{to:[14,108]}, l2:[-78,-64], c:'Pierna de arriba en el banco, codo bajo el hombro'},
     {hip:[94,118], sp:[136,104], a1:[0,90], l1:{to:[14,108]}, l2:[-75,-80], c:'Sube la cadera hasta alinear el cuerpo'}]};
E['Remo con mancuerna a una mano en banco'] = {tr:'hn', pr: J => [...bench(48, 150, 108), ['db', J.hn]],
  f:[{hip:[70,74], t:84, n:20, l1:{to:[64,148], b:1}, l2:{to:[70,106], b:1}, a1:[2,2], a2:{to:[116,106], b:1}, c:'Rodilla y mano en el banco, espalda plana'},
     {hip:[70,74], t:84, n:20, l1:{to:[64,148], b:1}, l2:{to:[70,106], b:1}, a1:{to: J => add(J.sh, [-14,18]), b:-1}, a2:{to:[116,106], b:1}, c:'Lleva el codo hacia la cadera, sin girar'}]};
const inclRow = (pull, c, bar) => ({hip:[74,92], t:56, n:10, l1:{to:[40,148], b:-1}, a1: pull ? {to: J => add(J.sh, [-8,24]), b:-1} : [0,0], c,
  pr: J => [['ln', add(J.hip, J.f, 9), add(J.sh, J.f, 9), 6], ['ln', add(J.hip, [10,6]), [96,G], 3], bar ? ['bb', J.hn, 10] : ['db', J.hn]]});
E['Remo con mancuernas en banco inclinado (pecho apoyado)'] = {tr:'hn', f:[inclRow(0, 'Pecho en el banco a 30-45°'), inclRow(1, 'Tira con los dos brazos juntando omóplatos')]};
E['Remo en T con apoyo de pecho'] = {tr:'hn', f:[inclRow(0, 'Pecho pegado a la almohadilla', 1), inclRow(1, 'Tira con los codos sin despegar el pecho', 1)]};
E['Remo invertido en multipower (barra alta / pies elevados)'] = {tr:'sh', pr: () => [['ln', [126,-30], [126,G], 3], ['ci', [124,66], 4.5, 'var(--fig)']],
  f:[plank(34, 146, 22, {a1:{to:[124,66], b:1}, c:'Bajo la barra, cuerpo recto de talones a cabeza'}), plank(34, 146, 40, {a1:{to:[124,66], b:1}, c:'Lleva el pecho a la barra y baja controlado'})]};
E['Remo en plancha (renegade row)'] = {tr:'hn', pr: both,
  f:[plank(30, 146, 26, {a1:[0,0], c:'Plancha con las manos sobre las mancuernas, pies separados'}), plank(30, 146, 26, {a1:{to: J => add(J.sh, [-12,18]), b:-1}, a2:[0,0], c:'Rema una sin que la cadera gire; alterna'})]};
E['Y, Y-T e Y-T-W en banco inclinado'] = {v:'front', tr:'hn',
  f:[fst({a1:[-150,-150], c:'Y: brazos en diagonal, pulgares arriba'}), fst({a1:[-92,-92], c:'T: brazos en cruz'}), fst({a1:[-50,-150], c:'W: codos atrás junto al cuerpo'})]};
const benchPress = (up, c, bar) => sup({hip:[100,110], l1:{to:[138,148], b:1}, a1: up ? [178,180] : {to: J => add(J.sh, [4,-8]), b:-1}, c,
  pr: J => [bar ? ['bb', J.hn, 11] : ['db', J.hn]]});
E['Press con mancuernas en banco plano / inclinado'] = {tr:'hn', pr: () => bench(30, 110, 116),
  f:[benchPress(0, 'Mancuernas a la altura del pecho, omóplatos atrás'), benchPress(1, 'Empuja hacia arriba y baja controlado')]};
E['Press de banca con barra (opcional)'] = {tr:'hn', pr: () => [...bench(30, 110, 116), ['ln', [62,40], [62,G], 3]],
  f:[benchPress(0, 'Barra a la parte baja del pecho, codos a 45°', 1), benchPress(1, 'Empuja; siempre con seguros', 1)]};
E['Landmine press (de rodillas / de pie)'] = {tr:'hn', pr: J => [['ln', [10,147], add(J.hn, sub(J.hn, [10,147]), .14), 5]],
  f:[st({l1:[-10,0], l2:[12,0], a1:{to: J => add(J.sh, [8,4]), b:-1}, c:'Extremo de la barra a la altura del hombro'}), st({l1:[-10,0], l2:[12,0], t:4, a1:[148,150], c:'Empuja arriba y adelante sin arquear la lumbar'})]};
E['Press militar sentado con mancuernas y respaldo'] = {tr:'hn', pr: J => [...seatPad(80,112), ['rc', J.sh[0]-14, 20, 7, 92], ['db', J.hn]],
  f:[seat({hip:[80,112], l1:{to:[120,148], b:1}, a1:{to: J => add(J.sh, [4,-10]), b:-1}, c:'Espalda apoyada, mancuernas junto a las orejas'}), seat({hip:[80,112], l1:{to:[120,148], b:1}, a1:[178,180], c:'Empuja arriba sin encoger'})]};
E['Paseo de granjero'] = {pr: J => [...both(J), ['ar', [140,60], [176,60]]],
  f:[st({l1:[-14,0], l2:[16,0], c:'Erguido, hombros abajo, pasos cortos'})]};
E['Suitcase carry'] = {v:'front', pr: J => [['db', J.hn2], ['ar', [140,10], [140,30]], ['tx', 158, 46, 'sin inclinarte', 'middle']],
  f:[fst({c:'Peso en una mano, tronco totalmente vertical'})]};
E['Paseo overhead unilateral'] = {pr: J => [['db', J.hn], ['ar', [140,90], [176,90]]],
  f:[st({l1:[-14,0], l2:[16,0], a1:[180,180], c:'Brazo arriba, costillas cerradas, camina despacio'})]};
E['Turkish get-up (hasta media altura / completo)'] = {pr: J => [['db', J.hn]],
  f:[sup({hip:[104,144], a1:[180,180], a2:[60,80], l2:[100,92], c:'Tumbado, peso arriba, rodilla del mismo lado doblada'}),
     {hip:[100,138], t:-42, a1:[176,178], a2:{to:[62,148], b:1}, l1:[150,25], l2:[96,92], c:'Sube al codo y luego a la mano'},
     {hip:[96,108], t:-6, a1:[180,180], l1:{to:[124,148], b:1}, l2:[-10,-90], c:'Rodilla al suelo, endereza el tronco y ponte de pie'}]};
E['Plancha frontal'] = {
  f:[plank(36, 146, 12, {a1:[0,90], c:'Bien: cuerpo recto, glúteos apretados'}), plank(36, 146, 12, {bk:-14, hip:[92,140], a1:[0,90], bad:true, noar:1, c:'Mal: lumbar hundida (apoya rodillas si pasa)'})]};
E['Plancha con toque de hombro'] = {tr:'hn',
  f:[plank(30, 146, 24, {a1:[0,0], c:'Plancha con brazos rectos, pies separados'}), plank(30, 146, 24, {a1:{to: J => add(J.sh, [-2,-2]), b:-1}, a2:[0,0], c:'Toca el hombro contrario sin balancear la cadera'})]};
E['Bird dog'] = {tr:['hn','an2'],
  f:[quad({c:'Cuadrupedia, espalda neutra'}), quad({a1:[90,90], l2:[-90,-90], c:'Brazo y pierna contrarios a la horizontal, sin girar'})]};
E['Rueda abdominal de rodillas'] = {tr:'hn', pr: J => [['ci', [J.hn[0], 142], 8, 'var(--fig2)']],
  f:[{hip:[72,108], t:72, n:10, l1:{to:[68,146], b:1}, ft1:-90, a1:{to:[118,140], b:1}, c:'De rodillas, glúteos apretados, coxis metido'},
     {hip:[92,126], t:98, n:10, l1:{to:[68,146], b:1}, ft1:-90, a1:{to:[184,140], b:1}, c:'Rueda solo hasta donde la lumbar no se hunda'}]};
E['Negativas de dominada'] = {tr:'sh', pr: () => [['ln', [60,-14], [140,-14], 4], ['rc', 74, 120, 40, 30]],
  f:[hang(-4, 'Arriba (barbilla sobre la barra) con ayuda del cajón', {l1:[6,6]}), hang(36, 'Baja en 4 s hasta colgar con los brazos estirados', {l1:[6,6]})]};
E['Dominadas (con banda / sin ayuda / con lastre)'] = {tr:'sh', pr: () => [['ln', [60,-14], [140,-14], 4]],
  f:[hang(36, 'Colgado, hombros activos', {l1:[10,-20]}), hang(-4, 'Pecho hacia la barra; baja hasta casi estirar', {l1:[10,-20]})]};

// --- versión 2: hábito del fisio, mandíbula y ECM, hombro lateral y brazos
const sitS = o => seat({hip:[86,112], l1:{to:[124,148], b:1}, ...o});
E['Coherencia cardíaca + convergencia ocular'] = {tr:'hn', pr: () => seatPad(86,112),
  f:[sitS({a1:{to: J => add(J.hd, [50,2]), b:1}, pr: J => [['tx', 160, 20, 'inhala 5 s']], c:'Dedo a la altura de los ojos, brazo estirado, cabeza quieta'}),
     sitS({a1:{to: J => add(J.hd, [16,2]), b:-1}, pr: J => [['tx', 160, 20, 'exhala 5 s']], c:'Acércalo al entrecejo siguiéndolo con los ojos y vuelve a alejarlo'})]};
const jaw = (dy, c, extra) => sitS({a1:{to: J => add(J.hd, [5, dy]), b:-1}, pr: () => seatPad(86,112), c, ...extra});
E['Descarga de masetero y apertura mandibular'] = {tr:'hn',
  f:[jaw(-2, 'Dedos sobre la mejilla, encima del masetero'), jaw(9, 'Desliza hacia abajo con presión suave', {noar:1}),
     sitS({pr: J => [...seatPad(86,112), ['ar', add(J.hd, [11,4]), add(J.hd, [11,16])], ['tx', 160, 20, 'lengua en el paladar']], c:'Abre la boca despacio y en línea recta; cierra sin apretar'})]};
E['Tracción suave del ECM'] = {
  f:[sitS({n:-8, a1:{to: J => add(J.sh, [3,-6]), b:-1}, a2:{to: J => add(J.hd, [-3,-9]), b:-1},
     pr: J => [...seatPad(86,112), ['ar', add(J.hd, [-16,6]), add(J.hd, [-16,-10])]], c:'Pinza suave en el lateral del cuello y lleva la oreja hacia arriba'})]};
E['Deslizamiento de masetero y descarga suboccipital'] = {
  f:[jaw(9, 'Primero 20-30 s de deslizamiento del masetero'),
     sup({hip:[100,144], l1:[150,25], n:-6, a1:{to: J => add(J.hd, [-4,8]), b:-1}, pr: () => [['tx', 90, 100, 'suelta el peso de la cabeza']], c:'Boca arriba, base del cráneo sobre las yemas de los dedos'})]};
E['Elevaciones laterales en máquina o polea'] = {v:'front', tr:['hn','hn2'],
  f:[fst({a1:[-14,-8], c:'Brazos a los lados, escápulas un poco abajo'}), fst({a1:[-86,-80], c:'Sube hasta la altura del hombro sin encoger el trapecio'})]};
const curl = (fa, c) => sitS({hip:[70,112], t:6, a1:[52, fa], pr: J => [['ln', add(J.sh, [2,12]), add(J.el, [-2,9]), 7], ['ln', add(J.el, [-4,12]), [J.el[0]-4, 112], 3], ['db', J.hn]], c});
E['Curl de bíceps (máquina, predicador, banco inclinado o martillo)'] = {tr:'hn', pr: () => seatPad(70,112),
  f:[curl(62, 'Brazo apoyado en la almohadilla, codo casi estirado'), curl(168, 'Sube sin mover el codo ni adelantar el hombro; baja en 2-3 s')]};
const tri = (fa, c) => st({hip:[92,76], t:10, l1:[-6,0], l2:[8,0], a1:[-4, fa], pr: J => [['rc', 150, 4, 10, 146], ['cb', [150,12], J.hn]], c});
E['Extensión de tríceps en polea'] = {tr:'hn',
  f:[tri(150, 'Codos pegados, antebrazos algo por encima de la horizontal'), tri(6, 'Estira los codos hacia los muslos sin moverlos')]};

function html(key){
  const ex = E[key]; if (!ex) return '';
  return '<div class="figs">'+ex.f.map((fr, i) => '<figure>'+frame(ex, i)+'<figcaption><b>'+(ex.f.length > 1 ? (i+1)+'. ' : '')+'</b>'+fr.c+'</figcaption></figure>').join('')+'</div>';
}
return {html, keys: Object.keys(E)};
})();
