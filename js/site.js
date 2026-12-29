/* L'arbre de l'app, à n'importe quelle vie, puis ce qui bouge dans la page. */
const LABELS = ['En dormance', 'Assoiffé', 'Petites feuilles', 'En feuilles', 'En pleine forme', 'Florissant'];
const SKY = ['#D6D9E8', '#F4DFB9', '#F4EDC2', '#D8EFD6', '#BDE8E6', '#A5DFF3'];
const CLOUD = ['#EBEDF5', '#FBF0D9', '#FBF8E0', '#EDF8EB', '#E0F5F2', '#D9F2FB'];
const GROUND = ['#F8F9FE', '#E2BC7A', '#CBD27F', '#9FD489', '#6DC26C', '#57B257'];
const SUN = ['#FFE7A2', '#FFC933', '#FFC933', '#FFC933', '#FFC933', '#FFC933'];
const ACCENT = ['#5B5772', '#8A4F10', '#5F6A0E', '#24693A', '#14693F', '#B01E50'];
const BIRDS_BY_STAGE = ['dormant', 'thirsty', 'recovering', 'steady', 'healthy', 'blooming'];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const stageOf = (life) => (life < 10 ? 0 : life < 30 ? 1 : life < 50 ? 2 : life < 70 ? 3 : life < 90 ? 4 : 5);
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const blend = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');

/** Les couleurs du paysage. Avec `smooth`, elles glissent d'un état à l'autre. */
function palette(life, smooth) {
  const at = smooth ? clamp(life / 20, 0, 5) : stageOf(life), i = Math.min(4, Math.floor(at)), t = at - i;
  const pick = (list) => blend(list[i], list[i + 1], t);
  const ground = pick(GROUND), cloud = pick(CLOUD);
  return { sky: pick(SKY), cloud, ground, hill: blend(ground, cloud, 0.52), sun: pick(SUN), accent: ACCENT[stageOf(life)] };
}

/** La forme et la couleur d'une couche, entre ses deux dessins les plus proches. */
function layerAt(layer, life, ground) {
  if (layer.hidden && life >= layer.hidden[0] && life < layer.hidden[1]) return { d: '', fill: '#000000', o: 0 };
  const i = Math.min(4, Math.floor(life / 20)), t = (life - i * 20) / 20;
  const from = layer.n[i], to = layer.n[i + 1];
  let d = '', p = 0;
  for (const c of layer.cmd) {
    d += c;
    for (const end = p + (c === 'C' ? 6 : c === 'M' ? 2 : 0); p < end; p += 1) d += Math.round((from[p] + (to[p] - from[p]) * t) * 10) / 10 + ' ';
  }
  const earth = layer.id === 'ground';
  return { d, fill: earth && ground ? ground : blend(layer.fill[i], layer.fill[i + 1], t), o: +(layer.opacity[i] + (layer.opacity[i + 1] - layer.opacity[i]) * t).toFixed(2) };
}

const birdsSvg = (stage) => STILL_BIRDS[BIRDS_BY_STAGE[stage]].map(({ d, fill }) => `<path d="${d}" fill="${fill}"/>`).join('');

function treeSvg(life, { ground = true, live = false, birds = false } = {}) {
  const earth = palette(life).ground;
  const layers = TREE_LAYERS.filter(({ id }) => live || (id !== 'ground' && (ground || id !== 'shade'))).map((layer) => {
    const { d, fill, o } = layerAt(layer, life, earth);
    return `<path d="${d}" fill="${fill}"${o < 1 ? ` fill-opacity="${o}"` : ''}/>`;
  });
  return `<svg class="tree${live ? ' live' : ''}" viewBox="0 0 400 400" aria-hidden="true"><g>${layers.join('')}</g>${birds ? `<g>${birdsSvg(stageOf(life))}</g>` : ''}</svg>`;
}

/* La pente de l'année : une personne inventée, proche de celle des écrans. Jour, kilos, nom, nom court, icône. */
const HABITS = 3075, SHARE = 4464, DAYS = 365;
const EVENTS = [[44, 56, 'Une semaine au ski', 'Le ski', 'ski'], [98, 55, 'Un téléphone neuf', 'Un téléphone', 'mobile'], [189, 136, 'Vacances en voiture', 'En voiture', 'car'], [227, 840, 'Vol pour Athènes, le 15 août', 'Athènes, le 15 août', 'plane']];
/* Les icônes de l'app (src/components/iconShapes.ts) : montagne, téléphone, voiture, avion, retour. */
const ICONS = {
  ski: '<path d="m4.557 12.585 3.161 3.1a1 1 0 0 0 1.475-.082l1.835-2.248a1 1 0 0 1 1.49-.068l1.407 1.438a1 1 0 0 0 1.347.076l3.821-3.114"/><path d="M9.895 2.553a1 1 0 0 0-1.777-.021l-.06.135-6 17A1 1 0 0 0 3.001 21h18a1 1 0 0 0 .941-1.336l-5-14a1 1 0 0 0-1.717-.296l-1.208 1.993a1 1 0 0 1-1.752-.067z"/>',
  mobile: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 18h.01"/>',
  car: '<path d="m21 8-2 2-1.5-3.7A2 2 0 0 0 15.646 5H8.4a2 2 0 0 0-1.903 1.257L5 10 3 8"/><path d="M7 14h.01M17 14h.01"/><rect width="18" height="8" x="3" y="10" rx="2"/><path d="M5 18v2M19 18v2"/>',
  plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2"/>',
  back: '<path d="M20 6 9 17l-5-5"/>',
};
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

/** Une icône sur son galet de papier, comme dans l'app. */
const pebble = (icon, size, cx, cy) => `<svg class="peb ${icon}" ${cx === undefined ? '' : `x="${cx - size / 2}" y="${(cy - size / 2).toFixed(1)}" `}width="${size}" height="${size}" viewBox="0 0 48 48"><path class="stone" d="M24.6.8C37.5.4 47.3 10.9 47.3 23.6C47.4 36.7 37.3 47.3 24.3 47.2C11.2 47.2.7 37.4.7 24.2C.6 11.3 11.6 1.1 24.6.8Z"/><g transform="translate(10.8 10.8) scale(1.1)">${ICONS[icon]}</g></svg>`;

/**
 * Trois couches : le budget, l'année par-dessus, puis les mots.
 * Les galets se posent dans le vert, juste sous leur marche : ni la courbe ni le budget ne sont cachés.
 * Sur un écran étroit, les noms passent dans une liste sous la courbe.
 */
function yearChart(w, h) {
  const phone = w < 700, wide = w >= 1280, top = 64, edge = phone ? 20 : Math.max(clamp(w * 0.05, 20, 80), (w - 1440) / 2);
  const size = phone ? 34 : wide ? 46 : 42, gap = phone ? 8 : 12, foot = phone ? 76 : 92;
  const x = (day) => +((day / DAYS) * w).toFixed(1), y = (kg) => +(h - foot - (kg / SHARE) * (h - foot - top)).toFixed(1);
  const kilos = (kg) => kg.toLocaleString('fr-FR').replace(/\s/g, '\u00A0') + '\u00A0kg';
  // Le moment où la courbe, qui avance à vitesse égale au milieu et doucement aux bouts, passe par un jour.
  const when = (day) => { const p = day / DAYS; return (p < 0.5 ? Math.sqrt(p / 2) : 1 - Math.sqrt((1 - p) / 2)).toFixed(2); };
  const pin = (day, kg, icon, name, note) => {
    const cy = y(kg) + gap + size / 2, tx = x(day) + size / 2 + 12;
    return `<g class="pin" style="--at:${when(day)}">${pebble(icon, size, x(day), cy)}${wide ? `<text x="${tx}" y="${(cy - 4).toFixed(1)}" class="t">${name}</text><text x="${tx}" y="${(cy + 17).toFixed(1)}">${note}</text>` : ''}</g>`;
  };
  let sum = 0, line = `M0 ${y(0)}`;
  const pins = EVENTS.map(([day, kg, , short, icon]) => {
    const before = (HABITS * day) / DAYS + sum;
    sum += kg;
    line += `L${x(day)} ${y(before)}V${y(before + kg)}`;
    return pin(day, before, icon, short, kilos(kg));
  }).join('');
  line += `L${w} ${y(HABITS + sum)}`;
  const day = EVENTS[EVENTS.length - 1][0], back = (sum * DAYS) / (SHARE - HABITS), level = (d) => y((SHARE * d) / DAYS);
  const over = `M${x(day)} ${level(day)}V${y((HABITS * day) / DAYS + sum)}L${x(back)} ${level(back)}Z`;
  const budget = `M0 ${y(0)}L${w} ${y(SHARE)}`, area = `${line}V${h}H0Z`;
  const svg = (name, inside) => `<svg class="${name}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${inside}</svg>`;
  const row = (icon, name, note) => `<li>${pebble(icon, 34)}<b>${name}</b> <span>${note}</span></li>`;
  return svg('plan', `<path class="dots" d="${budget}"/><path class="mass" d="M0 ${y(0)}H${w}V${h}H0Z"/><text x="${w - edge}" y="${level(DAYS * (1 - edge / w)) - (phone ? 26 : 34)}" text-anchor="end" class="t">Budget, ${kilos(SHARE)}</text>`) +
    svg('year', `<clipPath id="under"><path d="${area}"/></clipPath><path class="mass" d="${area}"/><path class="over" d="${over}"/><path class="dots" d="${budget}" clip-path="url(#under)"/>`) +
    svg('words', `${pins}${pin(back, (SHARE * back) / DAYS, 'back', '12 octobre', 'De retour sous le budget')}` +
      `<g class="pin" style="--at:1"><text x="${w - edge}" y="${h - foot - (phone ? 20 : 26)}" text-anchor="end" class="total">${kilos(HABITS + sum)}</text><text x="${w - edge}" y="${h - foot + (phone ? 6 : 2)}" text-anchor="end">Une année d’exemple</text></g>` +
      `<g class="m">${MONTHS.map((m, i) => `<text x="${(((i + 0.5) / 12) * w).toFixed(1)}" y="${h - 18}" text-anchor="middle">${phone ? m[0].toUpperCase() : w < 1100 ? SHORT[i] : m}</text>`).join('')}</g>`) +
    (wide ? '' : `<ul class="steps" aria-hidden="true">${EVENTS.map(([, kg, name, , icon]) => row(icon, name, kilos(kg))).join('')}${row('back', 'De retour sous le budget', '12\u00A0octobre')}</ul>`);
}

/* ---- page ---- */
{
  const $ = (id) => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /** Un arbre qui suit un nombre. */
  function drawing(svg) {
    const own = svg.classList.contains('live') ? TREE_LAYERS : TREE_LAYERS.filter(({ id }) => id !== 'ground' && id !== 'shade');
    const paths = [...svg.children[0].children];
    return (life, ground, layers = own) => layers.forEach((layer, i) => {
      const { d, fill, o } = layerAt(layer, life, ground);
      paths[i].setAttribute('d', d);
      paths[i].setAttribute('fill', fill);
      paths[i].setAttribute('fill-opacity', o);
    });
  }

  /** Un arbre et son paysage, qui suivent un nombre. `layers` et `colors` : ceux du printemps, plus bas. */
  function living(scene) {
    const drawTree = drawing(scene.querySelector('.tree.live'));
    // Posées sur les quatre formes et non en variables : le navigateur n'a pas à revoir toute la scène à chaque image.
    const paint = { sky: [scene, 'backgroundColor'], hill: [scene.querySelector('.c-hill'), 'fill'], ground: [scene.querySelector('.c-ground'), 'fill'], sun: [scene.querySelector('.sun'), 'backgroundColor'] };
    return (life, layers, colors = palette(life, true)) => {
      drawTree(life, colors.ground, layers);
      for (const key in paint) paint[key][0].style[paint[key][1]] = colors[key];
    };
  }

  /* L'accueil : l'arbre nu, son bourgeon, puis tout s'ouvre. Une seule fois, si on est en haut de la page. */
  const page = document.documentElement;
  if (page.classList.contains('asleep')) {
    const hero = $('hero'), drawTree = drawing(hero.querySelector('.full .tree'));
    const WINTER = { sky: '#D6D9E8', hill: '#EBEDF5', ground: '#F8F9FE', sun: '#FFE7A2' };
    const THAW = { sky: '#C4E3F0', hill: '#A6D6A4', ground: '#7CC27A', sun: '#FFD964' };
    const SUMMER = { sky: '#A5DFF3', hill: '#2C7A4B', ground: '#14543A', sun: '#FFC933' };
    const HOLD = 450, OPEN = 2100;
    let start = null;
    const wake = (now) => {
      start ??= now;
      const t = scrollY > innerHeight / 2 ? 1 : clamp((now - start - HOLD) / OPEN), e = 1 - (1 - t) ** 3, thaw = clamp(t * 1.7) * 2;
      drawTree(96 * (t < 1 ? t * t * (3 - 2 * t) * 0.35 + e * 0.65 : 1), null, springLayers.filter(({ id }) => id !== 'ground' && id !== 'shade'));
      for (const key in WINTER) hero.style.setProperty('--' + key, thaw < 1 ? blend(WINTER[key], THAW[key], thaw) : blend(THAW[key], SUMMER[key], thaw - 1));
      page.classList.remove('asleep');
      page.classList.toggle('waking', t < 1);
      if (t < 1) return requestAnimationFrame(wake);
      hero.removeAttribute('style');
    };
    requestAnimationFrame(wake);
  }

  /* L'essai : les valeurs de factors.json et le calcul de src/lib/life.ts, au 31 décembre. */
  const REST = 1055;
  const OPTIONS = {
    car: [['0 km', 0], ['30 km', 30 * 52 * 0.272], ['100 km', 100 * 52 * 0.272, 1], ['200 km', 200 * 52 * 0.272], ['400 km', 400 * 52 * 0.272]],
    // Quatorze repas par semaine. Les autres : moitié volaille ou poisson, moitié végétariens.
    beef: [0, 1, 2, 3, 5, 7].map((n) => [`${n || 'zéro'} fois par semaine`, (n * 5.23 + (14 - n) * 1.45) * 52, n === 2]),
    heat: [['au gaz', 40 * 12 * 2.14, 1], ['à l’électricité ou au bois', 40 * 12 * 0.3], ['au fioul', 40 * 12 * 3.32]],
    trip: [['reste chez moi', 0], ['pars en train à Marseille', 1500 * 0.0092, 1], ['pars en voiture, en famille', 136], ['pars en avion à Barcelone', 515], ['pars en avion à Athènes', 840], ['pars en avion à New York', 1870], ['pars en avion à Tokyo', 3110]],
    goal: [['8,3\u00A0t, la moyenne française', 8300, 1], ['6,2\u00A0t, un cap pour 2030', 6200], ['2\u00A0t, le repère de 2050', 2000]],
  };
  const lifeFromPace = (pace) => (pace <= 0.5 ? 100 : pace <= 1 ? 100 - ((pace - 0.5) / 0.5) * 40 : Math.max(0, 60 - ((pace - 1) / 1.5) * 60));
  const kilos = (n) => (Math.round(n / 10) * 10).toLocaleString('fr-FR').replace(/\s/g, '\u00A0') + '\u00A0kg';

  for (const [id, list] of Object.entries(OPTIONS)) $(id).append(...list.map(([label, value, chosen]) => new Option(label, value, !!chosen, !!chosen)));
  const draw = living($('try-scene'));
  let shown = null, frame = 0;

  /** Quand l'année s'alourdit, des feuilles tombent de l'arbre et se posent au sol. */
  const crown = $('try-scene').querySelector('.try-tree'), leaves = [...crown.querySelectorAll('path')].slice(5, 11);
  function shed(lost) {
    const size = crown.clientWidth;
    for (let i = Math.min(26, Math.round(lost / 1.4), 44 - crown.querySelectorAll('.leaf').length); i > 0; i -= 1) {
      const leaf = document.createElement('i'), w = size * (0.034 + Math.random() * 0.022);
      const x = 0.14 + Math.random() * 0.72, y = 0.2 + Math.random() * 0.4, land = 0.86 + Math.random() * 0.07 - y;
      const drift = (Math.random() - 0.5) * 0.16, turn = Math.random() * 360, at = (dx, dy, r, s = 1) => `translate(${dx * size}px, ${dy * size}px) rotate(${turn + r}deg) scale(${s})`;
      leaf.className = 'leaf';
      leaf.style.cssText = `left:${x * 100}%;top:${y * 100}%;width:${w}px;background:${leaves[i % 6].getAttribute('fill')}`;
      crown.append(leaf);
      leaf.animate([
        { transform: at(0, 0, 0), easing: 'ease-in' },
        { transform: at(drift, land * 0.35, 110), offset: 0.3 },
        { transform: at(-drift * 0.6, land * 0.7, 220), offset: 0.55 },
        { transform: at(drift * 0.5, land, 330), offset: 0.75 },
        { transform: at(drift * 0.5, land, 330), offset: 0.92 },
        { transform: at(drift * 0.5, land, 330, 0) },
      ], { duration: 1900 + Math.random() * 900, delay: Math.random() * 450, fill: 'both' }).onfinish = () => leaf.remove();
    }
  }
  const fit = document.createElement('span');
  fit.className = 'fit';
  function answer() {
    const [car, beef, heat, trip, goal] = ['car', 'beef', 'heat', 'trip', 'goal'].map((id) => +$(id).value);
    const total = car + beef + heat + trip + REST, budget = goal * 0.72;
    const life = Math.round(lifeFromPace(total / budget)), stage = stageOf(life);
    const say = (value) => {
      $('life').textContent = `${Math.round(value)}\u00A0%`;
      $('stage').textContent = LABELS[stageOf(Math.round(value))];
      $('stage').style.color = ACCENT[stageOf(Math.round(value))];
      draw(value);
    };
    $('kilos').innerHTML = `Ton année\u00A0: <b>${kilos(total)}</b>\nTa part<i> du budget</i>\u00A0: <b>${kilos(budget)}</b>`;
    $('mine').textContent = kilos(budget);
    $('common').textContent = kilos(goal - budget);
    // Chaque choix prend la largeur de ses mots, pour que la phrase se lise comme une phrase.
    for (const id in OPTIONS) {
      const box = $(id), look = getComputedStyle(box);
      fit.style.font = look.font; fit.style.letterSpacing = look.letterSpacing;
      fit.textContent = box.selectedOptions[0].label;
      document.body.append(fit);
      box.style.width = Math.ceil(fit.getBoundingClientRect().width + parseFloat(look.paddingLeft) + parseFloat(look.paddingRight) + 3) + 'px';
      fit.remove();
    }
    cancelAnimationFrame(frame);
    if (shown !== null && life !== Math.round(shown)) $('said').textContent = `${life}\u00A0%, ${LABELS[stage]}. ${kilos(total)} dans l’année, pour ${kilos(budget)} de budget.`;
    if (shown === null || calm.matches) return say((shown = life));
    const from = shown, start = performance.now();
    if (from - life >= 3) shed(from - life);
    (function step(now) {
      const t = clamp((now - start) / 1200), e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      say((shown = from + (life - from) * e));
      if (t < 1) frame = requestAnimationFrame(step);
    })(start);
  }
  for (const id in OPTIONS) $(id).addEventListener('change', answer);
  answer();
  document.fonts?.ready.then(answer);

  /* Un lien vers une question l'ouvre. */
  const openTarget = () => {
    const asked = location.hash.length > 1 && $(location.hash.slice(1));
    if (asked?.tagName === 'DETAILS') asked.open = true;
  };
  addEventListener('hashchange', openTarget);
  openTarget();

  /* La courbe se dessine une fois, quand on y arrive. Sans mouvement, elle est là d'emblée. */
  const chart = $('chart');
  let drawn = 0;
  new ResizeObserver(() => requestAnimationFrame(() => {
    const w = chart.clientWidth;
    if (w === drawn) return;
    drawn = w;
    chart.innerHTML = yearChart(w, w < 700 ? 430 : clamp(Math.min(w * 0.37, innerHeight * 0.64), 420, 720));
  })).observe(chart);
  if (!calm.matches && window.IntersectionObserver && chart.getBoundingClientRect().top > innerHeight) {
    chart.classList.add('wait');
    new IntersectionObserver(([seen], watch) => {
      if (!seen.isIntersecting) return;
      chart.classList.remove('wait');
      watch.disconnect();
    }, { threshold: 0.25 }).observe(chart);
  }

  /* L'année qui tourne mal, puis qui repart : la page fait défiler l'arbre. */
  const fall = $('fall'), scene = $('fall-scene'), words = [...scene.querySelectorAll('.fall-text p')], trunk = scene.querySelector('.fall-tree'), drawFall = living(scene);
  // Moment de la course (de 0 à 1) et vie de l'arbre. Les paliers laissent le temps de lire et de regarder.
  const KEYS = [[0, 96], [0.1, 96], [0.36, 24], [0.43, 20], [0.53, 0], [0.7, 0], [0.92, 84], [1, 84]];
  const TURNS = [0.17, 0.47, 0.72], SPRING = 0.7;
  const slide = (a, b, t) => a + (b - a) * t;
  function lifeAt(t) {
    const k = Math.max(0, KEYS.findIndex(([at]) => at >= t) - 1), [a, from] = KEYS[k], [b, to] = KEYS[k + 1];
    return Math.round(slide(from, to, clamp((t - a) / (b - a))) * 4) / 4;
  }

  // Au printemps, les feuilles repoussent vertes : on va de l'hiver aux petites feuilles sans repasser par l'automne.
  const skip = (list, mix) => list.map((value, i) => (i === 1 ? mix(list[0], list[2]) : value));
  const halfway = (a, b) => blend(a, b, 0.5);
  const springLayers = TREE_LAYERS.map((layer) => {
    const leaf = layer.hidden?.[1] === 8, fill = leaf ? [layer.fill[2], ...layer.fill.slice(1)] : layer.fill;
    return { ...layer, hidden: leaf ? null : layer.hidden, fill: skip(fill, halfway), n: skip(layer.n, (a, b) => a.map((v, i) => (v + b[i]) / 2)) };
  });
  function springPalette(life) {
    if (life >= 40) return palette(life, true);
    const from = palette(0), to = palette(40, true), t = life / 40;
    return Object.fromEntries(['sky', 'hill', 'ground', 'sun'].map((key) => [key, blend(from[key], to[key], t)]));
  }

  // De vraies feuilles de l'arbre, qui se détachent l'une après l'autre : couche, numéro, départ dans la course, sol, dérive.
  const LEAVES = [
    ['mid', 19, 0.105, 356, 42], ['front', 11, 0.115, 368, -59], ['acc', 0, 0.124, 374, 55], ['mid', 24, 0.134, 362, -41], ['front', 1, 0.143, 380, 36], ['mid', 3, 0.153, 358, -49],
    ['acc', 7, 0.163, 371, 41], ['front', 12, 0.172, 365, -60], ['mid', 18, 0.182, 356, 41], ['front', 0, 0.191, 368, -39], ['acc', 6, 0.201, 374, 43], ['mid', 5, 0.211, 362, -50],
    ['front', 5, 0.22, 380, 30], ['mid', 4, 0.23, 358, -54], ['acc', 2, 0.239, 371, 34], ['front', 6, 0.249, 365, -39], ['mid', 9, 0.259, 356, 46], ['front', 9, 0.268, 368, -27],
    ['acc', 5, 0.278, 374, 52], ['mid', 8, 0.287, 362, -30], ['front', 10, 0.297, 380, 45], ['mid', 0, 0.307, 358, -47], ['acc', 1, 0.316, 371, 45], ['front', 15, 0.326, 365, -46],
    ['mid', 15, 0.335, 356, 56], ['front', 8, 0.345, 368, -27],
  ].map(([kind, index, start, floor, drift], i) => {
    const [dark, light] = ['A', 'B'].map((side) => TREE_LAYERS.find(({ id }) => id === kind + side));
    const born = clamp(lifeAt(start), 36, 76), b = Math.floor(born / 20), mix = born / 20 - b;
    const shape = (layer) => layer.n[b].map((v, j) => v + (layer.n[b + 1][j] - v) * mix);
    const at = (index * 14) % dark.n[3].length, [x, y] = shape(dark).slice(at, at + 2);
    const life = lifeAt(start + 0.05), k = Math.min(4, Math.floor(life / 20));
    const half = (layer) => {
      const p = shape(layer).slice(at, at + 14).map((v, j) => (v - (j % 2 ? y : x)).toFixed(1));
      return `<path d="M${p.slice(0, 2)}C${p.slice(2, 8)}C${p.slice(8)}Z" fill="${blend(layer.fill[k], layer.fill[k + 1], life / 20 - k)}"/>`;
    };
    const leaf = document.createElement('i');
    leaf.style.cssText = `left:${x / 4}%;top:${y / 4}%`;
    leaf.innerHTML = `<svg viewBox="0 0 400 400" aria-hidden="true" style="animation-delay:-${i * 0.7}s">${half(dark)}${half(light)}</svg>`;
    $('fall-leaves').append(leaf);
    return { leaf, y, start, floor, drift, side: i % 2 ? 1 : -1, stage: -1 };
  });
  const FLIGHT = 0.15;
  function dropLeaves(t, unit) {
    // La neige recouvre celles qui sont au sol.
    const cover = 1 - clamp((t - 0.475) / 0.05);
    for (const one of LEAVES) {
      const u = clamp((t - one.start) / FLIGHT), stage = u === 0 || cover === 0 ? 0 : u < 1 ? 1 : 2;
      if (stage !== one.stage) one.leaf.className = ['', 'air', 'down'][(one.stage = stage)];
      if (!stage) continue;
      const swing = Math.sin(u * Math.PI * 3) * one.side * Math.sin(u * Math.PI);
      const x = (one.drift * u + swing * 17) * unit, y = (one.floor - one.y) * u ** 1.25 * unit;
      const turn = one.side * 150 * u + swing * 34, land = clamp((u - 0.86) / 0.14);
      one.leaf.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${cover.toFixed(2)},${(cover * (1 - land * 0.45)).toFixed(2)}) rotate(${turn.toFixed(1)}deg)`;
    }
  }

  let last = null, at = null, waiting = false;
  function turn() {
    waiting = false;
    const box = fall.getBoundingClientRect();
    if (box.top > innerHeight || box.bottom < 0 || !scene.offsetHeight) return void (at = null);
    const unit = trunk.offsetWidth / 400, aim = clamp(-box.top / (box.height - scene.offsetHeight));
    // La scène rattrape le défilement en douceur : les crans d'une molette ne se voient pas.
    at = at === null || Math.abs(aim - at) < 0.0006 ? aim : slide(at, aim, 0.2);
    const life = lifeAt(at), spring = at >= SPRING, state = life + (spring ? 's' : '');
    if (state !== last) spring ? drawFall(life, springLayers, springPalette(life)) : drawFall(life);
    last = state;
    dropLeaves(at, unit);
    const now = TURNS.filter((limit) => at >= limit).length;
    words.forEach((word, i) => word.classList.toggle('on', i === now));
    scene.classList.toggle('winter', at > 0.485 && at < 0.725);
    if (at !== aim) ask();
  }
  const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(turn); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  drawFall(96);
  turn();

  /* Arroser un arbre de la forêt. Comme dans l'app : un signe, sans effet sur la vie de l'arbre. */
  const DROPS = [[24, 6, 1.25], [40, -4, 0.95], [52, 12, 0.85], [66, -2, 1.25], [78, 10, 0.95], [32, 24, 0.85], [47, 28, 0.75], [60, 26, 1.05], [72, 30, 0.75], [18, 28, 0.8], [55, 40, 0.8], [38, 42, 0.95]];
  const DROP = '<svg viewBox="-10 0 20 27.5"><path d="M0 0C7 9 10 13 10 18A10 9.5 0 0 1-10 18C-10 13-7 9 0 0Z" fill="#3B97E8"/><path d="M0 0C-7 9-10 13-10 18A10 9.5 0 0 0 0 27.5Z" fill="#8CC4F4"/></svg>';
  for (const tree of document.querySelectorAll('button.tree-of')) {
    tree.addEventListener('click', () => {
      if (tree.classList.contains('wet')) return;
      const name = tree.dataset.name, word = tree.querySelector('em');
      tree.classList.add('wet');
      const rain = document.createElement('i');
      rain.className = 'rain';
      rain.innerHTML = DROPS.map(([x, y, size], i) => `<b style="left:${x}%;top:${y}%;--size:${size};animation-delay:${((i * 5) % 12) * 65}ms">${DROP}</b>`).join('');
      tree.append(rain);
      setTimeout(() => {
        tree.classList.add('done');
        word.textContent = 'C’est arrosé\u00A0!';
        $('grove-said').textContent = `C’est arrosé\u00A0! L’arbre de ${name} garde son pourcentage\u00A0: c’est un signe, pas des points.`;
      }, calm.matches ? 0 : 900);
      setTimeout(() => { rain.remove(); tree.classList.remove('wet'); }, 2400);
    });
  }
}
