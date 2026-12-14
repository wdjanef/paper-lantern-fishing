// Paper Lantern Night Fishing — static data: species, spots, baits,
// upgrades, weather, day phases and the three-day campaign goals.

export const PHASES = [
  { id: 'dawn',  name: 'Dawn 清晨',  sky: ['#2b3a67', '#e8a06a'], water: ['#274b6d', '#12283f'], glow: 0.55 },
  { id: 'noon',  name: 'Noon 正午',  sky: ['#7ec8e3', '#dff3f7'], water: ['#2e7d9b', '#14506b'], glow: 0.15 },
  { id: 'dusk',  name: 'Dusk 黄昏',  sky: ['#3a2b5c', '#ff8c5a'], water: ['#2c4468', '#101f38'], glow: 0.8 },
  { id: 'night', name: 'Night 夜晚', sky: ['#070d24', '#1b2a52'], water: ['#12283f', '#060f1e'], glow: 1.0 },
];

export const SPOTS = [
  { id: 'reed',   name: 'Reed Bay 芦苇湾',   depth: 'Shallow 浅水', bite: 1.15, rare: 0.7,
    blurb: 'Warm shallows. Quick bites, humble fish, perfect for filling the creel.' },
  { id: 'deep',   name: 'Deep Pool 深潭',    depth: 'Deep 深水',    bite: 0.8,  rare: 1.6,
    blurb: 'Cold and dark under the tower shadow. Slow, but the old ones live here.' },
  { id: 'bridge', name: 'Bridge Arch 桥洞',  depth: 'Current 活水', bite: 0.95, rare: 1.15,
    blurb: 'Current funnels food under the stone arch. Ambush fish wait in the shade.' },
];

export const BAITS = [
  { id: 'worm',    name: 'Earthworm 蚯蚓',   price: 0,  rare: 1.0, bite: 1.0,
    blurb: 'Free from the garden. Everything eats it, nothing dreams of it.' },
  { id: 'scent',   name: 'Scent Dough 香饵', price: 6,  rare: 1.5, bite: 1.2,
    blurb: 'Sesame and river-mud dough. Draws pickier mouths from further away.' },
  { id: 'glow',    name: 'Glow Lure 灵光饵', price: 16, rare: 2.4, bite: 1.05,
    blurb: 'A lantern-moth lure that shines under water. Night rarities cannot resist.' },
];

// fight: stamina & pull strength. value: coins per kg. weight: kg range.
// spots/phases: affinity multipliers (missing = 0.25). hue: body colour.
export const SPECIES = [
  { id: 'minnow',   name: 'Silver Minnow', cn: '小银鲦',   rarity: 1, weight: [0.05, 0.3],  value: 14,
    fight: 0.35, hue: '#cfd8dc', spots: { reed: 3, bridge: 1.5 }, phases: { dawn: 2, noon: 2, dusk: 1.5 },
    note: 'A flicker of coin-light. The pond pays in small change first.' },
  { id: 'crucian',  name: 'Azure Crucian', cn: '青鳞鲫',   rarity: 1, weight: [0.2, 0.9],   value: 16,
    fight: 0.5, hue: '#7fb3d5', spots: { reed: 3, deep: 1 }, phases: { dawn: 2, noon: 1.5, dusk: 2 },
    note: 'Blue as wet slate. Fights in short, honest tugs.' },
  { id: 'grass',    name: 'Grass Carp', cn: '草鱼',        rarity: 1, weight: [0.8, 3.2],   value: 12,
    fight: 0.8, hue: '#9ccc65', spots: { reed: 2.5, bridge: 1 }, phases: { noon: 2.5, dawn: 1.5 },
    note: 'A green torpedo that grazes the reed roots all morning.' },
  { id: 'redtail',  name: 'Redtail Carp', cn: '红尾鲤',   rarity: 2, weight: [0.6, 2.6],   value: 26,
    fight: 1.0, hue: '#e57373', spots: { reed: 1.5, bridge: 2, deep: 1 }, phases: { dusk: 2.5, dawn: 1.5 },
    note: 'Its tail writes red calligraphy on the dusk water.' },
  { id: 'perch',    name: 'Bamboo Perch', cn: '竹影鲈',   rarity: 2, weight: [0.4, 1.8],   value: 34,
    fight: 1.1, hue: '#66bb6a', spots: { bridge: 2.5, reed: 1 }, phases: { dawn: 2, dusk: 2 },
    note: 'Striped like bamboo shadow. Strikes the instant it decides.' },
  { id: 'bream',    name: 'Goldenfin Bream', cn: '金鳍鲷', rarity: 2, weight: [0.5, 2.2],   value: 38,
    fight: 1.0, hue: '#ffd54f', spots: { deep: 1.5, bridge: 1.5 }, phases: { dusk: 3, noon: 1 },
    note: 'Fins edged with sunset. The market pays for the colour alone.' },
  { id: 'catfish',  name: 'Moon Catfish', cn: '月光鲶',   rarity: 2, weight: [1.0, 4.5],   value: 30,
    fight: 1.3, hue: '#90a4ae', spots: { deep: 2.5, bridge: 1 }, phases: { night: 3, dusk: 1.5 },
    note: 'Whiskers reading the dark. Heavy, patient, suddenly violent.' },
  { id: 'mandarin', name: 'Mist Mandarin', cn: '雾鳞鳜',   rarity: 3, weight: [0.6, 2.4],   value: 62,
    fight: 1.4, hue: '#a1887f', spots: { bridge: 2.5, deep: 1.5 }, phases: { dawn: 2.5, night: 1.5 },
    note: 'A mottled ambush in the arch shade. Prized on every table.' },
  { id: 'grouper',  name: 'Bridge Grouper', cn: '桥洞石斑', rarity: 3, weight: [1.2, 5.0], value: 58,
    fight: 1.7, hue: '#8d6e63', spots: { bridge: 3 }, phases: { noon: 1.5, dusk: 2, night: 1.5 },
    note: 'Lives in one hole under the arch and defends it like rent.' },
  { id: 'eel',      name: 'Deep Pool Eel', cn: '深潭鳗',   rarity: 3, weight: [0.8, 3.6],   value: 66,
    fight: 1.6, hue: '#5e7a8a', spots: { deep: 3 }, phases: { night: 3, dusk: 1.5 },
    note: 'A ribbon of cold muscle. It runs in long, spiralling pulls.' },
  { id: 'koi',      name: 'Lantern Koi', cn: '纸灯锦鲤',   rarity: 4, weight: [1.5, 5.5],   value: 120,
    fight: 1.9, hue: '#ffb74d', glow: true, spots: { reed: 1.2, deep: 1.2, bridge: 1.2 },
    phases: { night: 3, dusk: 2 },
    note: 'Scales lit from inside, like the lanterns on the dock. Lucky.' },
  { id: 'trout',    name: 'Stardust Trout', cn: '星屑鳟',  rarity: 4, weight: [0.7, 2.8],   value: 135,
    fight: 2.0, hue: '#b39ddb', glow: true, spots: { deep: 2, bridge: 1 },
    phases: { night: 3.5 },
    note: 'Speckled with fallen starlight. Only the deep pool at night.' },
  { id: 'turtle',   name: 'Old Grandpa Turtle', cn: '老龟爷爷', rarity: 3, weight: [3.0, 8.0], value: 8,
    fight: 1.2, hue: '#78909c', turtle: true, spots: { reed: 1.5, bridge: 1 },
    phases: { noon: 2.5, dawn: 1.5 },
    note: 'Older than the tower. Release him for luck: +1 streak, no coins.' },
  { id: 'dragon',   name: 'Dragon Koi of the Ninth Tower', cn: '九塔龙鲤', rarity: 5,
    weight: [4.0, 11.0], value: 320, fight: 2.8, hue: '#ff8a65', glow: true,
    spots: { deep: 1.6, bridge: 0.8 }, phases: { night: 3, dusk: 1.2 },
    note: 'The legend under the tower. One catch pays the whole season.' },
];

export const RARITY_NAMES = ['', 'Common 常见', 'Fine 精良', 'Rare 稀有', 'Epic 史诗', 'Legend 传说'];
export const RARITY_COLOURS = ['', '#b0bec5', '#81c784', '#64b5f6', '#ba68c8', '#ffb300'];

export const UPGRADES = [
  { id: 'rod',     name: 'Rod 鱼竿',     max: 4, base: 45,
    tiers: ['Bamboo 竹竿', 'Split-cane 藤竿', 'Carbon 碳素竿', 'Tower-wood 塔木竿', 'Dragonbone 龙骨竿'],
    blurb: 'Reel speed +18% per tier.' },
  { id: 'line',    name: 'Line 鱼线',    max: 4, base: 40,
    tiers: ['Cotton 棉线', 'Silk 丝线', 'Braided 编织线', 'Steel-core 钢芯线', 'Moonthread 月光线'],
    blurb: 'Tension limit +14 per tier. Fewer snapped lines.' },
  { id: 'creel',   name: 'Creel 鱼篓',   max: 4, base: 35,
    tiers: ['Small 小篓', 'Woven 编篓', 'Deep 深篓', 'Twin 双篓', 'Bottomless 无底篓'],
    blurb: 'Creel capacity +6 fish per tier.' },
  { id: 'lantern', name: 'Lantern 灯笼', max: 3, base: 50,
    tiers: ['Paper 纸灯', 'Bright 明灯', 'Twin-lamp 双灯', 'Towerlight 塔灯'],
    blurb: 'Night & dusk bite rate +20% per tier.' },
];

export const WEATHERS = [
  { id: 'clear', name: 'Clear 晴',   bite: 1.0,  rare: 1.0 },
  { id: 'breeze', name: 'Breeze 微风', bite: 1.15, rare: 1.0 },
  { id: 'rain',  name: 'Rain 雨',    bite: 1.35, rare: 1.2 },
  { id: 'fog',   name: 'Fog 雾',     bite: 0.9,  rare: 1.45 },
];

export const CAMPAIGN = [
  { day: 1, goal: 90,  label: 'Day 1 — Mend the dock roof 修屋顶' },
  { day: 2, goal: 240, label: 'Day 2 — Restock the lantern oil 买灯油' },
  { day: 3, goal: 480, label: 'Day 3 — The tower festival fee 塔会会费' },
];

export const CASTS_PER_DAY = 14;
export const CREEL_BASE = 10;

export function speciesById(id) { return SPECIES.find(s => s.id === id); }
export function spotById(id) { return SPOTS.find(s => s.id === id); }
export function baitById(id) { return BAITS.find(b => b.id === id); }
