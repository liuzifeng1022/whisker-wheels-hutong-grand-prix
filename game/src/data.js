// Whisker Wheels — original drivers, tracks and items. All names, art and
// numbers are invented for this game; nothing is borrowed from any other racer.
'use strict';

const DRIVERS = [
  { id: 'miso',    name: 'Miso',    zh: '味噌', tag: 'Orange tabby. Drives like the dinner bell just rang.',
    fur: '#f59a3c', furDark: '#c96a1e', belly: '#ffe3c2', kart: '#e64533', accent: '#ffd166',
    speed: .78, accel: .82, grip: .70 },
  { id: 'mochi',   name: 'Mochi',   zh: '麻薯', tag: 'Round, calm, impossible to rattle. Corners like a dumpling on rails.',
    fur: '#f4ead8', furDark: '#cbb894', belly: '#fffaf0', kart: '#2ea8a0', accent: '#b8f1e8',
    speed: .68, accel: .74, grip: .95 },
  { id: 'pepper',  name: 'Pepper',  zh: '胡椒', tag: 'Black cat, midnight paint job. Fastest whiskers in the alley.',
    fur: '#3a3f52', furDark: '#232635', belly: '#8d94ad', kart: '#7b4fd3', accent: '#d8c2ff',
    speed: .96, accel: .66, grip: .62 },
  { id: 'pudding', name: 'Pudding', zh: '布丁', tag: 'Cream-and-caramel sprinter. Launches off the grid like toast.',
    fur: '#e8b06a', furDark: '#b97c35', belly: '#fff0d6', kart: '#ffb020', accent: '#fff3c4',
    speed: .72, accel: .97, grip: .72 },
  { id: 'biscuit', name: 'Biscuit', zh: '饼干', tag: 'Sturdy brown tabby. Bumps are just suggestions to Biscuit.',
    fur: '#a9744f', furDark: '#7c4f30', belly: '#e8cdb2', kart: '#3f7f4f', accent: '#cdeac0',
    speed: .80, accel: .72, grip: .84 },
  { id: 'tofu',    name: 'Tofu',    zh: '豆腐', tag: 'Snow-white and eerily smooth. Drifts in complete silence.',
    fur: '#f7f7f5', furDark: '#cfd4dc', belly: '#ffffff', kart: '#3d7bd6', accent: '#cfe6ff',
    speed: .86, accel: .80, grip: .88 },
];
// Two extra rivals who only ever race as opponents, so the grid is always 8.
const RIVALS = [
  { id: 'noodle',   name: 'Noodle',   zh: '面条', fur: '#d9c39a', furDark: '#a98d5f', belly: '#f7ecd4', kart: '#d6538a', accent: '#ffd3e6', speed: .82, accel: .78, grip: .76 },
  { id: 'dumpling', name: 'Dumpling', zh: '饺子', fur: '#c9b8a6', furDark: '#97826c', belly: '#f3e9dc', kart: '#e07b2a', accent: '#ffe0b8', speed: .76, accel: .86, grip: .80 },
];
const ALL_DRIVERS = DRIVERS.concat(RIVALS);

const TRACKS = [
  {
    id: 'hutong', name: 'Hutong Lantern Loop', zh: '胡同灯笼环线',
    tag: 'Dusk lanes, red lanterns, one sneaky chicane.',
    difficulty: '★☆☆ Friendly', decor: 'hutong',
    points: [[420,1420],[900,1560],[1500,1500],[2050,1580],[2420,1300],[2280,980],[2480,640],
             [2100,380],[1560,470],[1180,300],[760,430],[430,700],[620,1020],[380,1180]],
    palette: { ground: '#2e5d4b', groundPatch: '#35705a', groundPatch2: '#274f3f',
               asphalt: '#4a4f63', asphaltEdge: '#f3ead2', kerbA: '#d64541', kerbB: '#f7f2e2',
               roof: '#5a6274', roofDark: '#454c5e', tree: '#3f8f5f', treeDark: '#2f7049',
               lantern: '#ff5a3c', glow: 'rgba(255,150,60,.55)', sky: '#1d2a4a' },
  },
  {
    id: 'canal', name: 'Canal Moon Circuit', zh: '运河月光赛道',
    tag: 'Moonlit sweepers beside the water.',
    difficulty: '★★☆ Flowing', decor: 'canal',
    points: [[380,1000],[700,560],[1250,420],[1800,560],[2280,420],[2520,820],[2150,1150],
             [2350,1520],[1800,1720],[1250,1520],[760,1680],[420,1400]],
    palette: { ground: '#274b63', groundPatch: '#2e5875', groundPatch2: '#203f54',
               asphalt: '#3f4666', asphaltEdge: '#dceaff', kerbA: '#3d7bd6', kerbB: '#eef4ff',
               roof: '#4c5a75', roofDark: '#3a465e', tree: '#357a6b', treeDark: '#285e52',
               lantern: '#ffd166', glow: 'rgba(255,210,110,.5)', sky: '#141f3d' },
  },
  {
    id: 'rooftop', name: 'Rooftop Market Dash', zh: '屋顶市集冲刺',
    tag: 'Tight, twisty sunset rooftops.',
    difficulty: '★★★ Spicy', decor: 'market',
    points: [[500,1600],[1050,1650],[1450,1300],[1150,980],[1500,700],[2050,760],[2400,450],
             [1950,280],[1350,380],[900,240],[520,520],[820,860],[480,1150]],
    palette: { ground: '#5d4356', groundPatch: '#6b4f63', groundPatch2: '#4e3849',
               asphalt: '#54455e', asphaltEdge: '#ffe9d2', kerbA: '#ff8c42', kerbB: '#fff3e2',
               roof: '#7a5468', roofDark: '#5f4052', tree: '#5f8f4f', treeDark: '#4a7340',
               lantern: '#ff7a9e', glow: 'rgba(255,140,160,.5)', sky: '#2c2140' },
  },
];

// Items you pick up from the glowing paw boxes. Weighted by position: racers
// at the back draw stronger help, the leader mostly draws defence.
const ITEMS = {
  chili:  { name: 'Turbo Chili',  zh: '辣椒涡轮', color: '#e64533', blurb: 'Boost!' },
  catnip: { name: 'Moon Catnip',  zh: '月光猫薄荷', color: '#57b96a', blurb: 'Boost + untouchable' },
  bubble: { name: 'Bubble Shield', zh: '泡泡护盾', color: '#57b6e6', blurb: 'Blocks one hit' },
  yarn:   { name: 'Yarn Snare',   zh: '毛线陷阱', color: '#d6538a', blurb: 'Drop it behind you' },
};
const ITEM_KEYS = Object.keys(ITEMS);

const RACE = {
  laps: 3,
  racers: 8,
  trackHalfWidth: 96,
  worldW: 2900,
  worldH: 2050,
};
