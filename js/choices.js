// RANGER FILES — emergency choices: 3–4 believable options each. Wrong answers often SOUND kind or sensible;
// the right one is the ecologically correct one (sometimes the uncomfortable one). Option 0 = best (the UI shuffles them).
// Each option: t (button text), fx (effect on the simulation), act + caption + tone (the 3-D scene shown after choosing),
// why (teacher answer key: why it is right / wrong).
(function (root) {
  const C = {
    island: {
      more: [
        { t: 'Say no: the lichen can only feed the reindeer already here', fx: s => {}, act: 'refuse', tone: 'good', caption: 'You say no. The ship sails away. No new reindeer move in.', why: 'More reindeer = more mouths. Saying no stops the herd from growing even faster.' },
        { t: 'Accept them: 60 more will make the herd stronger for hard winters', fx: s => { s.N += 60; }, act: 'accept', tone: 'bad', caption: 'The 60 reindeer walk off the ship and join the herd: immigration makes the population grow faster.', why: 'A bigger herd is not stronger: it needs more lichen. 60 extra reindeer move in (immigration) and the herd overshoots the food sooner.' },
        { t: 'Accept only 30 young females, because they are calm and easy to manage', fx: s => { s.N += 30; s.extraCalves = 1; }, act: 'accept', tone: 'bad', caption: '30 young females join the herd. Next spring they all have calves: births jump, and the herd grows even faster.', why: 'Young females mean more calves every year, so the birth rate goes up and the herd grows faster.' },
        { t: 'Accept them, but let them live on the far side of the island', fx: s => { s.N += 60; }, act: 'accept', tone: 'bad', caption: 'It is the same small island. The new reindeer wander everywhere and eat the same lichen.', why: 'It is still the same island with the same lichen. The extra reindeer eat from the same food supply.' }],
      hay: [
        { t: 'Cull 30% of the herd now, before the lichen is gone', fx: s => { s.N = Math.round(s.N * 0.7); }, act: 'cull', tone: 'good', caption: 'Hunters remove 30% of the herd. Less grazing gives the lichen a chance to grow back.', why: 'It sounds harsh, but fewer reindeer now gives the lichen time to grow back and prevents a starvation crash later.' },
        { t: 'Ship in hay for two winters so no reindeer starves', fx: s => { s.hayYears = 2; }, act: 'hay', tone: 'bad', caption: 'Hay is dropped for two winters. The herd eats it and keeps growing: even more mouths when the hay stops.', why: 'Feeding sounds kind, but the herd keeps growing above the carrying capacity. When the hay stops, the crash is even bigger.' },
        { t: 'Wait: nature will balance the herd by itself', fx: s => {}, act: 'wait', tone: 'bad', caption: 'You wait. The reindeer keep eating the lichen down to bare earth.', why: 'There are no predators on the island. Nothing balances the herd except starvation.' },
        { t: 'Move the hungriest reindeer to the greener north side', fx: s => {}, act: 'wait', tone: 'bad', caption: 'The hungry reindeer move north and eat the lichen there too. The same number of mouths, on the same island.', why: 'Moving animals around the same island does not reduce how much lichen the whole herd eats.' }]
    },
    paddy: {
      neighbour: [
        { t: 'Ask him to stop, and explain that frogs and ducks eat the snails for free', fx: s => {}, act: 'talk', tone: 'good', caption: 'You walk over and talk. He puts the sprayer down. Your frogs are safe.', why: 'The frogs (and any ducks), the snails\' natural enemies, stay safe: biological control keeps working.' },
        { t: 'Let him spray: it will kill the snails near your field too', fx: s => { s.neighbourSpray = true; s.S *= 0.6; }, act: 'drift', tone: 'bad', caption: 'The poison mist drifts over your field. Frogs float belly-up and only some snails die.', why: 'The spray drifts and kills the frogs and ducks. The snails lose their enemies and bounce back.' },
        { t: 'Ask him to spray only at night, when people are not outside', fx: s => { s.neighbourSpray = true; s.S *= 0.6; }, act: 'drift', tone: 'bad', caption: 'Frogs hunt at night. The night spray drifts over your field and kills even more of them.', why: 'Frogs are active at night, so a night spray kills them just the same.' },
        { t: 'Spray your own field too, so the snails have nowhere to hide', fx: s => { s.neighbourSpray = true; s.S *= 0.5; }, act: 'drift', tone: 'bad', caption: 'Both fields are sprayed. Many snails die, but so do all the frogs and ducks. The survivors breed with no enemies.', why: 'Pesticide kills the natural enemies too. Snails recover faster than frogs, so they bounce back.' }],
      rain: [
        { t: 'Put mesh screens on the water gates', fx: s => { s.mesh = true; }, act: 'mesh', tone: 'good', caption: 'Mesh screens on the water gate: the water comes in, the snails are stopped outside.', why: 'Water still enters, but snails cannot: no immigration.' },
        { t: 'Open the gate fully so the water flows through fast', fx: s => {}, act: 'inflow', tone: 'bad', caption: 'Water pours in and carries hundreds of snails into your field: immigration.', why: 'The canal water is full of floating snails. They are carried straight into the field.' },
        { t: 'Let the water in, then pick out the snails you can see', fx: s => { s.S *= 0.95; }, act: 'inflow', tone: 'bad', caption: 'Hundreds of snails come in with the water. You find only a few, and the rest lay pink eggs.', why: 'You cannot find hundreds of snails in muddy water. Stopping them at the gate is much easier.' },
        { t: 'Raise the water level so the snails drown', fx: s => { s.S *= 1.15; }, act: 'inflow', tone: 'bad', caption: 'Golden apple snails love deep water. They spread faster across the field.', why: 'Golden apple snails live in water and breathe air at the surface. Deep water helps them spread.' }],
      market: [
        { t: 'Collect the adult snails and sell them', fx: s => { s.sell = true; }, act: 'collect', tone: 'good', caption: 'Your team collects the big adult snails into baskets. Fewer adults means fewer eggs.', why: 'Removing adults stops them laying eggs, and the farmer earns money.' },
        { t: 'Skip it: the ducks will deal with the snails', fx: s => {}, act: 'breed', tone: 'bad', caption: 'You skip it. The adults climb the rice stems and lay new pink egg clusters.', why: 'Ducks eat small snails, not big adults. The adults keep laying eggs.' },
        { t: 'Start a snail pond and sell snails every month', fx: s => { s.S *= 1.25; }, act: 'breed', tone: 'bad', caption: 'In the next flood the pond overflows. Hundreds of farmed snails escape into the fields.', why: 'Farming snails is how they first spread in Asia: they escape from ponds.' },
        { t: 'Collect them, but release them in the canal instead of killing them', fx: s => { s.S *= 1.05; }, act: 'breed', tone: 'bad', caption: 'The released snails float straight back into the field with the next water.', why: 'The canal flows into the field. Released snails come back (immigration).' }]
    },
    herd: {
      raid: [
        { t: 'Pay the farmers for the lost rice', fx: s => { s.comp = 8; }, act: 'pay', tone: 'good', caption: 'You paid the farmers for the lost rice. They replant, the village calms down, and fewer elephants get hurt.', fenceCaption: 'You paid the farmers for the damage near the fence. The village calms down, and fewer elephants get hurt.', why: 'Farmers who are paid do not hurt the elephants. Every adult matters in a small herd.' },
        { t: 'Scare the herd back into the forest with firecrackers', fx: s => { s.stress = 4; }, act: 'firecrackers', tone: 'bad', caption: 'Firecrackers all night. The terrified herd stampedes back into the forest. Stressed elephants have fewer calves.', why: 'Stress lowers the birth rate, and the elephants come back when they are hungry.' },
        { t: 'Let the farmers protect their own fields', fx: s => { s.A = Math.max(0, s.A - 2); }, act: 'snare', tone: 'bad', caption: 'Angry farmers set wire snares at the forest edge. Two elephants walk into them and die.', why: 'Angry farmers kill elephants. In a herd of 14, two deaths is a big loss.' },
        { t: 'Leave bananas at the forest edge so the elephants stay away from the rice', fx: s => { s.A = Math.max(0, s.A - 2); }, act: 'snare', tone: 'bad', caption: 'The elephants learn that people mean food. They come back for more, and angry farmers set snares.', why: 'Feeding wild elephants teaches them to come to people, so there is more conflict.' }],
      widen: [
        { t: 'Protest and stop the plan', fx: s => {}, act: 'protest', tone: 'good', caption: 'People protest and the plan is stopped. The road stays the same.', why: 'A wider road kills more elephants and cuts the herds apart even more.' },
        { t: 'Allow it: people need the road', fx: s => { s.widen = true; }, act: 'widen', tone: 'bad', caption: 'The highway grows to eight lanes. Even more trucks, and no elephant can cross.', why: 'More trucks kill more elephants, and no elephant can cross.' },
        { t: 'Allow it, but add "Elephant crossing" signs', fx: s => { s.widen = true; }, act: 'widen', tone: 'bad', caption: 'Signs do not slow down trucks at night. Elephants are still hit on the eight lanes.', why: 'Drivers ignore signs at night. The road is just as deadly.' },
        { t: 'Allow it, and build a high wall along the road to keep elephants off', fx: s => { s.widen = true; }, act: 'widen', tone: 'bad', caption: 'The wall stops elephants reaching the road, but now the west herd is completely cut off: no immigration at all.', why: 'A wall without a crossing cuts the herds apart forever: no immigration or emigration.' }]
    },
    dugong: {
      calf: [
        { t: 'Rescue it and hand-feed it until it can go back to the sea', fx: s => { s.D += 1; }, act: 'rescue', tone: 'good', caption: 'Rangers carry the calf to a pool. Vets bottle-feed it for months. One more dugong survives.', why: 'Dugongs have very few young, so every single one matters.' },
        { t: 'Leave it to nature', fx: s => {}, act: 'strand', tone: 'bad', caption: 'Nobody helps. The calf dies on the beach.', why: 'With so few births, every death matters to a slow breeder.' },
        { t: 'Push it back into the sea so it can find its mother', fx: s => {}, act: 'strand', tone: 'bad', caption: 'The calf is too weak to swim alone. It washes up again and dies.', why: 'A calf drinks milk for over a year. It cannot survive alone in the sea.' },
        { t: 'Give it to the city aquarium, where visitors can see it', fx: s => {}, act: 'rescue', tone: 'bad', caption: 'It lives in a tank far away and never returns to the bay. The wild population does not grow.', why: 'An animal in an aquarium no longer counts in the wild population. It cannot breed in the bay.' }],
      port: [
        { t: 'Fight the plan and move the port away from the seagrass', fx: s => {}, act: 'moved', tone: 'good', caption: 'The port is moved away. The water over the meadow stays clear.', why: 'The seagrass (food) keeps its light, so the carrying capacity stays.' },
        { t: 'Allow it: the town needs the jobs', fx: s => { s.port = true; }, act: 'port', tone: 'bad', caption: 'The dredger digs for years. Mud clouds the water and the seagrass gets no light.', why: 'Mud blocks the light, the seagrass dies, and the carrying capacity falls.' },
        { t: 'Allow it, but dig only at night when dugongs sleep', fx: s => { s.port = true; }, act: 'port', tone: 'bad', caption: 'The mud clouds the water just the same, day or night.', why: 'The problem is the mud blocking light, not the noise. It stays for months.' },
        { t: 'Allow it, and plant new seagrass somewhere else later', fx: s => { s.port = true; }, act: 'port', tone: 'bad', caption: 'Mud spreads across the bay for years. New seagrass cannot grow in the dark water either.', why: 'Seagrass needs clear water to grow. Replanting does not work while the water is muddy.' }]
    },
    dengue: {
      tyres: [
        { t: 'Clear the tyres away with volunteers', fx: s => { s.tyres = false; }, act: 'clear', tone: 'good', caption: 'Volunteers carry the tyres away. Hundreds of breeding pools are gone.', why: 'No water = no place to lay eggs.' },
        { t: 'Leave them: it is the temple\'s land, not ours', fx: s => {}, act: 'leave', tone: 'bad', caption: 'The tyres fill with rain. Wrigglers grow in every tyre, and a cloud of mosquitoes rises.', why: 'Mosquitoes fly to every house nearby. Each tyre becomes a nursery.' },
        { t: 'Fog the tyre pile with smoke once', fx: s => {}, act: 'leave', tone: 'bad', caption: 'The smoke kills the adults flying there today. Next week the water in the tyres hatches new ones.', why: 'Smoke kills flying adults, not the larvae in the water.' },
        { t: 'Cover the pile with a big plastic sheet', fx: s => {}, act: 'leave', tone: 'bad', caption: 'Rain collects in the folds of the sheet: new pools for eggs, on top of the tyres.', why: 'A sheet holds rainwater in its folds, so it makes even more breeding pools.' }],
      fogask: [
        { t: 'Explain that smoke does not kill the wrigglers in the water', fx: s => {}, act: 'explain', tone: 'good', caption: 'Families keep tipping out their jars every week. The wrigglers never grow up.', why: 'Only removing water stops the larvae.' },
        { t: 'Agree: fog every week instead', fx: s => { s.lazy = 1; }, act: 'lazy', tone: 'bad', caption: 'People stop emptying jars. In the water, new wrigglers grow into mosquitoes every week.', why: 'Smoke kills only flying adults. New ones hatch from the water every week.' },
        { t: 'Fog every day to be extra safe', fx: s => { s.lazy = 1; }, act: 'lazy', tone: 'bad', caption: 'Daily smoke, but people stop emptying jars. New mosquitoes hatch faster than the truck can kill them.', why: 'Even daily smoke misses the larvae. Without emptying, they keep hatching.' },
        { t: 'Give every family mosquito spray for inside their homes', fx: s => { s.lazy = 1; }, act: 'lazy', tone: 'bad', caption: 'Families feel safe indoors and stop emptying jars. The jars outside fill with wrigglers.', why: 'Spray protects one room for a short time. The breeding water outside is still there.' }]
    },
    wolves: {
      ranchers: [
        { t: 'Pay the ranchers for the lost cattle', fx: s => {}, act: 'pay', tone: 'good', caption: 'The ranchers are paid for the lost cattle. They let the wolves live.', why: 'The wolves survive and keep controlling the elk.' },
        { t: 'Let them shoot the wolves: they are protecting their animals', fx: s => { s.shootAll = true; }, act: 'shoot', tone: 'bad', caption: 'Ranchers wait at the fence with rifles and shoot every wolf that leaves the park.', why: 'Without wolves, the elk lose their predator and eat the willows again.' },
        { t: 'Give the ranchers scarecrows and lights to protect their cattle', fx: s => { s.shootAll = true; }, act: 'shoot', tone: 'bad', caption: 'Wolves soon learn scarecrows are harmless. The ranchers lose more cattle and start shooting every wolf.', why: 'Scarecrows work only for a short time. The angry ranchers still shoot the wolves.' },
        { t: 'Catch the wolf pack and send it back to Canada', fx: s => { s.shootAll = true; s.Wo = Math.round(s.Wo * 0.3); }, act: 'shoot', tone: 'bad', caption: 'The pack is caught and taken away, and the ranchers shoot any wolf that comes back. The elk lose their predator again.', why: 'Removing the wolves removes the predator that keeps the elk down.' }]
    },
    lynx: {
      traders: [
        { t: 'Keep the same quota', fx: s => {}, act: 'keep', tone: 'good', caption: 'The quota stays. The trapper brings in the usual number of pelts.', why: 'Enough lynx survive to breed, and the traders still get pelts every year.' },
        { t: 'Double the trapping: prices are high now', fx: s => { s.greedy = 8; }, act: 'greedy', tone: 'bad', caption: 'Traps everywhere: half of the lynx are caught, and the pelt pile grows.', why: 'Too many lynx are killed and the predator population can crash.' },
        { t: 'A small change: raise the quota by one level from now on', fx: s => { s.loose = 1; }, act: 'greedy', tone: 'bad', caption: 'Every winter the traps take a little more. Year after year, fewer lynx are left to breed.', why: 'A small extra harvest EVERY year adds up. The lynx cannot replace the adults fast enough.' },
        { t: 'Trap only male lynx so the females can still have kittens', fx: s => { s.greedy = 6; }, act: 'greedy', tone: 'bad', caption: 'Traps cannot choose: males and females are caught alike.', why: 'A trap catches any lynx that steps in it.' }]
    },
    toads: {
      pets: [
        { t: 'Run a school campaign: report toads, never move them', fx: s => {}, act: 'school', tone: 'good', caption: 'A school campaign: children now report toads instead of moving them.', why: 'Children stop carrying toads to new places, so no new populations start.' },
        { t: 'Ignore it: they are only children', fx: s => { s.T *= 2.5; s.pets = true; }, act: 'spread', tone: 'bad', caption: 'The car drives off with a bucket of toads. A new town gets cane toads: immigration.', why: 'Toads carried to new towns start new populations (immigration).' },
        { t: 'Let children keep toads, but only in closed tanks', fx: s => { s.T *= 1.8; s.pets = true; }, act: 'spread', tone: 'bad', caption: 'Pets escape or are let go in new towns. New toad populations start.', why: 'Pets always escape or are released, so the toads spread anyway.' },
        { t: 'Pay children for every toad they bring in alive', fx: s => { s.T *= 2; s.pets = true; }, act: 'spread', tone: 'bad', caption: 'Children carry toads from town to town to sell them. The toads spread faster.', why: 'Paying for live toads makes people move and even keep toads.' }]
    },
    locust: {
      neighbour: [
        { t: 'Send one of your spray teams to help them', fx: s => { s.X *= 0.75; }, act: 'help', tone: 'good', caption: 'One of your teams crosses the border and sprays the band before it can fly.', why: 'The hoppers are killed before they grow wings, so no swarm flies in.' },
        { t: 'Keep your teams at home to guard your own farms', fx: s => { s.X += 60; }, act: 'invade', tone: 'bad', caption: 'The hoppers grow wings. A swarm flies across the border into your farms: immigration.', why: 'Hoppers become a flying swarm that crosses the border.' },
        { t: 'Send them money to buy pesticide', fx: s => { s.X += 35; }, act: 'invade', tone: 'bad', caption: 'Money arrives, but there are no trained teams to spray in time. A swarm still flies in.', why: 'Hopper bands must be sprayed within days. Money alone is too slow.' },
        { t: 'Put up a tall net along the border', fx: s => { s.X += 60; }, act: 'invade', tone: 'bad', caption: 'The swarm flies high over the net and into your farms.', why: 'Swarms fly high and far. No net can stop them.' }]
    },
    starfish: {
      farm: [
        { t: 'Pay farmers to use less fertiliser and plant grass strips by the rivers', fx: s => {}, act: 'buffer', tone: 'good', caption: 'Farmers are paid to use less fertiliser and plant grass strips by the river. The water stays clear.', why: 'Less fertiliser = less plankton = fewer starfish larvae survive.' },
        { t: 'Let them: farmers need fertiliser to grow food', fx: s => { s.farm = 4; }, act: 'runoff', tone: 'bad', caption: 'Brown, fertilised water pours into the sea. A green plankton bloom feeds millions of starfish larvae.', why: 'Fertiliser feeds plankton, and plankton feeds starfish larvae.' },
        { t: 'Ask them to spread it all at once, just before the rain', fx: s => { s.farm = 5; }, act: 'runoff', tone: 'bad', caption: 'The rain washes even more fertiliser straight into the sea. The plankton bloom is bigger.', why: 'Fertiliser on the ground before rain is washed into the rivers and the sea.' },
        { t: 'Let them, and clean the plankton out of the sea with nets later', fx: s => { s.farm = 4; }, act: 'runoff', tone: 'bad', caption: 'Plankton is too tiny and too spread out to catch. Millions of larvae survive.', why: 'Plankton is microscopic and spread over kilometres of sea.' }]
    }
  };
  function apply(CASES, SCENES) {
    for (const [cid, alerts] of Object.entries(C)) {
      const K = CASES[cid]; if (!K) continue;
      for (const [aid, opts] of Object.entries(alerts)) {
        const a = K.alerts.find(x => x.id === aid); if (!a) continue;
        a.opts = opts.map(o => ({ t: o.t, fx: o.fx })); a.timeout = 1; a.after = Object.fromEntries(opts.map((o, i) => [i, o.caption]));
        const sa = SCENES && SCENES[cid] && SCENES[cid].alerts && SCENES[cid].alerts[aid];
        if (sa) { const old = sa.after || []; sa.after = opts.map((o, i) => { const base = old.find(x => x.act === o.act) || {}; const r = { ...base, act: o.act, tone: o.tone, caption: o.caption }; delete r.captionFn; if (o.fenceCaption) r.fenceCaption = o.fenceCaption; else delete r.fenceCaption; return r; }); }
      }
    }
  }
  const api = { CHOICES: C, applyChoices: apply };
  if (typeof module !== 'undefined') module.exports = api;
  else { root.CHOICES = C; apply(root.ENGINE.CASES, root.SCENES); }
})(this);
