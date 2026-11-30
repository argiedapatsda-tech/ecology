// RANGER FILES — stories, questions and display settings for CASES 04-10. First option of every question is the correct one (shuffled at runtime).
Object.assign(window.CI, {
  dugong: {
    code: 'CASE 04', title: 'Last Grazers of Trang', place: 'Trang sea, Thailand · 2019', level: 2,
    img: 'dugong', hero: 'dugong', mainName: 'dugongs', mainUnit: 'dugongs', dot: 1, dotLabel: '', foodName: 'Seagrass cover',
    brief: ['MARINE RANGER ALERT', 'The seagrass meadows of Trang feed the largest dugong herd in Thailand: about 180 animals.', 'A dugong has one calf every 3 to 7 years. If adults die faster than that, the herd cannot recover.', 'Fishing nets drown them. Fast boats hit them. Mud from the land kills their seagrass.', 'First, see what happens in 20 years if nobody acts.'],
    observeNote: 'Simulation · no rangers', mission: 'Save the herd until 2039. You have 7 ranger points.',
    afterHistory: 'The herd crashed to fewer than 20 dugongs. Thailand really did lose dozens of dugongs in a few years after 2019, many tangled in nets or starving when the seagrass died.',
    observeQs: [
      { q: 'The graph falls a little every year. Why can the dugongs not recover?', opts: ['They have very few young, so births cannot replace deaths', 'Dugongs stop eating when they get old', 'Sharks eat all the baby dugongs', 'Dugongs move away to cold seas'], why: 'Dugongs breed very slowly (about one calf every 3 to 7 years). When deaths are even a little higher than births, the population declines year after year.' },
      { q: 'In 2022 a heatwave killed the seagrass. This is an example of…', opts: ['A density-independent factor', 'A density-dependent factor', 'Immigration', 'Mutualism'], why: 'Heat kills seagrass whether there are many dugongs or few. Weather disasters are density-independent.' }
    ],
    debriefQs: [
      { q: 'Why did banning gill nets help so much?', opts: ['It removed the biggest cause of adult deaths', 'It made the dugongs have twins', 'Nets feed the seagrass', 'Dugongs eat fish from the nets'], why: 'For a slow breeder, protecting adults matters most. Every adult saved can still have calves.' },
      { q: 'Seagrass is the dugongs’ food. More seagrass means the meadow can support more dugongs. Seagrass sets the…', opts: ['Carrying capacity', 'Birth rate of fish', 'Emigration rate', 'Survivorship curve'], why: 'The carrying capacity is the largest population the habitat can feed long-term.' }
    ],
    hints: ['Too many adults are dying. Find the biggest killer and stop it first.', 'The seagrass is dying. What is shading it, and can you replant?'],
    answer: { nets: 1, plant: 1, clean: 1 }, answerTxt: 'Ban gill nets + replant seagrass + stop mud run-off (7 points). Then fight the port.',
    photos: {}, reporter: ['Show the grey line and your line. Why is a slow breeder so easy to lose?', 'Which threat did you stop first, and why?', 'Was the seagrass die-off density-dependent or independent?']
  },
  dengue: {
    code: 'CASE 05', title: 'Rainy Season Outbreak', place: 'Bangkok, Thailand · one year', level: 1,
    img: 'aedes', hero: 'aedes', mainName: 'mosquitoes', mainUnit: 'mosquito index', dot: 1, dotLabel: '', foodName: 'Standing water',
    brief: ['PUBLIC HEALTH ALERT', 'Dengue fever is spread by the Aedes mosquito. It breeds in clean, still water: jars, tyres, flower pots, old cans.', 'Its eggs stick to the wall of a container and can survive dry for months. When rain fills it, they hatch.', 'Every rainy season, dengue cases explode in Bangkok.', 'Watch one year in a neighbourhood that does nothing.'],
    observeNote: 'One year · no action', mission: 'Keep dengue cases below 400 this year. You have 7 points.',
    afterHistory: 'The mosquitoes exploded when the rains came in May and peaked in September and October. Thousands of people caught dengue.',
    observeQs: [
      { q: 'The mosquitoes stayed low until May, then exploded. What changed?', opts: ['The rain filled containers with breeding water', 'The mosquitoes moved to the city from the sea', 'Mosquitoes only lay eggs on their birthday', 'People bought more mosquito nets'], why: 'Rain creates breeding sites. More water means more larvae survive: the population follows the rain.' },
      { q: 'Rain makes mosquitoes grow whether there are many or few already. Rain is…', opts: ['A density-independent factor', 'A density-dependent factor', 'A predator', 'Emigration'], why: 'Weather affects a population no matter how crowded it is. That is density-independent.' }
    ],
    debriefQs: [
      { q: 'Why does fogging smoke alone not stop dengue?', opts: ['It kills flying adults but not the larvae in the water', 'Mosquitoes like the smell of smoke', 'Smoke helps the eggs hatch', 'Fogging only works in winter'], why: 'New adults keep hatching from the water every week. You must remove the water or the larvae.' },
      { q: 'Guppy fish eating mosquito larvae in a water jar is…', opts: ['Biological control', 'Interspecific competition', 'Immigration', 'Commensalism'], why: 'A living predator keeps the pest population down.' }
    ],
    hints: ['Too many people got sick. Stop the larvae in the water, not only the adults.', 'Mosquitoes were still breeding at the end of the year. Keep emptying containers.'],
    answer: { empty: 1, fish: 1, sand: 1 }, answerTxt: 'Empty containers every 2 weeks + guppy fish + larvicide sand (6 points). Clear the tyres and keep people emptying jars.',
    photos: {}, reporter: ['How did the rain change the graph?', 'Which of your moves killed larvae and which killed adults?', 'Why was the tyre pile so dangerous?']
  },
  wolves: {
    code: 'CASE 06', title: 'Return of the Wolves', place: 'Yellowstone National Park, USA · 1995', level: 3,
    img: 'elk', hero: 'elk', mainName: 'elk', mainUnit: 'elk', dot: 100, dotLabel: '', foodName: 'River willows', predName: 'wolves',
    brief: ['PARK RANGER REPORT', 'All the wolves in Yellowstone were killed by 1926. Without a predator, the elk multiplied.', 'Today 19,000 elk eat the young willow and aspen trees along the rivers. Beavers and songbirds are disappearing.', 'In 1995 scientists want to bring wolves back from Canada.', 'First, watch 30 more years with no wolves.'],
    observeNote: 'Simulation · no wolves', mission: 'Bring back balance by 2025. You have 7 points.',
    afterHistory: 'Without wolves the elk stayed at about 13,000 and kept eating the river willows. The willows never recovered.',
    observeQs: [
      { q: 'Without wolves, what controlled the elk population?', opts: ['Only food and winter starvation', 'Wolves from Canada', 'Bears ate most of them', 'Nothing: they kept growing forever'], why: 'With no predator, the elk grew until food (and hard winters) stopped them, and they damaged their food plants.' },
      { q: 'The elk population levelled off at about 13,000. This level is the…', opts: ['Carrying capacity', 'Birth rate', 'Immigration rate', 'Age pyramid'], why: 'The population levels off when the habitat cannot support more: the carrying capacity.' }
    ],
    debriefQs: [
      { q: 'How did the wolves help the willows grow back?', opts: ['Fewer elk, and elk avoid open riverbanks where wolves hunt', 'Wolves plant willow seeds', 'Wolves eat the beavers that cut willows', 'Wolves make it rain more'], why: 'Predators change both the number and the behaviour of their prey. This chain of effects is called a trophic cascade.' },
      { q: 'Wolves catch more elk when elk are crowded. Predation is…', opts: ['Density-dependent', 'Density-independent', 'An abiotic factor', 'Immigration'], why: 'Its effect gets stronger as the population gets denser.' }
    ],
    hints: ['The elk number is wrong. Too many wolves or hunters can crash the elk; too few let them stay too high.', 'The willows are still eaten. Bring in a predator and protect the riverbanks.', 'Not enough wolves survived. What happened to them outside the park?'],
    answer: { packs: 2, hunt: 1, fence: 1 }, answerTxt: '2 wolf packs + light hunting + fence the river willows (7 points). Pay the ranchers so they do not shoot the wolves.',
    photos: {}, reporter: ['Show the grey line and your line. What did the wolves change?', 'Explain the trophic cascade: wolves → elk → willows.', 'Why did you pay the ranchers?']
  },
  lynx: {
    code: 'CASE 07', title: 'The Hunter and the Hare', place: 'Northern Canada · 1900–1940', level: 3,
    img: 'lynx', hero: 'hare', mainName: 'hares', mainUnit: 'million hares', dot: 1, dotLabel: '', foodName: 'Lynx (thousands)', predName: 'lynx',
    brief: ['FUR TRADE RECORDS', 'For 200 years the Hudson’s Bay Company counted every lynx and hare pelt it bought.', 'The numbers go up and down like waves, about every 10 years.', 'Lynx eat snowshoe hares. When hares are many, lynx have many kittens. When lynx are many, hares crash.', 'Watch 40 years of the natural cycle with very light trapping.'],
    observeNote: 'History · light trapping', mission: 'The traders want lynx fur, but the lynx must survive until 1940. Set the rules.',
    afterHistory: 'The hares and the lynx rose and fell again and again. Each lynx peak came a year or two after a hare peak.',
    observeQs: [
      { q: 'Look at the hare line. What pattern does it make?', opts: ['A cycle that rises and falls again and again', 'A J-curve that keeps rising', 'An S-curve that stays level', 'A straight line'], why: 'Predator and prey populations often cycle. The Canadian lynx–hare cycle is about 10 years long.' },
      { q: 'Why does the lynx peak come AFTER the hare peak?', opts: ['Lynx need many hares to raise many kittens first', 'Lynx sleep through the hare peak', 'Hares eat lynx kittens', 'Lynx migrate from Europe'], why: 'Plenty of prey leads to more predator births a little later. Then the many predators eat the hares down.' }
    ],
    debriefQs: [
      { q: 'With no trapping limit, the lynx died out. What happened to the hares then?', opts: ['They grew to the limit of their food', 'They died out too', 'They turned into lynx', 'They stayed exactly the same'], why: 'Without their predator, the hares were limited only by food: their carrying capacity.' },
      { q: 'Protected forest refuges helped the hares hide. This reduced…', opts: ['Predation', 'Immigration', 'The birth rate of hares', 'Photosynthesis'], why: 'Hiding places lower the number of prey each predator can catch.' }
    ],
    hints: ['The lynx died out. Trapping took too many predators.', 'The traders got too few pelts. A small quota is safe for the lynx but earns too little.', 'The hares crashed too far.'],
    answer: { quota: 2, refuge: 1, closed: 1 }, answerTxt: 'Medium quota + 10% refuges + close trapping when lynx are few (6 points). A large quota kills too many lynx; a small one gives the traders too few pelts. Keep the quota when fur prices rise.',
    photos: {}, reporter: ['Point to a hare peak and the lynx peak after it. Why the delay?', 'What would happen with no trapping rules?', 'Is predation density-dependent?']
  },
  toads: {
    code: 'CASE 08', title: 'The Toad Army', place: 'Queensland, Australia · 1935', level: 2,
    img: 'canetoad', hero: 'canetoad', mainName: 'cane toads', mainUnit: 'toads in the valley', dot: 1, dotLabel: '', foodName: 'Quolls surviving',
    brief: ['BIOSECURITY ALERT', '1935: farmers release 102 cane toads from South America to eat beetles in the sugarcane.', 'The toads ignore the beetles. They eat almost anything, and they have no enemies here.', 'Their skin is poisonous. Native quolls, snakes and lizards that eat a toad die.', 'Watch 20 years in one valley with no action.'],
    observeNote: 'Simulation · no action', mission: 'Protect the quolls and hold the toads down until 1955. You have 7 points.',
    afterHistory: 'The toads went from 102 to over 300,000 in the valley, and almost every quoll died from eating them. Today cane toads cover more than a million square kilometres of Australia.',
    observeQs: [
      { q: 'Look at the toad line from 1935 to 1945. What shape is it?', opts: ['A J-curve', 'An S-curve', 'A falling line', 'A cycle'], why: 'With no enemies and lots of food and water, the toads grew exponentially.' },
      { q: 'Why did the quolls disappear?', opts: ['They ate the poisonous toads and died', 'The toads ate all the quolls', 'Quolls moved away to the cities', 'The farmers hunted them'], why: 'The toads are toxic. A native predator that has never met them does not know to avoid them.' }
    ],
    debriefQs: [
      { q: 'Why did fencing the breeding ponds work so well?', opts: ['Toads need water to lay eggs, so it lowered the carrying capacity', 'Fences are poisonous to toads', 'Quolls live inside the fences', 'It stopped the toads from eating'], why: 'Fewer places to breed means the valley can support fewer toads.' },
      { q: 'Teaching quolls not to eat toads changed which factor?', opts: ['Deaths in the quoll population', 'Births in the toad population', 'Immigration of toads', 'The rainfall'], why: 'Quolls that learn to avoid toads no longer die from the poison.' }
    ],
    hints: ['The quolls died. They need to learn to avoid toads.', 'Too many toads. Attack where they breed, not only the adults.'],
    answer: { ponds: 1, teach: 1, bust: 1 }, answerTxt: 'Fence ponds + teach quolls + monthly toad-busting (6 points); tadpole traps can replace the toad-busting. Stop children moving toads.',
    photos: {}, reporter: ['Why did the toad population explode?', 'Which move protected the quolls?', 'Why is it so hard to remove an invasive species once it spreads?']
  },
  locust: {
    code: 'CASE 09', title: 'The Swarm', place: 'East Africa · 2019–2020', level: 2,
    img: 'locustswarm', hero: 'locustswarm', mainName: 'locusts', mainUnit: 'swarm index', dot: 1, dotLabel: '', foodName: 'Farm crops',
    brief: ['FOOD SECURITY ALERT', 'Desert locusts live alone and harmless in dry years.', 'After heavy rain, the desert turns green. Locusts breed fast, crowd together, change colour and form swarms.', 'A swarm of one square kilometre eats as much food in a day as 35,000 people.', 'Watch one year with no control.'],
    observeNote: 'One year · no control', mission: 'Save the harvest. You have 8 points.',
    afterHistory: 'The rains made the locusts boom. Swarms ate most of the crops, then crashed when the food and green plants ran out. In 2020 this really happened across East Africa.',
    observeQs: [
      { q: 'What started the locust boom?', opts: ['Heavy rain made the desert green', 'Farmers fed the locusts', 'Birds carried locusts in', 'Snow in the mountains'], why: 'Rain means green plants and moist sand to lay eggs: breeding explodes.' },
      { q: 'At the end of the year the swarm shrank. Why?', opts: ['The crops and green plants were eaten and dried up', 'The locusts learned to stop eating', 'It rained every day', 'The farmers moved away'], why: 'The swarm ran out of food: it overshot its carrying capacity and crashed.' }
    ],
    debriefQs: [
      { q: 'Why is spraying hopper bands early better than chasing flying swarms?', opts: ['Young wingless hoppers are on the ground and easy to reach', 'Hoppers are bigger than adults', 'Flying locusts are harmless', 'Hoppers live in the sea'], why: 'Stopping the population while it is small and slow is far cheaper and safer.' },
      { q: 'A swarm flying in from the neighbouring country is…', opts: ['Immigration', 'Emigration', 'Natality', 'Mortality'], why: 'Individuals moving INTO a population is immigration.' }
    ],
    hints: ['The crops were eaten. Act early, while the locusts are hoppers.', 'The swarm was still big at the end. Use something that keeps killing locusts over time.'],
    answer: { scout: 1, ground: 2, fungus: 1 }, answerTxt: 'Scouts + 2 ground teams + locust fungus (8 points). Help the neighbour stop their hoppers.',
    photos: {}, reporter: ['When was the best time to stop the locusts?', 'Which factor started the boom? Density-dependent or independent?', 'Why did you help the neighbouring country?']
  },
  starfish: {
    code: 'CASE 10', title: 'Crown of Thorns', place: 'Great Barrier Reef, Australia · 2010', level: 3,
    img: 'cots', hero: 'cots', mainName: 'starfish', mainUnit: 'starfish / hectare', dot: 1, dotLabel: '', foodName: 'Coral cover',
    brief: ['REEF ALERT', 'The crown-of-thorns starfish eats living coral. One adult can eat a dinner-plate of coral every day.', 'Normally there are few. But when farm fertiliser washes into the sea, plankton blooms and millions of starfish larvae survive.', 'An outbreak can strip a reef in a few years.', 'Watch 15 years on this reef with no action.'],
    observeNote: 'Simulation · no action', mission: 'Keep the reef alive until 2025. You have 7 points.',
    afterHistory: 'The starfish exploded and ate most of the coral. Then, with no food left, the starfish crashed too. The reef was left as dead rubble.',
    observeQs: [
      { q: 'The starfish boomed, then crashed. Why did they crash?', opts: ['They ate almost all the coral, their food', 'Sharks ate them', 'The water became too cold', 'Divers removed them'], why: 'The outbreak overshot its food supply. A population that destroys its food crashes.' },
      { q: 'The marine heatwave bleached corals whether starfish were many or few. Heat is…', opts: ['A density-independent factor', 'A density-dependent factor', 'A predator', 'Immigration'], why: 'Weather and temperature act regardless of population density.' }
    ],
    debriefQs: [
      { q: 'Why did cutting farm run-off reduce the starfish?', opts: ['Less fertiliser means less plankton for the larvae to eat', 'Fertiliser is food for adult starfish', 'Farmers collected the starfish', 'It made the water colder'], why: 'Starfish larvae feed on plankton. Fertiliser feeds plankton blooms, so more larvae survive.' },
      { q: 'Protecting fish and tritons that eat young starfish is…', opts: ['Biological control', 'Competition', 'Emigration', 'Mutualism'], why: 'Natural predators help keep the pest population down.' }
    ],
    hints: ['The coral was eaten. Stop the starfish while there are few, and cut what feeds their larvae.', 'Starfish were still too many at the end. Keep the divers working.'],
    answer: { divers: 2, runoff: 1 }, answerTxt: 'Two diver boats + cut farm run-off (7 points). Predator protection is good but too slow on its own. Pay the farmers.',
    photos: {}, reporter: ['Why did the starfish crash in the history?', 'Which move attacked the cause, not just the starfish?', 'What did the heatwave do?']
  }
});
