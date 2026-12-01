// RANGER FILES — population engine for 3 cases. Pure functions, runs in the browser and in node (for tuning).
(function (root) {
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  // ---------------------------------------------------------------- CASE 1: ISLAND (reindeer + lichen + wolves)
  const island = {
    id: 'island', steps: 30, unit: 'Year', year0: 1944, budget: 8,
    controls: [
      { id: 'wolves', name: 'Release wolves', kind: 'step', max: 3, cost: 2, icon: 'wolf', fmt: v => v ? v * 2 + ' wolves' : 'none', tip: 'Wolves are the natural predator of reindeer.' },
      { id: 'hunt', name: 'Hunting permits', kind: 'step', max: 5, cost: 1, icon: 'target', fmt: v => v ? v * 5 + '% of herd / year' : 'none', tip: 'Hunters remove a share of the herd every year.' },
      { id: 'fence', name: 'Fence off lichen', kind: 'step', max: 3, cost: 2, icon: 'fence', fmt: v => v ? v * 10 + '% of island' : 'none', tip: 'Reindeer cannot eat inside the fence.' },
      { id: 'ship', name: 'Ship extras away', kind: 'toggle', cost: 4, icon: 'ship', fmt: v => v ? 'above 1,300' : 'off', tip: 'When the herd passes 1,300, move the extras to the mainland.' }
    ],
    init(ctl) { return { t: 0, N: 29, L: 1, W: (ctl.wolves || 0) * 2, crash: 0, maxDrop: 0, log: [], hayYears: 0, extra: 0 }; },
    step(s, ctl, R) {
      const u = 5.2e-5, fz = (ctl.fence || 0) * 0.1, N0 = s.N; let starveT = 0, killT = 0, huntT = 0;
      for (let k = 0; k < 4; k++) {
        const dt = 0.25, N = s.N;
        const open = s.L * (1 - fz), need = N * u;
        const hay = s.hayYears > 0;
        const eaten = hay ? need * 0.3 : Math.min(need, 0.55 * open) ;
        const f = hay ? 1 : (need > 0 ? eaten / need : 1);
                const births = s.noMales ? 0 : N * 0.345 * f * f;   // after the crash: one male left, no calves
        const starve = N * (0.04 + 1.25 * Math.pow(1 - f, 1.5));
        s.fLast = f;
        const kill = s.W * 22 * N / (N + 250);
        const hunt = N * (ctl.hunt || 0) * 0.05;
        s.N = Math.max(0, N + (births - starve - kill - hunt) * dt);
        starveT += starve * dt; killT += kill * dt; huntT += hunt * dt;
        // lichen: eaten, then slow regrowth (seeds from fenced patches help)
        const Lopen = Math.max(0, open - eaten * dt), Lf = s.L * fz;
        const grow = (L, cap) => { const h = L / cap; return L + (0.24 * (h / (h + 0.35)) * L * (1 - h) + 0.002 * cap + 0.03 * Lf) * dt; }; // damaged lichen regrows very slowly
        s.L = clamp(grow(Lopen, 1 - fz) + grow(Lf, fz || 1e-9) * (fz ? 1 : 0), 0, 1);
        // wolves
        if (s.W > 0) { const per = kill / s.W; s.W = Math.max(0, s.W + (s.W * 0.5 * Math.min(1, per / 14) - s.W * 0.2) * dt); if (s.W < 1.5) s.W = 0; s.W = Math.min(s.W, 50); }
      }
      // record winter: snow buries the lichen; thin, hungry animals die in huge numbers
      if (s.harsh) { const lost = s.N * Math.min(0.99, 0.3 + 1.25 * Math.max(0, 1 - s.L / 0.6)); s.N -= lost; starveT += lost; }
      let ship = 0;
      if (ctl.ship && s.N > 1300) { ship = (s.N - 1300) * 0.9; s.N -= ship; }
      if (s.hayYears > 0) s.hayYears--;
      s.harsh = false;
      if (s.N < 2) s.N = 0;
      s.N = Math.round(s.N);
      const drop = N0 > 50 ? (N0 - s.N) / N0 : 0; s.maxDrop = Math.max(s.maxDrop, drop);
      s.peak = Math.max(s.peak || 0, s.N); if (s.peak > 1000 && s.N < 60) s.noMales = true;   /* after the crash only one male was left: no more calves */
      if (s.noMales) s.N = Math.floor(s.N * 0.88);
      s.t++;
      return { starve: Math.round(starveT), kill: Math.round(killT), hunt: Math.round(huntT), ship: Math.round(ship), drop };
    },
    view(s) { return { main: s.N, food: s.L, pred: s.W }; },
    goals(s) {
      return [
        { txt: 'Herd under control in 1974 (300 to 1,500 reindeer)', ok: s.N >= 300 && s.N <= 1500, val: s.N.toLocaleString(), why: s.N > 1500 ? 'Too many reindeer: over 1,500 will eat all the lichen.' : s.N < 300 ? 'Too few reindeer: under 300.' : '' },
        { txt: 'Lichen still covers 35% or more of the island', ok: s.L >= 0.35, val: Math.round(s.L * 100) + '%' },
        { txt: 'No starvation crash (never lose 40% in one year)', ok: s.maxDrop < 0.4 }
      ];
    },
    alerts: [
      { at: 7, id: 'more', title: 'A ship arrives', story: 'A navy captain offers to drop 60 more reindeer on the island "to make the herd stronger".',
        opts: [{ t: 'Say no, the island is enough', fx: s => {} }, { t: 'Accept the 60 extra reindeer', fx: s => { s.N += 60; } }],
        timeout: 1, after: { 0: 'You refused. No new animals moved in.', 1: '60 reindeer moved in. That is immigration: the population grows faster.' } },
      { when: s => s.L < 0.45 && s.t >= 9, id: 'hay', title: 'The lichen is vanishing', story: 'Scientists warn that the lichen carpet is getting thin. The herd is still growing.',
        opts: [{ t: 'Cull 30% of the herd now', fx: s => { s.N = Math.round(s.N * 0.7); } }, { t: 'Ship in hay for two winters', fx: s => { s.hayYears = 2; } }, { t: 'Wait and see', fx: s => {} }],
        timeout: 2, after: { 0: 'You removed 30% of the herd. Less grazing gives the lichen a chance.', 1: 'Hay feeds the herd, so it keeps growing. When the hay stops, there are even more mouths to feed.', 2: 'You waited. The herd keeps eating.' } },
      { at: 19, id: 'winter', event: true, warn: 'Weather station: a huge Arctic storm is building over the Bering Sea. Heavy snow is expected next month.', why: 'Cold Arctic air met a strong storm from the sea. It dropped record snow that froze into a hard crust over the lichen.', title: 'Record winter: 1963–64', story: 'The worst winter ever recorded. Deep snow covers what is left of the lichen. Hungry animals cannot dig through.',
        fx: s => { s.harsh = true; } }
    ],
    // a fixed "history" run (no rangers) for the observe phase
    history() { const c = {}; const s = this.init(c); const out = [s.N], food = [s.L]; for (let i = 0; i < this.steps; i++) { if (i === 19) s.harsh = true; this.step(s, c); out.push(s.N); food.push(s.L); } return { main: out, food }; }
  };

  // ---------------------------------------------------------------- CASE 2: RICE FIELD (golden apple snail + rice + frogs + ducks)
  const paddy = {
    id: 'paddy', steps: 12, unit: 'Month', year0: 1, budget: 8, crops: [4, 8, 12],
    controls: [
      { id: 'ducks', name: 'Duck flocks', kind: 'step', max: 2, cost: 2, icon: 'duck', fmt: v => v ? v + (v > 1 ? ' flocks' : ' flock') : 'none', tip: 'Ducks walk through the field and eat snails. But 2 flocks are too many for young rice: they trample the new seedlings.' },
      { id: 'pick', name: 'Hand-pick egg clusters', kind: 'step', max: 2, cost: 2, icon: 'hand', fmt: v => ['none', 'once a week', 'every day'][v], tip: 'Crush the pink egg clusters before they hatch.' },
      { id: 'spray', name: 'Spray pesticide', kind: 'toggle', cost: 1, icon: 'spray', fmt: v => v ? 'each crop' : 'off', tip: 'Cheap and fast. Kills most snails, but it also kills frogs and poisons any ducks in the field.' },
      { id: 'drain', name: 'Drain the field', kind: 'toggle', cost: 1, icon: 'drop', fmt: v => v ? 'mid-crop' : 'off', tip: 'Snails need water. Drying the field kills many.' }
    ],
    init(ctl) { return { t: 0, S: 2, Rc: 1, F: 1, D: (ctl.ducks || 0), harvest: [], mesh: false, sell: false, poisoned: false, log: [] }; },
    step(s, ctl, R) {
      const m = s.t % 4; // month inside the crop
      if (m === 0) s.Rc = 1; // new rice planted
      if (s.D >= 2 && m <= 1) s.Rc *= 0.82; // two flocks are too many for young seedlings: they trample and nibble the new rice
      if (ctl.spray && m === 1) { s.S *= 0.15; s.F *= 0.45; if (s.D > 0) { s.poisoned = true; s.D = 0; } }
      if (s.neighbourSpray) { s.F *= 0.6; if (s.D > 0) { s.poisoned = true; s.D = 0; } s.neighbourSpray = false; }
      if (ctl.drain && m === 2) { s.S *= 0.55; s.Rc *= 0.96; }
      const S0 = s.S;
      const births = s.S * 1.2 * (1 - s.S / 60) * (1 - 0.22 * (ctl.pick || 0));
      const frogEat = s.S * 0.35 * s.F;                         // frogs eat young snails
      const duckEat = Math.min(s.S * 0.42 * s.D, s.D * 3.5);
      s.S = Math.max(0.05, s.S + births - frogEat - duckEat - s.S * 0.05);
      if (!s.mesh && s.t >= 5 && s.t <= 6) s.S += 7;           // rainy season: snails arrive from the canal
      // rice damage this month
      s.Rc = clamp(s.Rc * (1 - 0.028 * s.S), 0, 1);
      // frogs recover slowly
      s.F = clamp(s.F + 0.06 * s.F * (1 - s.F), 0, 1);
      if (s.sell) { s.S *= 0.6; s.sell = false; }
      s.t++;
      if (s.t % 4 === 0) s.harvest.push(Math.round(s.Rc * 100));
      return { born: births, eaten: frogEat + duckEat };
    },
    view(s) { return { main: s.S, food: s.Rc, pred: s.F }; },
    goals(s) {
      const avg = s.harvest.length ? s.harvest.reduce((a, b) => a + b, 0) / s.harvest.length : 0;
      return [
        { txt: 'Average rice harvest 70% or more', ok: avg >= 70, val: Math.round(avg) + '%' },
        { txt: 'Frogs survive (at least half of them)', ok: s.F >= 0.5, val: Math.round(s.F * 100) + '%' },
        { txt: 'Snails under control at the end (below 15 per m²)', ok: s.S < 15, val: s.S.toFixed(0) + ' / m²' }
      ];
    },
    alerts: [
      { at: 2, id: 'neighbour', title: 'Your neighbour is spraying', story: 'The farmer next door is about to spray strong pesticide. The wind is blowing towards your field.',
        opts: [{ t: 'Ask him to stop and use ducks', fx: s => {} }, { t: 'Let him spray, it kills snails too', fx: s => { s.neighbourSpray = true; s.S *= 0.6; } }],
        timeout: 1, after: { 0: 'He agreed to stop. Your frogs and ducks are safe.', 1: 'The spray killed some snails, but also frogs. Ducks in the field were poisoned.' } },
      { at: 4, id: 'rain', title: 'Monsoon is coming', story: 'Heavy rain is forecast. Water from the canal will flow into your field, and the canal is full of snails.',
        opts: [{ t: 'Put mesh screens on the water gates', fx: s => { s.mesh = true; } }, { t: 'No time, let the water in', fx: s => {} }],
        timeout: 1, after: { 0: 'The mesh stops new snails. No immigration this time.', 1: 'Thousands of snails float in. Immigration makes the population jump.' } },
      { at: 8, id: 'market', title: 'A buyer at the market', story: 'A restaurant wants to buy golden apple snails to cook. Your team could collect them this week.',
        opts: [{ t: 'Collect and sell the snails', fx: s => { s.sell = true; } }, { t: 'Too busy, skip it', fx: s => {} }],
        timeout: 1, after: { 0: 'You removed many adults. Fewer adults means fewer eggs.', 1: 'You skipped it. The snails keep breeding.' } }
    ],
    history() { const c = {}; const s = this.init(c); const out = [s.S], food = [s.Rc]; for (let i = 0; i < this.steps; i++) { this.step(s, c); out.push(s.S); food.push(s.Rc); } return { main: out, food, harvest: s.harvest }; }
  };

  // ---------------------------------------------------------------- CASE 3: DIVIDED HERD (elephants, highway, small population)
  const herd = {
    id: 'herd', steps: 30, unit: 'Year', year0: 2025, budget: 7,
    controls: [
      { id: 'corridor', name: 'Build a wildlife overpass', kind: 'toggle', cost: 4, icon: 'bridge', fmt: v => v ? 'ready in year 4' : 'off', tip: 'A forest bridge over the highway joins the two herds.' },
      { id: 'patrol', name: 'Ranger patrols', kind: 'toggle', cost: 2, icon: 'shield', fmt: v => v ? 'every day' : 'off', tip: 'Rangers stop poachers.' },
      { id: 'water', name: 'Restore water holes', kind: 'toggle', cost: 2, icon: 'drop', fmt: v => v ? 'on' : 'off', tip: 'More water and food in the small forest.' },
      { id: 'fence', name: 'Fence village crops', kind: 'toggle', cost: 1, icon: 'fence', fmt: v => v ? 'on' : 'off', tip: 'Fewer elephants raid farms, so fewer are killed.' }
    ],
    init(ctl) { return { t: 0, A: 14, B: 46, KA: 22 * (ctl.water ? 1.35 : 1), KB: 70, linked: false, stress: 0, comp: 0, widen: false, log: [], lostA: 0 }; },
    step(s, ctl, R) {
      R = R || Math.random; const ev = [];
      if (ctl.corridor && s.t >= 4) s.linked = true;
      const pop = (N, K, side) => {
        const f = clamp(1.4 - N / K, 0, 1);                  // food per elephant falls as the forest fills
        const allee = N < 10 ? N / 10 : 1;                   // too few adults to find mates
        const inbred = side === 'A' && !s.linked && N < 20 ? 0.4 : 1;   // small isolated herd: low genetic diversity, weaker calves
        const births = N * 0.088 * f * allee * inbred * (s.stress > 0 ? 0.5 : 1);
        let deaths = N * 0.025;
        deaths += N * (ctl.patrol ? 0.004 : 0.016);           // poaching
        const raid = N > 0.75 * K ? 1 : 0.4;
        deaths += N * raid * (ctl.fence || s.comp > 0 ? 0.004 : 0.018); // human-elephant conflict
        if (s.widen && side === 'A' && !s.linked) deaths += 0.6; // trucks on the wider road
        return N + births - deaths;
      };
      let A = pop(s.A, s.KA, 'A'), B = pop(s.B, s.KB, 'B');
      // random disasters hit the small herd as hard as the big one (density-independent)
      const roll = R();
      if (roll < 0.16 && s.t < 26) {   /* no disaster in the last 4 years, so the herd has time to recover before the final count */
        const kinds = [['Drought', 0.22], ['Anthrax outbreak', 0.18], ['Forest fire', 0.15], ['Flash flood', 0.12]];
        const k = kinds[Math.floor(R() * kinds.length)]; const hit = k[1] * (0.7 + R() * 0.6);
        const lostA = A * hit, lostB = B * hit; A -= lostA; B -= lostB;
        ev.push({ name: k[0], lostA: Math.round(lostA), lostB: Math.round(lostB), why: { 'Drought': 'The monsoon rains failed this year, so the water hole and grass dried up.', 'Anthrax outbreak': 'Anthrax germs live for years in the soil. In a dry year, elephants dig and drink close to the mud and swallow them.', 'Forest fire': 'The dry season and a lightning strike started a fire in the dry grass.', 'Flash flood': 'A storm dumped a month of rain in one night on the hills, and the river burst its banks.' }[k[0]] });
      }
      if (s.linked) { // elephants move from the crowded side to the emptier side (emigration / immigration)
        const dA = A / s.KA, dB = B / s.KB, move = (dB - dA) * 9; A += move; B -= move;
      }
      // demographic chance: in a tiny herd, one bad year can finish it
      if (A < 6 && R() < 0.25) A -= 1 + R() * 2;
      s.A = Math.max(0, Math.round(A)); s.B = Math.max(0, Math.round(B));
      if (s.A < 2) s.A = 0;
      if (s.stress > 0) s.stress--; if (s.comp > 0) s.comp--;
      s.t++;
      return { ev };
    },
    view(s) { return { main: s.A, food: Math.min(1, s.KA / Math.max(1, s.A) / 1.4), pred: s.B }; },
    goals(s) {
      return [
        { txt: 'West herd alive in 2055 with 12 or more elephants', ok: s.A >= 12, val: s.A },
        { txt: 'East herd still healthy (30 or more)', ok: s.B >= 30, val: s.B }
      ];
    },
    alerts: [
      { at: 6, id: 'raid', title: 'Angry villagers', story: 'Elephants raided a village rice field last night. Farmers are angry and want them gone.', storyFence: 'Elephants came to the village rice field last night. The fence stopped most of them, but farmers are still angry and want them gone.',
        opts: [{ t: 'Pay farmers for the lost rice', fx: s => { s.comp = 8; } }, { t: 'Chase the herd with firecrackers', fx: s => { s.stress = 4; } }, { t: 'Do nothing', fx: s => { s.A = Math.max(0, s.A - 2); } }],
        timeout: 2, after: { 0: 'Farmers are calmer. Fewer elephants are hurt in conflicts for 8 years.', 1: 'The stressed herd has far fewer calves for 4 years.', 2: 'Two elephants were killed by angry farmers.' } },
      { at: 13, id: 'widen', title: 'The highway is getting wider', story: 'The government wants to make the highway 8 lanes wide. More trucks will drive at night.',
        opts: [{ t: 'Protest and stop the plan', fx: s => {} }, { t: 'Allow it, people need the road', fx: s => { s.widen = true; } }],
        timeout: 1, after: { 0: 'The plan was stopped. The road stays the same.', 1: 'More trucks at night. West-side elephants that try to cross may be hit.' } }
    ],
    history() { const c = {}; const s = this.init(c); const R = rng(6); const out = [s.A], food = [this.view(s).food], other = [s.B]; for (let i = 0; i < this.steps; i++) { this.step(s, c, R); out.push(s.A); other.push(s.B); food.push(this.view(s).food); } return { main: out, food, other }; }
  };

  function shape(series) {
    const n = series.length, end = series[n - 1], start = series[0], peak = Math.max(...series), ip = series.indexOf(peak);
    if (end <= start * 0.6 || end < 2) return 'decline';
    if (peak > end * 1.6 && ip < n - 2) return 'boom';
    // J = still speeding up at the end; S = growth slowing down (levelling off)
    const third = Math.ceil(n / 3), mid = series.slice(third, 2 * third + 1), last = series.slice(-third - 1);
    const rate = a => (a[a.length - 1] - a[0]) / Math.max(1, a[0]);
    const rLast = rate(last), rMid = rate(mid);
    if (rLast > 0.35 && rLast >= 0.6 * rMid) return 'j';
    return 's';
  }
  const api = { CASES: { island, paddy, herd }, shape, rng };
  if (typeof module !== 'undefined') module.exports = api; else root.ENGINE = api;
})(this);
