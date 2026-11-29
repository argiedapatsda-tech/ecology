// RANGER FILES — the 10 case files on the board. One team (3 rangers, one iPad) reserves one file.
// ready:false = shown on the board but not playable yet (built in stage 2).
window.FILES = [
  { id: 'island', code: 'CASE 01', title: 'Island of No Return', place: 'St. Matthew Island, Alaska', img: 'island', curve: 'Boom and crash', ready: true },
  { id: 'paddy', code: 'CASE 02', title: 'The Pink Egg Invasion', place: 'Suphan Buri, Thailand', img: 'apsnail', curve: 'Invasive J-curve', ready: true },
  { id: 'herd', code: 'CASE 03', title: 'The Divided Herd', place: 'Highway forest, Thailand', img: 'elecross', curve: 'Small population', ready: true },
  { id: 'dugong', code: 'CASE 04', title: 'Last Grazers of Trang', place: 'Trang sea, Thailand', img: 'turtles', curve: 'Decline and recovery', ready: true },
  { id: 'dengue', code: 'CASE 05', title: 'Rainy Season Outbreak', place: 'Bangkok, Thailand', img: 'aedes', curve: 'Density-independent boom', ready: true },
  { id: 'wolves', code: 'CASE 06', title: 'Return of the Wolves', place: 'Yellowstone, USA', img: 'sambar', curve: 'Overshoot then S-curve', ready: true },
  { id: 'lynx', code: 'CASE 07', title: 'The Hunter and the Hare', place: 'Northern Canada', img: 'frost', curve: 'Predator–prey cycle', ready: true },
  { id: 'toads', code: 'CASE 08', title: 'The Toad Army', place: 'Queensland, Australia', img: 'canetoad', curve: 'Invasive J-curve', ready: true },
  { id: 'locust', code: 'CASE 09', title: 'The Swarm', place: 'East Africa', img: 'drought', curve: 'Sudden boom and crash', ready: true },
  { id: 'starfish', code: 'CASE 10', title: 'Crown of Thorns', place: 'Great Barrier Reef, Australia', img: 'lionfish', curve: 'Outbreak eats its food', ready: true }
];
window.FILE = id => window.FILES.find(f => f.id === id);
