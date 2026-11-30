// RANGER FILES — FIELD INTEL: everything in each case area that can affect the plan.
// Shown on the mission card (before planning) and behind the "Field intel" button on the plan screen.
// Rule (teacher, 2026-11-30): nothing may happen in a run that the team was not told could happen.
// `ids` = the alert / event ids in engine.js / engine2.js that the line warns about (checked by _tools/check_intel.js).
window.INTEL = {
  island: [
    { t: 'The navy ship that brought the reindeer can come back, and its captain may offer to drop more reindeer on the island.', ids: ['more'] },
    { t: 'Lichen grows back very slowly. Once it is eaten down, it takes many years to recover.', ids: ['hay'] },
    { t: 'The Bering Sea has some of the worst winter storms on Earth. A record winter with deep snow can come.', ids: ['winter'] },
    { t: 'There are no wolves and no hunters on the island unless you bring them.' }
  ],
  paddy: [
    { t: 'Your neighbour farms the field right next to yours and sometimes sprays strong pesticide. The wind can carry it onto your field.', ids: ['neighbour'] },
    { t: 'The canal beside your field is full of snails. When monsoon rain comes, canal water flows into the field.', ids: ['rain'] },
    { t: 'Markets and restaurants buy golden apple snails to cook.', ids: ['market'] },
    { t: 'Frogs live in the paddy and eat young snails. Pesticide kills frogs too.' }
  ],
  herd: [
    { t: 'A village rice field lies next to the small west forest. Hungry elephants raid crops, and angry farmers may want them gone.', ids: ['raid'] },
    { t: 'The government has plans to make the highway wider, with more trucks at night.', ids: ['widen'] },
    { t: 'Poachers set snares and traps in the forest.' },
    { t: 'In any year, a drought, an anthrax outbreak, a forest fire or a flash flood can hit both herds.', ids: ['Drought', 'Anthrax outbreak', 'Forest fire', 'Flash flood'] }
  ],
  dugong: [
    { t: 'Fishing boats with gill nets and fast speedboats use the bay every day.' },
    { t: 'Heatwaves together with very low tides can leave the shallow seagrass dry in the hot sun.', ids: ['dieoff'] },
    { t: 'Baby dugongs sometimes lose their mothers and end up stranded on the beach.', ids: ['calf'] },
    { t: 'The government is thinking about a deep-sea port. It would need a shipping channel dug through the bay.', ids: ['port'] },
    { t: 'Mud from farms and building sites washes into the sea when it rains.' }
  ],
  dengue: [
    { t: 'There is a big pile of old tyres behind the temple. Tyres hold rainwater.', ids: ['tyres'] },
    { t: 'The rainy season brings tropical storms and heavy rain that fills every container.', ids: ['flood'] },
    { t: 'A fogging truck drives through the soi. Many neighbours believe the smoke alone keeps them safe.', ids: ['fogask'] },
    { t: 'Every house has water jars, flower pots and plant saucers.' }
  ],
  wolves: [
    { t: 'Cattle ranches lie just outside the park border. Wolves that leave the park may attack cattle, and ranchers are allowed to shoot wolves on their land.', ids: ['ranchers'] },
    { t: 'Yellowstone winters can be extremely hard, with deep snow that makes it hard for elk to find food.', ids: ['winter'] },
    { t: 'Hunters may hunt elk only outside the park.' }
  ],
  lynx: [
    { t: 'The fur trading company wants as many pelts as it can sell. When fur is fashionable in Europe, it asks for more.', ids: ['traders'] },
    { t: 'Long dry summers can bring forest fires.', ids: ['fire'] },
    { t: 'Hare numbers rise and crash about every 10 years even without people.' }
  ],
  toads: [
    { t: 'Children like to catch toads and may carry them to other towns as pets.', ids: ['pets'] },
    { t: 'Cyclones from the ocean can bring months of rain in a few weeks, filling every ditch and pond.', ids: ['wet'] },
    { t: 'Quolls hunt at night and will try to eat any toad they find.' }
  ],
  locust: [
    { t: 'The country next door has no spray teams of its own. Locust swarms do not stop at borders.', ids: ['neighbour'] },
    { t: 'A rare cyclone can bring heavy rain to the desert.', ids: ['cyclone'] },
    { t: 'Bees live near the farms and pollinate the crops.' }
  ],
  starfish: [
    { t: 'Sugarcane farms along the coast spread fertiliser before the wet season. Rain washes it to the reef.', ids: ['farm'] },
    { t: 'Marine heatwaves can heat the sea and make coral bleach.', ids: ['bleach'] },
    { t: 'Fishers catch the big fish, and people collect giant triton shells to sell.' }
  ]
};
