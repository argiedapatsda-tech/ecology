// RANGER FILES — what the ranger cameras show in each case, for every situation and every choice.
// pick(cam, S, ctx) -> {m, night, dry, fx, rate, note, hot, alarm}   (hot = director jumps to this camera)
// ctx = {phase, ctl, flags, t}  ·  flags are set by moments (e.g. a raid keeps the rice camera at night for a while)
window.SCENES = {
  starfish: {
    world: 'starfish', events: {},
    alerts: {
      farm: { story: { act: 'farm', caption: 'On the coast, a tractor spreads fertiliser on the cane fields. Rain is coming.', dur: 7000 },
        after: [ { act: 'buffer', tone: 'good', caption: 'Farmers are paid to use less fertiliser and plant grass strips by the river. The water stays clear.' },
                 { act: 'runoff', tone: 'bad', caption: 'Brown, fertilised water pours into the sea. A green plankton bloom feeds millions of starfish larvae.', dur: 7500 } ] },
      bleach: { story: { act: 'heat', caption: 'A marine heatwave: the sea is 2 °C too warm for weeks, and corals turn white.', dur: 7500 } }
    },
    planShots: {
      divers: { act: 'divers', tone: 'good', caption: 'Divers inject each starfish. It shrivels and dies within a day.', dur: 8000 },
      runoff: { act: 'buffer', tone: 'good', caption: 'Buffer strips and less fertiliser on the farms: less food for plankton, fewer larvae survive.' },
      triton: { act: 'triton', tone: 'good', caption: 'In no-take zones, giant triton snails and big fish hunt young starfish.', dur: 7000 }
    },
    qMedia: {
      'The starfish boomed, then crashed. Why did they crash?': { act: 'crash', caption: 'Almost all the coral is eaten: the starfish have destroyed their own food.' },
      'The marine heatwave bleached corals whether starfish were many or few. Heat is…': { act: 'heat', caption: 'Heat turns every coral white, however many starfish there are.' },
      'Why did cutting farm run-off reduce the starfish?': { act: 'bloom', caption: 'Fertiliser feeds a plankton bloom, and plankton feeds starfish larvae.' },
      'Protecting fish and tritons that eat young starfish is…': { act: 'triton', caption: 'A triton snail eats a young starfish: biological control.', dur: 7000 }
    },
    win: { act: 'win', tone: 'good', tag: 'Case solved', caption: 'A colourful living reef, with only a few starfish left.' },
    lose: { act: 'lose', tone: 'bad', tag: 'Case failed', caption: 'The reef is grey rubble covered in algae.' }
  },
  locust: {
    world: 'locust', events: {},
    alerts: {
      neighbour: { story: { act: 'border', caption: 'Across the border, a huge band of hoppers is marching. Soon they will grow wings.' },
        after: [ { act: 'help', tone: 'good', caption: 'One of your teams crosses the border and sprays the band before it can fly.', dur: 7000 },
                 { act: 'invade', tone: 'bad', caption: 'The hoppers grow wings. A swarm flies across the border into your farms: immigration.', dur: 7000 } ] },
      cyclone: { story: { act: 'cyclone', caption: 'An unusual cyclone dumps rain on the desert. The sand turns green.', dur: 7000 } }
    },
    planShots: {
      scout: { act: 'scout', tone: 'good', caption: 'Scouts walk the desert edge and find the marching hopper bands early.' },
      ground: { act: 'groundspray', tone: 'good', caption: 'Ground teams spray the hopper band: wingless hoppers cannot escape.', dur: 7500 },
      fungus: { act: 'fungus', tone: 'good', caption: 'Locust fungus is sprayed. In a few days the hoppers sicken and die; bees and birds are safe.', dur: 7500 },
      plane: { act: 'plane', tone: 'info', caption: 'A spray plane hits the flying swarm, but the poison also drifts onto the beehives.', dur: 8000 }
    },
    qMedia: {
      'What started the locust boom?': { act: 'green', caption: 'Rain turns the sand green. Eggs hatch and thousands of hoppers start to march.' },
      'At the end of the year the swarm shrank. Why?': { act: 'stripped', caption: 'Nothing green is left: the swarm has eaten its food, and it starves.' },
      'Why is spraying hopper bands early better than chasing flying swarms?': { act: 'groundspray', caption: 'On the ground, the band moves slowly and every hopper can be reached.', dur: 7500 },
      'A swarm flying in from the neighbouring country is…': { act: 'invade', caption: 'Locusts moving INTO your population: immigration.' }
    },
    win: { act: 'win', tone: 'good', tag: 'Case solved', caption: 'Green fields at harvest time, and only a few locusts left.' },
    lose: { act: 'lose', tone: 'bad', tag: 'Case failed', caption: 'The swarm has eaten the farms bare.' }
  },
  toads: {
    world: 'toads', events: {},
    alerts: {
      pets: { story: { act: 'pets', caption: 'Children carry toads in buckets to the car: they will keep them as pets in a new town.' },
        after: [ { act: 'school', tone: 'good', caption: 'A school campaign: children now report toads instead of moving them.' },
                 { act: 'spread', tone: 'bad', caption: 'The car drives off with a bucket of toads. A new town gets cane toads: immigration.' } ] },
      wet: { story: { act: 'wet', caption: 'Cyclone rains fill every ditch and swamp. Egg strings appear in all the new water.', dur: 7500 } }
    },
    planShots: {
      bust: { act: 'bust', tone: 'good', caption: 'Toad-busting night: volunteers with torches collect adult toads into buckets.', dur: 7500 },
      ponds: { act: 'fencepond', tone: 'good', caption: 'Low fences around the ponds: toads cannot reach the water to lay eggs.', dur: 7000 },
      teach: { act: 'teach', tone: 'good', caption: 'A quoll eats a small toad sausage, feels sick, and learns: next time it turns away from the toad.', dur: 8500 },
      trap: { act: 'tadtrap', tone: 'good', caption: 'Blue tadpole traps in the ponds catch the black tadpoles.' }
    },
    qMedia: {
      'Look at the toad line from 1935 to 1945. What shape is it?': { act: 'boom', caption: 'Each female lays an egg string of thousands. Few enemies: the toads multiply faster and faster.' },
      'Why did the quolls disappear?': { act: 'poison', caption: 'The quoll bites a toad. The poison works in seconds: it convulses and dies.', dur: 7000 },
      'Why did fencing the breeding ponds work so well?': { act: 'fencepond', caption: 'No water, no eggs: the toads pile up at the fence.' },
      'Teaching quolls not to eat toads changed which factor?': { act: 'teach', caption: 'The taught quoll sniffs the toad and walks away alive.', dur: 8500 }
    },
    win: { act: 'win', tone: 'good', tag: 'Case solved', caption: 'Quolls still hunt in the valley, and the toads are held down.' },
    lose: { act: 'lose', tone: 'bad', tag: 'Case failed', caption: 'The last quolls died from eating toads.' }
  },
  lynx: {
    world: 'lynx', events: {},
    alerts: {
      traders: { story: { act: 'traders', caption: 'At the trading post: fur prices are high, and the company wants more lynx pelts.' },
        after: [ { act: 'keep', tone: 'good', caption: 'The quota stays. The trapper brings in the usual number of pelts.' },
                 { act: 'greedy', tone: 'bad', caption: 'Traps everywhere: half of the lynx are caught, and the pelt pile grows.', dur: 7500 } ] },
      fire: { story: { act: 'fire', caption: 'A forest fire burns the young forest where the hares feed and hide.', dur: 8000 } }
    },
    planShots: {
      quota: { act: 'traps', tone: 'info', caption: 'The trapper checks his trap line. Every lynx caught is one pelt for the traders.', dur: 7000 },
      refuge: { act: 'refuge', tone: 'good', caption: 'In the dense spruce refuge the hares hide; the lynx can only circle outside.', dur: 7000 },
      closed: { act: 'closed', tone: 'good', caption: 'When lynx are few, the sign goes up: trapping closed. The trapper goes home.' }
    },
    qMedia: {
      'Look at the hare line. What pattern does it make?': { act: 'boom', caption: 'Plenty of food: the hares multiply fast… until the lynx catch up.' },
      'Why does the lynx peak come AFTER the hare peak?': { act: 'lag', caption: 'Many hares to eat: lynx mothers raise many kittens, a year or two later.' },
      'With no trapping limit, the lynx died out. What happened to the hares then?': { act: 'nolynx', caption: 'No lynx: the hares fill the forest until the shrubs are bitten down to stems.' },
      'Protected forest refuges helped the hares hide. This reduced…': { act: 'refuge', caption: 'Inside the thick spruce the lynx cannot catch them.' }
    },
    win: { act: 'win', tone: 'good', tag: 'Case solved', caption: 'Hares and lynx still rise and fall together, and the traders still have fur.' },
    lose: { act: 'lose', tone: 'bad', tag: 'Case failed', caption: 'The lynx are gone from the forest.' }
  },
  wolves: {
    world: 'wolves', events: {},
    alerts: {
      ranchers: { story: { act: 'raid', caption: 'Outside the park, a wolf pack attacks the cattle on a ranch.', dur: 7500 },
        after: [ { act: 'pay', tone: 'good', caption: 'The ranchers are paid for the lost cattle. They let the wolves live.' },
                 { act: 'shoot', tone: 'bad', caption: 'Ranchers wait at the fence with rifles and shoot every wolf that leaves the park.', dur: 7500 } ] },
      winter: { story: { act: 'winter', caption: 'A hard winter: deep snow covers the grass and weak elk die.', dur: 8000 } }
    },
    planShots: {
      packs: { act: 'release', tone: 'good', caption: 'The crates open. Wolf packs from Canada run into the valley.', dur: 7000 },
      hunt: { act: 'hunt', tone: 'info', caption: 'At the park border, hunters with permits take some elk.', dur: 7000 },
      fence: { act: 'fence', tone: 'good', caption: 'Fences around some river willows: elk cannot reach them.' },
      feed: { act: 'feed', tone: 'bad', caption: 'Hay stations: the elk crowd together to eat and fewer starve in winter.' }
    },
    qMedia: {
      'Without wolves, what controlled the elk population?': { act: 'nowolves', caption: 'No wolves: the elk stand on the riverbanks all day and eat the willows down.' },
      'The elk population levelled off at about 13,000. This level is the…': { act: 'crowd', caption: 'The valley is full of elk: this is the most the food can support.' },
      'How did the wolves help the willows grow back?': { act: 'cascade', caption: 'Wolves appear by the river: the elk run off to the hills, and the willows grow back.' },
      'Wolves catch more elk when elk are crowded. Predation is…': { act: 'chase', caption: 'The pack chases the herd and catches the slowest elk.' }
    },
    win: { act: 'win', tone: 'good', tag: 'Case solved', caption: 'Tall willows on the river again, with elk and wolves in balance.' },
    lose: { act: 'lose', tone: 'bad', tag: 'Case failed', caption: 'The valley is out of balance.' }
  },
  dengue: {
    world: 'dengue', events: {},
    alerts: {
      tyres: { story: { act: 'tyres', caption: 'Behind the temple: a pile of old tyres. The first rains fill every one of them.' },
        after: [ { act: 'clear', tone: 'good', caption: 'Volunteers carry the tyres away. Hundreds of breeding pools are gone.', dur: 7000 },
                 { act: 'leave', tone: 'bad', caption: 'The tyres fill with rain. Wrigglers grow in every tyre, and a cloud of mosquitoes rises.' } ] },
      flood: { story: { act: 'flood', caption: 'A tropical storm floods the street. Standing water everywhere, for two weeks.', dur: 7000 } },
      fogask: { story: { act: 'fogtruck', caption: 'The fogging truck drives down the soi. People cheer: the smoke kills the flying mosquitoes.' },
        after: [ { act: 'explain', tone: 'good', caption: 'Families keep tipping out their jars every week. The wrigglers never grow up.' },
                 { act: 'lazy', tone: 'bad', caption: 'People stop emptying jars. In the water, new wrigglers grow into mosquitoes every week.', captionFn: c => c.fish ? 'People stop emptying jars. Guppies eat the wrigglers in some jars, but every pot and can without fish breeds new mosquitoes.' : 'People stop emptying jars. In the water, new wrigglers grow into mosquitoes every week.', dur: 7000 } ] }
    },
    planShots: {
      empty: { act: 'empty', tone: 'good', caption: 'Every household tips out jars, pots and cans. The eggs and wrigglers go with the water.' },
      fish: { act: 'fish', tone: 'good', caption: 'Guppy fish in the water jars hunt the wrigglers.' },
      sand: { act: 'sand', tone: 'good', caption: 'A spoon of larvicide sand in the jars you must keep: the wrigglers die.' },
      fog: { act: 'fog', tone: 'info', caption: 'The fogging truck kills the mosquitoes that are flying today.' }
    },
    qMedia: {
      'The mosquitoes stayed low until May, then exploded. What changed?': { act: 'rain', caption: 'Rain fills the jar. Dry eggs on the wall hatch, and wrigglers fill the water.' },
      'Rain makes mosquitoes grow whether there are many or few already. Rain is…': { act: 'rain', caption: 'More rain, more water, more wrigglers: however many mosquitoes there are already.' },
      'Why does fogging smoke alone not stop dengue?': { act: 'fogfail', caption: 'The smoke kills the adults in the air, but new mosquitoes keep flying out of the jars.' },
      'Guppy fish eating mosquito larvae in a water jar is…': { act: 'fish', caption: 'A living predator eats the pest: biological control.' }
    },
    win: { act: 'win', tone: 'good', tag: 'Case solved', caption: 'Empty jars, few mosquitoes, and families stay healthy through the rains.' },
    lose: { act: 'lose', tone: 'bad', tag: 'Case failed', caption: 'Dengue fever spreads from house to house.' }
  },
  dugong: {
    world: 'dugong', events: {},
    alerts: {
      dieoff: { story: { act: 'dieoff', caption: 'A heatwave and very low tides burn the shallow seagrass. The meadow turns brown and dies back.', dur: 7500 } },
      calf: { story: { act: 'calf', caption: 'On the beach: a baby dugong without its mother. It cannot feed itself.' },
        after: [ { act: 'rescue', tone: 'good', caption: 'Rangers carry the calf to a pool. Vets bottle-feed it for months. One more dugong survives.', dur: 7500 },
                 { act: 'strand', tone: 'bad', caption: 'Nobody helps. The calf dies on the beach.' } ] },
      port: { story: { act: 'portplan', caption: 'A dredger arrives to dig a shipping channel right beside the seagrass meadow.' },
        after: [ { act: 'moved', tone: 'good', caption: 'The port is moved away. The water over the meadow stays clear.' },
                 { act: 'port', tone: 'bad', caption: 'The dredger digs for years. Mud clouds the water and the seagrass gets no light.', dur: 7500 } ] }
    },
    planShots: {
      nets: { act: 'ban', tone: 'good', caption: 'The gill nets are pulled out of the seagrass. Dugongs can graze without getting tangled.' },
      boats: { act: 'slow', tone: 'good', caption: 'Yellow buoys mark slow zones. Boats pass slowly, so a surfacing dugong has time to dive.' },
      plant: { act: 'plant', tone: 'good', caption: 'Divers plant seagrass plugs where the meadow died.' },
      clean: { act: 'clean', tone: 'good', caption: 'Mud traps on the rivers: the water clears and light reaches the seagrass again.' }
    },
    qMedia: {
      'The graph falls a little every year. Why can the dugongs not recover?': { act: 'calfswim', caption: 'A mother has just one calf every 3 to 7 years. Births are too slow to replace the deaths.' },
      'In 2022 a heatwave killed the seagrass. This is an example of…': { act: 'dieoff', caption: 'Heat burns the seagrass however many dugongs there are: density-independent.' },
      'Why did banning gill nets help so much?': { act: 'net', caption: 'Two dugongs swim into a net and drown. Nets were the biggest killer of adults.' },
      'Seagrass is the dugongs’ food. More seagrass means the meadow can support more dugongs. Seagrass sets the…': { act: 'graze', caption: 'Watch them graze: the meadow decides how many dugongs can live here.' }
    },
    win: { act: 'win', tone: 'good', tag: 'Case solved', caption: 'A green meadow and a growing herd: the dugongs of Trang are safe.' },
    lose: { act: 'lose', tone: 'bad', tag: 'Case failed', caption: 'The last dugongs of the meadow are gone.' }
  },
  island: {
    world: 'island',          // a live 3D island (js/world-island.js): the reindeer, lichen, wolves, hunters and ship act out every event and choice
    events: {},
    alerts: {
      more: {
        story: { act: 'more', caption: 'A navy ship anchors off the island with 60 more reindeer on board.' },
        after: [
          { act: 'refuse', tone: 'good', caption: 'You say no. The ship sails away. No new reindeer move in.' },
          { act: 'accept', tone: 'bad', caption: 'The 60 reindeer walk off the ship and join the herd: immigration makes the population grow faster.', dur: 7500 }
        ]
      },
      hay: {
        story: { act: 'graze', caption: 'Look at the ground: the lichen carpet is being eaten down to bare earth, and the herd keeps growing.' },
        after: [
          { act: 'cull', tone: 'good', caption: 'Hunters remove 30% of the herd. Less grazing gives the lichen a chance to grow back.', dur: 7500 },
          { act: 'hay', tone: 'bad', caption: 'Hay is dropped for two winters. The herd eats it and keeps growing: even more mouths when the hay stops.', dur: 7500 },
          { act: 'wait', tone: 'bad', caption: 'You wait. The reindeer keep eating the lichen down to bare earth.' }
        ]
      },
      winter: {
        story: { act: 'winter', caption: 'The record winter of 1963\u201364: deep snow buries what is left of the lichen. Starving reindeer collapse in the snow.', dur: 9000 }
      }
    },
    starve: { act: 'starve', caption: 'Mass starvation: the lichen is gone, and weak reindeer collapse.', dur: 7000 },
    shipout: { act: 'shipout', tone: 'good', caption: 'The herd passed 1,300: the extra reindeer walk onto the ship and are taken to the mainland.', dur: 7000 },
    planShots: {
      wolves: { act: 'wolves', tone: 'info', caption: 'A boat lands wolves on the island. The pack runs into the herd and chases the reindeer.', dur: 8000 },
      hunt: { act: 'hunt', tone: 'info', caption: 'Hunters with permits shoot a share of the herd every year.', dur: 7000 },
      fence: { act: 'fence', tone: 'good', caption: 'A fence goes up around part of the lichen. Reindeer cannot eat inside it.', dur: 6500 },
      ship: { act: 'ship', tone: 'info', caption: 'A ship stands ready: whenever the herd passes 900, the extras are taken away.', dur: 6000 }
    },
    qMedia: {
      'Look at the graph from 1944 to 1962. What shape is it?': { act: 'boom', caption: 'Calves every year, and every calf grows up to have calves: faster and faster growth.' },
      'What was the limiting factor for these reindeer?': { act: 'graze', caption: 'Watch them graze: the lichen disappears from under their hooves. Food is the limit.' },
      "The herd grew bigger than the island could feed for a long time. It went above the island's\u2026": { act: 'overshoot', caption: 'Too many reindeer for the lichen that is left: the herd is above the carrying capacity.' },
      'Why did your plan keep the lichen alive?': { act: 'lichen', caption: 'Fewer reindeer: the lichen is eaten no faster than it grows back.' },
      'Wolves catch more reindeer when the herd is crowded. Predation is a\u2026': { act: 'wolves', caption: 'The more crowded the herd, the easier the hunt: predation is density-dependent.' }
    },
    win: { act: 'win', tone: 'good', tag: 'Case solved', caption: 'A healthy herd on a green island: the reindeer stay below what the lichen can feed.' },
    lose: { act: 'lose', tone: 'bad', tag: 'Case failed', caption: 'The lichen is gone. The herd starves in the snow.' }
  },
  paddy: {
    world: 'paddy',           // a live 3D rice field (js/world-paddy.js): the snails, eggs, frogs, ducks and farmers act out every event and choice
    events: {},
    alerts: {
      neighbour: {
        story: { act: 'neighbour', caption: 'Next door, the farmer fills his sprayer with strong pesticide. The wind is blowing towards your field.', dur: 7000 },
        after: [
          { act: 'talk', tone: 'good', caption: 'You walk over and talk. He puts the sprayer down. Your frogs are safe.', captionFn: c => 'You walk over and talk. He puts the sprayer down. Your frogs' + (c.ducks ? ' and ducks are' : ' are') + ' safe.' },
          { act: 'drift', tone: 'bad', caption: 'The poison mist drifts over your field. Frogs float belly-up, and only some snails die.', captionFn: c => 'The poison mist drifts over your field. Frogs float belly-up' + (c.ducks ? ', the ducks are poisoned' : '') + ', and only some snails die.', dur: 8000 }
        ]
      },
      rain: {
        story: { act: 'storm', caption: 'Monsoon rain. The canal is rising, and it is full of floating golden apple snails.', dur: 7000 },
        after: [
          { act: 'mesh', tone: 'good', caption: 'Mesh screens on the water gate: the water comes in, the snails are stopped outside. No immigration.', dur: 7000 },
          { act: 'inflow', tone: 'bad', caption: 'The gate is open. Water pours in and carries hundreds of snails into your field: immigration.', dur: 7500 }
        ]
      },
      market: {
        story: { act: 'buyer', caption: 'A restaurant buyer arrives with baskets. Golden apple snails sell as food.' },
        after: [
          { act: 'collect', tone: 'good', caption: 'Your team collects the big adult snails into baskets. Fewer adults means fewer eggs.', dur: 7500 },
          { act: 'breed', tone: 'bad', caption: 'You skip it. The adults climb the rice stems and lay new pink egg clusters.', dur: 7000 }
        ]
      }
    },
    planShots: {
      ducks: { act: 'ducks', tone: 'good', caption: 'A flock of ducks is walked into the field. They dabble along the rows and eat the snails.', dur: 7500 },
      pick: { act: 'pick', tone: 'good', caption: 'A farmer walks the rows and crushes the pink egg clusters before they hatch.', dur: 7500 },
      spray: { act: 'spray', tone: 'bad', caption: 'Pesticide spray: many snails die, but so do the frogs, and any ducks in the field.', dur: 7500 },
      drain: { act: 'drain', tone: 'good', caption: 'Mid-crop the field is drained. Snails need water: many dry out in the mud.', dur: 7000 }
    },
    qMedia: {
      'Snails went from 2 to about 40 per square metre in 7 months. Why so fast?': { act: 'boom', caption: 'Each pink cluster hatches into dozens of baby snails, and nothing here eats them.' },
      'After month 7 the number of snails stopped rising. Why?': { act: 'bare', caption: 'The rice is eaten down to the water. No food left: the field has reached its carrying capacity.' },
      "Why does spraying pesticide fail in the long run?": { act: 'spray', caption: 'The spray kills the frogs too. With their enemies gone, the surviving snails bounce back.' },
      'Ducks eating the snails in a rice field is an example of…': { act: 'ducks', caption: 'Biological control: a living predator (ducks) keeps the pest population down.' }
    },
    harvest: { act: 'harvest', tone: 'info', tag: 'Harvest' },
    win: { act: 'win', tone: 'good', tag: 'Case solved', caption: 'A golden harvest, with the snails under control.', captionFn: c => 'A golden harvest. ' + (c.ducks ? 'Ducks and frogs keep' : 'Frogs and your plan keep') + ' the snails under control.' },
    lose: { act: 'lose', tone: 'bad', tag: 'Case failed', caption: 'The snails have eaten the rice down to the water.' }
  },
  herd: {
    world: 'herd',            // a live 3D world (js/world-herd.js): the elephants act out every event and choice
    events: {
      'Drought': { act: 'drought', caption: 'Drought. The water hole dries up and the grass turns brown. The weakest elephants stagger and collapse.', dur: 8000 },
      'Anthrax outbreak': { act: 'anthrax', caption: 'Anthrax outbreak. Elephants drinking at the water hole fall sick, stagger and die.', dur: 8000 },
      'Forest fire': { act: 'fire', caption: 'Forest fire. Most of the herd escapes, but the slowest elephants are caught by the flames and die.', dur: 8000 },
      'Flash flood': { act: 'flood', caption: 'Flash flood. The valley fills with water; the herd climbs to higher ground, but some are swept away.', dur: 8000 }
    },
    alerts: {
      raid: {
        story: { act: 'raid', caption: 'Last night: hungry elephants walked out of the forest and trampled the village rice.', fenceCaption: 'Last night: hungry elephants came to the rice field. The crop fence stopped them, and they went back to the forest.', dur: 7500 },
        after: [
          { act: 'pay', tone: 'good', caption: 'You paid the farmers for the lost rice. They replant, the village calms down, and fewer elephants get hurt.', fenceCaption: 'You paid the farmers for the damage near the fence. The village calms down, and fewer elephants get hurt.' },
          { act: 'firecrackers', tone: 'bad', caption: 'Firecrackers all night. The terrified herd stampedes back into the forest. Stressed elephants have fewer calves (watch the graph).', dur: 7500 },
          { act: 'snare', tone: 'bad', caption: 'You did nothing. Angry farmers set wire snares at the forest edge. Two elephants walk into them and die.', n: 2, flags: { raid: 3 }, dur: 8000 }
        ]
      },
      widen: {
        story: { act: 'traffic', caption: 'An elephant stops at the edge of the highway. Trucks thunder past day and night.' },
        after: [
          { act: 'protest', tone: 'good', caption: 'People protest and the plan is stopped. The road stays the same.' },
          { act: 'widen', tone: 'bad', caption: 'The highway grows to eight lanes. Even more trucks, and no elephant can cross.' }
        ]
      }
    },
    planShots: {
      corridor: { act: 'build', tone: 'good', caption: 'Builders start a forest bridge over the highway. It opens in year 4.' },
      patrol: { act: 'patrol', tone: 'good', caption: 'The ranger jeep patrols the forest edge. A poacher sees it coming and runs away.' },
      water: { act: 'water', tone: 'good', caption: 'Rangers dig out the water holes. The small forest can now feed more elephants.' },
      fence: { act: 'fence', tone: 'good', caption: 'Crop fences go up around the rice. The elephants stop at the fence.' }
    },
    qMedia: {
      'The west herd died out but the east herd survived. Why was the west herd in more danger?': { act: 'small', caption: 'Count them: a small herd. Every elephant lost is a big share of the population.' },
      'The highway stopped elephants walking between the two forests. What did it stop?': { act: 'road', caption: 'The elephant reaches the road and turns back. No immigration, no emigration.' },
      'How did the overpass help the west herd?': { act: 'immigration', caption: 'An elephant walks over the bridge from the east: immigration rescues the small herd.' },
      'A drought kills the same share of a herd, big or small. A drought is…': { act: 'drought', caption: 'The drought hits every elephant, however crowded or empty the forest is.' }
    },
    win: { act: 'win', tone: 'good', tag: 'Case solved', caption: 'The west herd is safe.', captionFn: c => c.corridor ? 'The two herds are joined again. Elephants cross the overpass in both directions.' : 'The west herd survives in its small forest, safe from poachers and angry farmers.' },
    lose: { act: 'lose', tone: 'bad', tag: 'Case failed', caption: 'The last elephants of the west forest are gone.' }
  }
};
