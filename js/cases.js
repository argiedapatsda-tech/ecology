// RANGER FILES — story, questions and display settings for each case. First option of every question is the correct one (shuffled at runtime).
window.CI = {
  island: {
    code: 'CASE 01', title: 'Island of No Return', place: 'St. Matthew Island, Alaska · 1944', level: 1,
    img: 'island', hero: 'reindeer', mainName: 'reindeer', mainUnit: 'reindeer', dot: 20, dotLabel: '1 dot = 20 reindeer',
    predName: 'wolves', foodName: 'Lichen cover',
    real: [[0, 29], [13, 1350], [19, 6000], [22, 42]],
    brief: [
      'CLASSIFIED FIELD REPORT',
      '1944. A ship drops 29 reindeer on a remote island in the Bering Sea.',
      'The island is covered in thick lichen, the reindeer\'s winter food. There are no wolves. No hunters.',
      'Then the ship leaves. Nobody comes back to check for 19 years.',
      'Your first job: watch what really happened.'
    ],
    observeNote: 'History replay · no rangers', mission: 'It is 1944 again. You have 8 ranger points. Keep the island healthy until 1974.',
    afterHistory: 'In real life only 42 reindeer were left in 1966, and only one of them was male. The herd died out completely by the 1980s.',
    observeQs: [
      { q: 'Look at the graph from 1944 to 1962. What shape is it?', opts: ['A J-shaped curve', 'An S-shaped curve that levels off', 'A flat line that never changes', 'A curve that falls from the start'],
        why: 'Lots of lichen and no predators: the herd grew faster and faster. That is exponential growth, a J-curve.' },
      { q: 'What was the limiting factor for these reindeer?', opts: ['Food (lichen)', 'Wolves hunting them', 'Hunters with rifles', 'Too much sunlight in summer'],
        why: 'There were no predators and no hunters. The only thing that could stop the herd was food. When the lichen ran out, they starved.' },
      { q: 'The herd grew bigger than the island could feed for a long time. It went above the island\'s…', opts: ['Carrying capacity', 'Birth rate', 'Survivorship curve', 'Immigration rate'],
        why: 'Carrying capacity (K) is the biggest population the environment can support long-term. The herd overshot K, ate the lichen, then crashed.' }
    ],
    debriefQs: [
      { q: 'Why did your plan keep the lichen alive?', opts: ['Fewer reindeer ate less lichen', 'The reindeer learned to eat much less each year', 'Lichen grows faster when reindeer step on it', 'Wolves eat the lichen and keep it short and healthy'],
        why: 'Keeping the herd below the carrying capacity means the lichen is eaten no faster than it grows back.' },
      { q: 'Wolves catch more reindeer when the herd is crowded. Predation is a…', opts: ['Density-dependent factor', 'Density-independent factor', 'Type of immigration', 'Kind of abiotic factor'],
        why: 'Its effect gets stronger as the population gets denser, so it is density-dependent, like food shortage and disease.' }
    ],
    hints: ['Your herd ended too small or too big. Too many wolves or hunters wipe it out; too few and it keeps exploding.', 'The reindeer ate too much lichen. Keep the herd smaller, and start early.', 'The herd overshot the carrying capacity and starved. Slow the growth before food runs out.'],
    answer: { ship: 1, hunt: 2 }, answerTxt: 'Ship the extras away above 1,300 + hunting permits at 10% (6 points). Shipping alone is not enough: hunting keeps the herd below what the island can feed.',
    photos: { more: 'reindeer', hay: 'lichen', winter: 'frost' },
    reporter: ['Show the class the grey line (history) and your line. What is different?', 'Which of your moves kept the herd near the carrying capacity?', 'What happened when the record winter came?']
  },
  paddy: {
    code: 'CASE 02', title: 'The Pink Egg Invasion', place: 'Suphan Buri, Thailand · rice farm', level: 2,
    img: 'apsnail', hero: 'snail_eggs', mainName: 'snails', mainUnit: 'snails / m²', dot: 0.17, dotLabel: '1 dot ≈ a group of snails',
    predName: 'frogs', foodName: 'Rice crop',
    brief: [
      'URGENT CALL FROM A FARMER',
      'Golden apple snails were brought to Thailand in the 1980s to sell as food. Some escaped into the canals.',
      'They have almost no natural enemies here. One female lays hundreds of bright pink eggs.',
      'A farmer has just planted three crops of rice this year. Small snails are already in the water.',
      'Watch what happens if nobody helps.'
    ],
    observeNote: 'What happens with no help', mission: 'Save the rice. You have 8 ranger points for 3 crops (12 months). Keep the frogs alive too.',
    afterHistory: 'The farmer lost almost everything. In Thailand, golden apple snails damage hundreds of thousands of hectares of rice every year.',
    observeQs: [
      { q: 'Snails went from 2 to about 40 per square metre in 7 months. Why so fast?', opts: ['No natural enemies here, lots of food', 'Snails are always fast-growing everywhere', 'The farmer added snails every month', 'Rice plants produce baby snails'],
        why: 'The snails came from South America. In Thai fields they have few predators and plenty of young rice, so at first nothing slows them down.' },
      { q: 'After month 7 the number of snails stopped rising. Why?', opts: ['The rice was gone, so food ran out', 'All the snails swam away to a new river', 'Cold weather in Thailand froze the field', 'The snails reached the age where they stop eating'],
        why: 'The field reached its carrying capacity for snails. With the rice eaten, there was no food for more snails.' }
    ],
    debriefQs: [
      { q: 'Why does spraying pesticide fail in the long run?', opts: ['It also kills the snails\' natural enemies', 'Snails are attracted to the smell of pesticide', 'Pesticide makes the rice plants grow much slower', 'Pesticide only works during the cold dry season'],
        why: 'Pesticide kills frogs (and poisons ducks), and frogs eat young snails. With their enemies gone, the surviving snails bounce back even faster.' },
      { q: 'Ducks eating the snails in a rice field is an example of…', opts: ['Biological control', 'Interspecific competition', 'Immigration', 'Mutualism between two species'],
        why: 'Using a living predator to control a pest population. Thai farmers really do walk duck flocks through their fields.' }
    ],
    hints: ['The snails ate too much rice. Use something that works every month, not just once.', 'Your frogs died. What kills frogs as well as snails?', 'Snails were still breeding at the end. Try combining two methods.'],
    answer: { ducks: 1, pick: 1 }, answerTxt: 'One duck flock + hand-pick eggs once a week (4 points), and put mesh on the water gates.',
    photos: { neighbour: 'spray', rain: 'monsoon', market: 'apsnail' },
    reporter: ['Compare the grey line (no help) and your line. What did your team change?', 'Did you try pesticide? What happened to the frogs?', 'Which of your controls were density-dependent?']
  },
  herd: {
    code: 'CASE 03', title: 'The Divided Herd', place: 'Forest near a new highway, Thailand · 2025', level: 3,
    img: 'elecross', hero: 'asianele', mainName: 'elephants', mainUnit: 'west herd', dot: 1, dotLabel: '1 dot = 1 elephant',
    predName: 'east herd', foodName: 'Food in west forest',
    brief: [
      'RANGER STATION ALERT',
      'A new highway has cut a forest in two. 46 wild elephants are on the east side.',
      'Only 14 are trapped on the small west side. They cannot cross the road safely.',
      'Poachers, angry farmers, drought and disease. Every year is a risk.',
      'First, see what happens in 30 years with no rangers.'
    ],
    observeNote: 'Simulation · no rangers', mission: 'Keep the west herd alive until 2055. You have 7 ranger points.',
    afterHistory: 'The west herd was lost. The forest is still there, but there are no elephants in it.',
    observeQs: [
      { q: 'The west herd died out but the east herd survived. Why was the west herd in more danger?', opts: ['It was small, so each loss hurt more', 'Elephants in the west were older', 'The west side had more sunlight', 'East elephants were a different species'],
        why: 'Small populations are fragile. A disaster that kills 3 elephants is a catastrophe for 14, but much less serious for 46.' },
      { q: 'The highway stopped elephants walking between the two forests. What did it stop?', opts: ['Immigration and emigration', 'Births and deaths', 'Predation and competition', 'Photosynthesis in the forest'],
        why: 'Population size changes by births, deaths, immigration (moving in) and emigration (moving out). The road blocked the last two.' }
    ],
    debriefQs: [
      { q: 'How did the overpass help the west herd?', opts: ['New elephants could move in from the east', 'It gave the elephants more sunlight', 'Elephants used it to hide from the rain', 'It made the forest on the west side bigger'],
        why: 'Immigration rescued the small herd: new animals and new genes. Thailand has built forest bridges like this over Highway 304 near Khao Yai.' },
      { q: 'A drought kills the same share of a herd, big or small. A drought is…', opts: ['Density-independent', 'Density-dependent', 'A living (biotic) factor', 'A carrying capacity'],
        why: 'Weather disasters do not depend on how crowded the population is. That is why they are so dangerous for small populations.' }
    ],
    hints: ['The west herd is small and alone. How could new elephants reach it?', 'Elephants are dying every year on both sides. What is killing them that rangers could stop?'],
    answer: { corridor: 1, patrol: 1, fence: 1 }, answerTxt: 'Overpass + ranger patrols + crop fences (7 points). Even then, bad luck can still hit a small herd.',
    photos: { raid: 'paddy', widen: 'road' },
    reporter: ['Show the grey line (no rangers) and your line. When did they split apart?', 'Which choice made the biggest difference? Why?', 'Did a disaster hit you? Was it density-dependent or independent?']
  }
};
