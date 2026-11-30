// RANGER FILES — population models for CASES 04-10 (added to ENGINE.CASES). Pure functions, browser + node (tuning).
(function (root) {
  const E = typeof module !== 'undefined' ? require('./engine.js') : root.ENGINE;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const R0 = () => Math.random();

  // ---------------------------------------------------------------- CASE 04: DUGONGS OF TRANG (slow breeders, seagrass, nets, boats)
  E.CASES.dugong = {
    id: 'dugong', steps: 20, unit: 'Year', year0: 2019, budget: 7,
    controls: [
      { id: 'nets', name: 'Ban gill nets in seagrass', kind: 'toggle', cost: 3, icon: 'shield', fmt: v => v ? 'banned' : 'off', tip: 'Dugongs get tangled in fishing nets and drown.' },
      { id: 'boats', name: 'Boat speed limit zones', kind: 'toggle', cost: 1, icon: 'target', fmt: v => v ? 'on' : 'off', tip: 'Fast boats hit dugongs when they surface to breathe.' },
      { id: 'plant', name: 'Replant seagrass', kind: 'step', max: 2, cost: 2, icon: 'leaf', fmt: v => v ? v * 2 + ' ha / year' : 'none', tip: 'Divers plant seagrass where the meadows died.' },
      { id: 'clean', name: 'Stop mud run-off', kind: 'toggle', cost: 2, icon: 'drop', fmt: v => v ? 'on' : 'off', tip: 'Mud from land clouds the water so seagrass cannot get light.' }
    ],
    init(ctl) { return { t: 0, D: 180, G: 1, calves: 0, port: false, log: [] }; },
    step(s, ctl, R) {
      R = R || R0; const D0 = s.D;
      const births = s.D * 0.035 * Math.min(1, s.G * 1.1);               // one calf every few years: very slow
      let deaths = s.D * 0.012;                                           // old age
      const net = ctl.nets ? 0.003 : 0.04, boat = ctl.boats ? 0.002 : 0.012;
      const netD = s.D * net, boatD = s.D * boat, starveD = s.D * Math.max(0, 0.55 - s.G) * 0.22;
      deaths += netD + boatD + starveD;
      s.D = Math.max(0, s.D + births - deaths);
      // seagrass: mud run-off and the port shade it out; replanting and clear water bring it back
      const mud = (ctl.clean ? 0.004 : 0.03) + (s.port ? 0.09 : 0);
      s.G = clamp(s.G - mud + (ctl.plant || 0) * 0.03 + 0.02 * s.G * (1 - s.G) - (s.G * 0.0006 * s.D / 10), 0.05, 1);
      s.D = Math.round(s.D); s.t++;
      return { born: births, net: netD, boat: boatD, starve: starveD, drop: D0 ? (D0 - s.D) / D0 : 0 };
    },
    view(s) { return { main: s.D, food: s.G, pred: 0 }; },
    goals(s) { return [
      { txt: 'At least 170 dugongs in 2039', ok: s.D >= 170, val: s.D },
      { txt: 'Seagrass covers 60% or more of the meadow', ok: s.G >= 0.6, val: Math.round(s.G * 100) + '%' }
    ]; },
    alerts: [
      { at: 3, id: 'dieoff', event: true, warn: "Weather station: a heatwave is coming, and next month's tides will be the lowest of the year.", why: 'Very hot weather plus very low tides left the shallow seagrass out of the water in the sun for hours, so it dried and burned.', title: 'Seagrass die-off: 2022', story: 'A heatwave and very low tides burn the shallow seagrass. Huge areas of the meadow turn brown and die.', fx: s => { s.G *= 0.55; } },
      { at: 5, id: 'calf', title: 'A stranded calf', story: 'A baby dugong has lost its mother and is stuck on the beach. It cannot survive alone.', opts: [{ t: 'Rescue it and hand-feed it', fx: s => { s.D += 1; } }, { t: 'Leave it to nature', fx: s => {} }], timeout: 1, after: { 0: 'Vets bottle-feed the calf for months. One more dugong survives — every single one matters to a slow breeder.', 1: 'The calf dies on the beach. With so few births, every loss matters.' } },
      { at: 9, id: 'port', title: 'A new deep-sea port', story: 'The government wants to dig a shipping channel through the bay. The digging will cloud the water for years.', opts: [{ t: 'Fight the plan and move it', fx: s => {} }, { t: 'Allow it, the town needs jobs', fx: s => { s.port = true; } }], timeout: 1, after: { 0: 'The port is moved away from the seagrass. The water stays clear.', 1: 'Mud from the digging clouds the water. Seagrass gets no light and dies back.' } }
    ],
    history() { const c = {}; const s = this.init(c); const out = [s.D], food = [s.G]; for (let i = 0; i < this.steps; i++) { if (i === 3) s.G *= 0.55; this.step(s, c, () => .5); out.push(s.D); food.push(s.G); } return { main: out, food }; }
  };

  // ---------------------------------------------------------------- CASE 05: DENGUE MOSQUITOES (rain drives the boom: density-independent)
  E.CASES.dengue = {
    id: 'dengue', steps: 12, unit: 'Month', year0: 1, budget: 7, months: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
    controls: [
      { id: 'empty', name: 'Empty water containers', kind: 'step', max: 2, cost: 3, icon: 'drop', fmt: v => ['none', 'every 2 weeks', 'every week'][v], tip: 'Mosquitoes lay eggs in any still water: jars, tyres, pots.' },
      { id: 'fish', name: 'Guppy fish in water jars', kind: 'toggle', cost: 2, icon: 'leaf', fmt: v => v ? 'every jar' : 'off', tip: 'Small fish eat the larvae (wrigglers) in the jars.' },
      { id: 'sand', name: 'Larvicide sand (abate)', kind: 'toggle', cost: 1, icon: 'spray', fmt: v => v ? 'every 3 months' : 'off', tip: 'Kills larvae in water you must keep.' },
      { id: 'fog', name: 'Fogging trucks', kind: 'toggle', cost: 2, icon: 'spray', fmt: v => v ? 'every month' : 'off', tip: 'Smoke kills flying adults for a few days, but not the larvae (wrigglers) in the water.' }
    ],
    init(ctl) { return { t: 0, M: 8, C: 0.35, cases: 0, tyres: true, flood: 0, total: 0 }; },
    rain(t) { return [0.1, 0.05, 0.1, 0.25, 0.6, 0.8, 0.85, 0.95, 1, 0.8, 0.4, 0.15][t % 12]; },
    step(s, ctl, R) {
      const rain = this.rain(s.t) + s.flood; s.flood = 0;
      // breeding sites fill with rain, are emptied by people; tyres add sites
      s.C = clamp(0.05 + 0.85 * rain + (s.tyres ? 0.2 : 0) - (ctl.empty || 0) * 0.2, 0.03, 1.3);
      let survive = 1 - (ctl.fish ? 0.22 : 0) - (s.t % 3 === 0 && ctl.sand ? 0.28 : ctl.sand ? 0.09 : 0);
      const born = s.M * 2.1 * s.C * Math.max(0.05, survive) * (1 - s.M / 900);
      const hatch = 6 * rain * (s.tyres ? 1.6 : 1) * (1 - 0.3 * (ctl.empty || 0)) * Math.max(0.05, survive);   // dry eggs stuck to jar walls hatch when rain refills them
      const die = s.M * (0.72 + (ctl.fog ? 0.05 : 0));
      s.M = clamp(s.M + born + hatch - die, 0.5, 900);
      s.cases = Math.round(s.M * 0.9); s.total += s.cases; s.t++;
      return { rain, cases: s.cases };
    },
    view(s) { return { main: s.M, food: clamp(s.C, 0, 1), pred: 0 }; },
    goals(s) { return [
      { txt: 'Fewer than 400 dengue cases this year', ok: s.total < 400, val: s.total },
      { txt: 'Mosquitoes low at the end of the year (below 20)', ok: s.M < 20, val: s.M.toFixed(0) }
    ]; },
    alerts: [
      { at: 4, id: 'tyres', title: 'A pile of old tyres', story: 'Behind the temple there is a huge pile of old tyres. The rainy season is starting, and every tyre will hold water.', opts: [{ t: 'Clear them away with volunteers', fx: s => { s.tyres = false; } }, { t: 'Leave them, it is not our land', fx: s => {} }], timeout: 1, after: { 0: 'Volunteers remove the tyres. Hundreds of breeding sites are gone.', 1: 'The tyres fill with rain. Each one becomes a mosquito nursery.' } },
      { at: 7, id: 'flood', event: true, warn: 'Weather radio: a tropical storm is moving in from the sea. Heavy rain is expected next month.', why: 'The rainy season brings tropical storms from the sea. Too much rain falls too fast, so the drains overflow.', title: 'Flood: August', story: 'A tropical storm floods the streets. Water stands everywhere for two weeks.', fx: s => { s.flood = 0.5; } },
      { at: 8, id: 'fogask', title: 'Neighbours want more smoke', story: 'People see the fogging truck and feel safe. They ask you to stop emptying jars and just fog every week.', opts: [{ t: 'Explain: smoke does not kill larvae', fx: s => {} }, { t: 'Agree, just fog more', fx: s => { s.lazy = 1; } }], timeout: 1, after: { 0: 'Families keep emptying their jars. The larvae never grow up.', 1: 'People stop emptying jars. New mosquitoes hatch every week from the water.' } }
    ],
    history() { const c = {}; const s = this.init(c); const out = [s.M], food = [s.C]; for (let i = 0; i < this.steps; i++) { if (i === 7) s.flood = 0.5; this.step(s, c); out.push(s.M); food.push(Math.min(1, s.C)); } return { main: out, food }; }
  };
  // a lazy neighbourhood stops emptying jars (wrap step)
  { const d = E.CASES.dengue, st = d.step; d.step = function (s, ctl, R) { const c = s.lazy ? Object.assign({}, ctl, { empty: 0, sand: 0 }) : ctl;   /* people trust the smoke: they stop emptying jars AND stop adding sand */ return st.call(this, s, c, R); }; }

  // ---------------------------------------------------------------- CASE 06: YELLOWSTONE WOLVES AND ELK (predator returns, overshoot then S)
  E.CASES.wolves = {
    id: 'wolves', steps: 30, unit: 'Year', year0: 1995, budget: 7,
    controls: [
      { id: 'packs', name: 'Release wolf packs', kind: 'step', max: 3, cost: 2, icon: 'wolf', fmt: v => v ? v * 7 + ' wolves' : 'none', tip: 'Wolves were all killed here by 1926. Bring them back.' },
      { id: 'hunt', name: 'Elk hunting permits', kind: 'step', max: 3, cost: 1, icon: 'target', fmt: v => v ? v * 4 + '% of elk / year' : 'none', tip: 'Hunters outside the park remove some elk.' },
      { id: 'fence', name: 'Fence river willows', kind: 'toggle', cost: 2, icon: 'fence', fmt: v => v ? 'on' : 'off', tip: 'Willows by the river can regrow inside fences.' },
      { id: 'feed', name: 'Winter hay for elk', kind: 'toggle', cost: 1, icon: 'leaf', fmt: v => v ? 'every winter' : 'off', tip: 'Feed the elk so fewer starve. More elk survive, so more willows get eaten.' }
    ],
    init(ctl) { return { t: 0, E: 14000, Wo: (ctl.packs || 0) * 7, V: 0.25, kill: 0, shot: false }; },
    step(s, ctl, R) {
      R = R || R0; const K = 9000 + 9000 * s.V; const E0 = s.E;
      const births = s.E * 0.22 * (1 - s.E / (K * 1.6));
      const kills = s.Wo * 17 * s.E / (s.E + 4000);                      // each wolf eats ~22 elk a year when elk are many
      const hunt = s.E * (ctl.hunt || 0) * 0.04, starve = ctl.feed ? 0 : s.E * Math.max(0, s.E / K - 1) * 0.25;
      s.E = clamp(s.E + births - kills - hunt - starve - s.E * 0.04 + (ctl.feed ? s.E * 0.06 : 0), 200, 40000);
      if (s.Wo > 0) s.Wo = clamp(s.Wo + s.Wo * 0.3 * Math.min(1, kills / s.Wo / 14) * (1 - s.Wo / 110) - s.Wo * 0.1 - (s.shootAll ? s.Wo * 0.3 : 0), 0, 140);
      if (s.Wo < 2) s.Wo = 0;
      // willows: browsed by elk; recover when elk are fewer (and wolves make elk avoid the rivers)
      const browse = s.E / 20000 * (s.Wo > 10 ? 0.55 : 1) * (ctl.fence ? 0.5 : 1);
      s.V = clamp(s.V + 0.055 * (1 - s.V) - 0.1 * browse * s.V * 2, 0.05, 1);
      s.E = Math.round(s.E); s.Wo = Math.round(s.Wo); s.t++;
      return { kills, drop: (E0 - s.E) / E0 };
    },
    view(s) { return { main: s.E, food: s.V, pred: s.Wo }; },
    goals(s) { return [
      { txt: 'Elk between 5,000 and 12,000 in 2025', ok: s.E >= 5000 && s.E <= 12000, val: s.E.toLocaleString(), why: s.E > 12000 ? 'Too many elk: over 12,000 eat the river willows.' : s.E < 5000 ? 'Too few elk: under 5,000.' : '' },
      { txt: 'River willows recover to 50% or more', ok: s.V >= 0.5, val: Math.round(s.V * 100) + '%' },
      { txt: 'At least 40 wolves in the park', ok: s.Wo >= 40, val: s.Wo }
    ]; },
    alerts: [
      { at: 6, id: 'ranchers', skip: (s, c) => !(s.Wo > 0), title: 'Angry ranchers', story: 'A wolf pack left the park and killed cattle on a ranch. The ranchers want to shoot every wolf they see.', opts: [{ t: 'Pay ranchers for lost cattle', fx: s => {} }, { t: 'Let them shoot the wolves', fx: s => { s.shootAll = true; } }], timeout: 1, after: { 0: 'Ranchers are paid. They tolerate the wolves.', 1: 'From now on, ranchers shoot every wolf that leaves the park.' } },
      { at: 14, id: 'winter', event: true, warn: 'Weather station: a huge Arctic storm is building over the Bering Sea. Heavy snow is expected next month.', why: 'Cold Arctic air met a strong storm from the sea. It dropped record snow that froze into a hard crust over the lichen.', title: 'Hard winter', story: 'Deep snow covers the grass for months. Weak elk cannot reach food.', fx: s => { s.E = Math.round(s.E * 0.85); } }
    ],
    history() { const c = {}; const s = this.init(c); const out = [s.E], food = [s.V], other = [s.Wo]; for (let i = 0; i < this.steps; i++) { if (i === 14) s.E *= 0.85; this.step(s, c); out.push(s.E); food.push(s.V); other.push(s.Wo); } return { main: out, food, other }; }
  };

  // ---------------------------------------------------------------- CASE 07: LYNX AND SNOWSHOE HARE (predator-prey cycle)
  E.CASES.lynx = {
    id: 'lynx', steps: 40, unit: 'Year', year0: 1900, budget: 6,
    histCtl: { quota: 3 },   // the history replay = light trapping (the real fur-trade years), as the screen says
    controls: [
      { id: 'quota', name: 'Lynx trapping quota', kind: 'step', max: 3, cost: 1, icon: 'target', fmt: v => ['no limit', 'large', 'medium', 'small'][v], tip: 'Fur traders take lynx every winter. A quota limits them, but you must pay inspectors to check it. Too small a quota means too few pelts for the traders.' },
      { id: 'refuge', name: 'Protected forest refuges', kind: 'step', max: 2, cost: 2, icon: 'leaf', fmt: v => v ? v * 10 + '% of forest' : 'none', tip: 'Dense spruce where hares can hide and lynx are never trapped.' },
      { id: 'closed', name: 'Close trapping when lynx are few', kind: 'toggle', cost: 2, icon: 'shield', fmt: v => v ? 'on' : 'off', tip: 'If lynx numbers fall low, nobody traps that year.' }
    ],
    init(ctl) { return { t: 0, H: 40, L: 6, pelts: 0, fire: false }; },
    step(s, ctl, R) {
      const ref = (ctl.refuge || 0) * 0.1;
      const eaten = 0.05 * s.H * s.L * (1 - ref);
      const H = s.H + 0.6 * s.H * (1 - s.H / 170) - eaten;
      let L = s.L + 0.0105 * s.H * s.L * (1 - ref * .5) - 0.34 * s.L;
      const rate = [0.62, 0.3, 0.17, 0.07][Math.max(0, (ctl.quota || 0) - (s.loose ? 1 : 0))] * (ctl.closed && s.L < 4 && !(s.greedy > 0) ? 0 : 1);   /* doubled trapping ignores the closure rule */
      const trap = L * Math.min(0.9, rate * (s.greedy > 0 ? 3.6 : 1)); if (s.greedy > 0) s.greedy--; L -= trap; s.pelts += trap;
      if (s.fire) { s.fire = false; s.H *= 0.4; }
      s.H = clamp(H * (s.fireNow ? 0.4 : 1), 0.3, 200); s.fireNow = false; s.L = clamp(L, 0, 60); if (s.L < 0.4) s.L = 0;
      s.t++; return { trap };
    },
    view(s) { return { main: s.H, food: Math.min(1, s.L / 25), pred: s.L }; },
    goals(s) { return [
      { txt: 'Lynx still healthy in 1940 (at least 12 thousand)', ok: s.L >= 12, val: s.L.toFixed(1) + 'k' },
      { txt: 'Traders got at least 55 thousand pelts', ok: s.pelts >= 55, val: Math.round(s.pelts) + 'k' },
      { txt: 'Hares never wiped out (still 5 million or more)', ok: s.H >= 5, val: s.H.toFixed(0) + 'M' }
    ]; },
    alerts: [
      { at: 12, id: 'traders', title: 'Fur prices are high', story: 'Lynx fur is fashionable in Europe. The trading company wants to trap twice as many lynx this year.', opts: [{ t: 'Keep the quota', fx: s => {} }, { t: 'Double the trapping', fx: s => { s.greedy = 8; } }], timeout: 1, after: { 0: 'The quota stays. The lynx population keeps cycling.', 1: 'For eight years traders take three times as many lynx. The predators are hit hard.' } },
      { at: 25, id: 'fire', event: true, warn: 'Ranger radio: no rain for weeks and very dry wood in the young forest. Fire danger is extreme.', why: 'A long dry summer left the forest full of dry wood. Lightning hit it and the fire spread fast.', title: 'Forest fire', story: 'A huge fire burns the young forest where hares feed and hide.', fx: s => { s.fireNow = true; } }
    ],
    history() { const c = { quota: 3 }; const s = this.init(c); const out = [s.H], food = [this.view(s).food], other = [s.L]; for (let i = 0; i < this.steps; i++) { if (i === 25) s.fireNow = true; this.step(s, c); out.push(s.H); other.push(s.L); food.push(this.view(s).food); } return { main: out, food, other }; }
  };

  // ---------------------------------------------------------------- CASE 08: CANE TOADS (invasive J-curve, kills native predators)
  E.CASES.toads = {
    id: 'toads', steps: 20, unit: 'Year', year0: 1935, budget: 7,
    controls: [
      { id: 'bust', name: 'Toad-busting nights', kind: 'step', max: 2, cost: 2, icon: 'hand', fmt: v => ['none', 'monthly', 'weekly'][v], tip: 'Volunteers collect adult toads at night.' },
      { id: 'ponds', name: 'Fence breeding ponds', kind: 'toggle', cost: 2, icon: 'fence', fmt: v => v ? 'on' : 'off', tip: 'Toads must lay eggs in water. A low fence keeps them out.' },
      { id: 'teach', name: 'Teach quolls to avoid toads', kind: 'toggle', cost: 2, icon: 'eye', fmt: v => v ? 'on' : 'off', tip: 'Feed quolls a small toad sausage that makes them sick but not dead: they learn never to eat toads.' },
      { id: 'trap', name: 'Tadpole traps', kind: 'toggle', cost: 2, icon: 'drop', fmt: v => v ? 'on' : 'off', tip: 'Traps use the toads’ own smell to catch tadpoles.' }
    ],
    init(ctl) { return { t: 0, T: 102, Q: 1, wet: false }; },
    step(s, ctl, R) {
      const breed = 1.45 * (ctl.ponds ? 0.58 : 1) * (ctl.trap ? 0.85 : 1) * (s.wet ? 1.5 : 1); s.wet = false;
      const K = 400000 * (ctl.ponds ? 0.26 : 1) * (s.pets ? 1.3 : 1);
      s.T = clamp(s.T + s.T * breed * (1 - s.T / K) - s.T * (ctl.bust || 0) * 0.1 - s.T * 0.2, 10, K);
      const poison = Math.min(1, s.T / 30000) * (ctl.teach ? 0.05 : 0.45);
      s.Q = clamp(s.Q - s.Q * poison + 0.12 * s.Q * (1 - s.Q), 0, 1);
      s.T = Math.round(s.T); s.t++; return { poison };
    },
    view(s) { return { main: s.T, food: s.Q, pred: 0 }; },
    goals(s) { return [
      { txt: 'Quolls survive (at least 50% of them)', ok: s.Q >= 0.5, val: Math.round(s.Q * 100) + '%' },
      { txt: 'Fewer than 75,000 toads in the valley in 1955', ok: s.T < 75000, val: s.T.toLocaleString() }
    ]; },
    alerts: [
      { at: 2, id: 'pets', title: 'Toads as pets', story: 'Children are catching toads and carrying them to new towns as pets.', opts: [{ t: 'Run a school campaign', fx: s => {} }, { t: 'Ignore it', fx: s => { s.T *= 2.5; s.pets = true; } }], timeout: 1, after: { 0: 'Children learn to report toads instead of moving them.', 1: 'New toads arrive in every town: immigration speeds up the spread.' } },
      { at: 8, id: 'wet', event: true, warn: 'Weather station: a cyclone is forming over the ocean and is heading inland.', why: 'A cyclone from the ocean brought months of rain in a few weeks, filling every ditch and swamp.', title: 'Very wet year', story: 'Cyclone rains fill every ditch and swamp. Perfect breeding water everywhere.', fx: s => { s.wet = true; } }
    ],
    history() { const c = {}; const s = this.init(c); const out = [s.T], food = [s.Q]; for (let i = 0; i < this.steps; i++) { if (i === 8) s.wet = true; this.step(s, c); out.push(s.T); food.push(s.Q); } return { main: out, food }; }
  };

  // ---------------------------------------------------------------- CASE 09: DESERT LOCUST SWARM (rain -> sudden boom -> crash)
  E.CASES.locust = {
    id: 'locust', steps: 12, unit: 'Month', year0: 1, budget: 8,
    controls: [
      { id: 'scout', name: 'Scouts find hopper bands', kind: 'toggle', cost: 2, icon: 'eye', fmt: v => v ? 'on' : 'off', tip: 'Young wingless hoppers march on the ground. Easy to stop if you find them early.' },
      { id: 'ground', name: 'Ground spraying teams', kind: 'step', max: 2, cost: 2, icon: 'spray', fmt: v => ['none', '1 team', '2 teams'][v], tip: 'Spray hopper bands before they grow wings.' },
      { id: 'fungus', name: 'Locust fungus (biopesticide)', kind: 'toggle', cost: 2, icon: 'leaf', fmt: v => v ? 'on' : 'off', tip: 'A natural fungus kills only locusts, but works slowly.' },
      { id: 'plane', name: 'Spray planes', kind: 'toggle', cost: 3, icon: 'target', fmt: v => v ? 'on' : 'off', tip: 'Planes hit flying swarms, but cost a lot and poison bees too.' }
    ],
    init(ctl) { return { t: 0, X: 2, Cr: 1, rainNow: false, phase: 'solitary', bees: 1 }; },
    step(s, ctl, R) {
      const m = s.t, rain = (m >= 1 && m <= 3) || s.rainNow ? 1 : 0.15; s.rainNow = false;
      const g = 1.3 * rain + 0.15 - 0.5 * Math.max(0, 1 - s.Cr * 1.4);                    // rain = green plants = breeding
      const hopper = s.X < 30;                                                              // early: on the ground
      let kill = 0;
      if (ctl.scout && hopper) kill += (ctl.ground || 0) * 0.22; else kill += (ctl.ground || 0) * 0.07;
      if (ctl.fungus) kill += m >= 2 ? 0.25 : 0.05; if (ctl.plane && !hopper) kill += 0.45;
      if (ctl.plane) s.bees = Math.max(0.3, s.bees - 0.1);
      s.X = clamp(s.X * (1 + g) * (1 - Math.min(0.9, kill)), 0.1, 600);
      s.phase = s.X > 30 ? 'swarm' : 'hoppers';
      s.Cr = clamp(s.Cr - Math.min(0.35, s.X / 900) + (rain > .5 ? 0.04 : 0), 0, 1);
      s.t++; return { kill };
    },
    view(s) { return { main: s.X, food: s.Cr, pred: 0 }; },
    goals(s) { return [
      { txt: 'Farm crops at least 60% at harvest', ok: s.Cr >= 0.6, val: Math.round(s.Cr * 100) + '%' },
      { txt: 'Swarm under control at the end (below 10)', ok: s.X < 10, val: s.X.toFixed(0) }
    ]; },
    alerts: [
      { at: 3, id: 'neighbour', title: 'Swarm across the border', story: 'The country next door has no spray teams. Its hopper bands will soon fly into your farms.', opts: [{ t: 'Send one team to help them', fx: s => { s.X *= 0.75; } }, { t: 'Keep our teams at home', fx: s => { s.X += 60; } }], timeout: 1, after: { 0: 'Hoppers are stopped before they fly. Fewer swarms come across.', 1: 'A swarm grows next door and flies into your farms: immigration.' } },
      { at: 5, id: 'cyclone', event: true, warn: 'Weather station: an unusual cyclone is heading toward the desert.', why: 'Warm sea water fed a rare cyclone that blew inland and rained on the dry desert.', title: 'Cyclone rain', story: 'An unusual cyclone dumps rain on the desert. Sand turns green: perfect locust breeding ground.', fx: s => { s.rainNow = true; } }
    ],
    history() { const c = {}; const s = this.init(c); const out = [s.X], food = [s.Cr]; for (let i = 0; i < this.steps; i++) { if (i === 5) s.rainNow = true; this.step(s, c); out.push(s.X); food.push(s.Cr); } return { main: out, food }; }
  };

  // ---------------------------------------------------------------- CASE 10: CROWN-OF-THORNS STARFISH (outbreak eats its food, then crashes)
  E.CASES.starfish = {
    id: 'starfish', steps: 15, unit: 'Year', year0: 2010, budget: 7,
    controls: [
      { id: 'divers', name: 'Diver injection teams', kind: 'step', max: 2, cost: 2, icon: 'target', fmt: v => ['none', '1 boat', '2 boats'][v], tip: 'Divers inject each starfish with vinegar or bile salt. It dies in a day.' },
      { id: 'runoff', name: 'Cut farm fertiliser run-off', kind: 'toggle', cost: 3, icon: 'drop', fmt: v => v ? 'on' : 'off', tip: 'Fertiliser feeds plankton, and starfish larvae eat plankton.' },
      { id: 'triton', name: 'Protect predator fish and tritons', kind: 'toggle', cost: 3, icon: 'shield', fmt: v => v ? 'no-take zones' : 'off', tip: 'Some fish and giant triton snails eat young starfish.' }
    ],
    init(ctl) { return { t: 0, Sf: 4, Co: 0.6, bleach: false, farm: false }; },
    step(s, ctl, R) {
      const larvae = (ctl.runoff ? 0.45 : 1) * (s.farm > 0 ? 3.6 : 1);
      const born = s.Sf * 1.3 * larvae * Math.min(1, s.Co * 2), pred = s.Sf * (ctl.triton ? 0.2 : 0.08), inj = s.Sf * (ctl.divers || 0) * 0.2;
      const starve = s.Sf * Math.max(0, 0.25 - s.Co) * 2.5;
      s.Sf = clamp(s.Sf + born - pred - inj - starve - s.Sf * 0.25, 0.2, 400);
      s.Co = clamp(s.Co + 0.08 * s.Co * (1 - s.Co) * 2 - Math.min(0.3, s.Sf * 0.004) - (s.bleach ? 0.22 : 0), 0.02, 0.8); s.bleach = false; if (s.farm > 0) s.farm--;
      s.t++; return { inj };
    },
    view(s) { return { main: s.Sf, food: s.Co / 0.8, pred: 0 }; },
    goals(s) { return [
      { txt: 'Coral cover 40% or more in 2025', ok: s.Co >= 0.4, val: Math.round(s.Co * 100) + '%' },
      { txt: 'Starfish below 15 per hectare at the end', ok: s.Sf < 15, val: s.Sf.toFixed(0) }
    ]; },
    alerts: [
      { at: 4, id: 'farm', title: 'Fertiliser season', story: 'Sugarcane farmers are about to spread fertiliser before the wet season. The rain will wash it to the reef.', opts: [{ t: 'Pay farmers to use less and plant buffer strips', fx: s => {} }, { t: 'Do nothing', fx: s => { s.farm = 4; } }], timeout: 1, after: { 0: 'Less fertiliser reaches the sea. Fewer starfish larvae survive.', 1: 'A green plankton bloom feeds millions of starfish larvae.' } },
      { at: 8, id: 'bleach', event: true, warn: 'Ocean buoys: the sea is getting warmer every week. A marine heatwave is coming.', why: 'Warm ocean currents and climate change heated the sea. Hot water makes corals push out the algae that feed them, so they turn white.', title: 'Marine heatwave', story: 'The sea is 2 °C warmer than normal for weeks. Corals turn white and many die.', fx: s => { s.bleach = true; } }
    ],
    history() { const c = {}; const s = this.init(c); const out = [s.Sf], food = [s.Co / .8]; for (let i = 0; i < this.steps; i++) { if (i === 8) s.bleach = true; this.step(s, c); out.push(s.Sf); food.push(s.Co / .8); } return { main: out, food }; }
  };

  // shape(): add the predator–prey cycle
  const base = E.shape;
  E.shape = function (series) {
    let peaks = 0; for (let i = 2; i < series.length - 2; i++) if (series[i] > series[i - 1] && series[i] >= series[i + 1] && series[i] > 1.4 * Math.min(...series.slice(Math.max(0, i - 6), i))) peaks++;
    if (peaks >= 2) return 'cycle';
    return base(series);
  };
  // shapes(): EVERY curve name that honestly describes this line (a prediction is right if it is any of them)
  E.shapes = function (series) {
    const main = E.shape(series), out = new Set([main]); const n = series.length, start = series[0], end = series[n - 1], peak = Math.max(...series), ip = series.indexOf(peak);
    const third = Math.ceil(n / 3), last = series.slice(-third - 1), lo = Math.min(...last), hi = Math.max(...last), flatEnd = hi - lo <= 0.25 * Math.max(1, hi);
    if (peak > start * 1.3 && peak > end * 1.3 && ip > 0 && ip < n - 1) out.add('boom');                 // went up a lot, then came down
    if (end < start * 0.85) out.add('decline');                                                          // ends lower than it started
    if (flatEnd && end > 2 && main !== 'cycle') out.add('s');                                            // settles at a steady level
    if ((main === 's' || main === 'j') && end > start * 1.5) { const r = (last[last.length - 1] - last[0]) / Math.max(1, last[0]); if (r > .2) out.add('j'); if (r < .6) out.add('s'); }
    if (main === 'cycle' && end > start * 1.3) out.add('s');
    if (['j', 's', 'cycle'].includes(main) && end > start * 1.2 && end < start * 2.5) { out.add('s'); out.add('j'); }   // slow, modest growth: 'keeps rising' and 'levels off' both fair                                            // grew, then wobbles around a ceiling
    return [...out];
  };
  if (typeof module !== 'undefined') module.exports = E;
})(this);
