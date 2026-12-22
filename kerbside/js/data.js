// Kerbside: the words, the wardrobe and the map. No drawing and no game logic here.
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export function hash(...n) { let h = 2166136261; for (const v of n) { h ^= v | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15; } return h >>> 0; }
export function rng(seed) { let s = seed | 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];
export const strHash = s => { let h = 7; for (const c of String(s)) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h >>> 0; };

/* ---------- the city ---------- */
export const CITY = 'New Carpentaria';
export const PITCH = 64, HALF = 21, KERB = 25, RADIUS = 10;      // metres between block centres; building edge; kerb edge; blocks each way
export const DISTRICTS = {
  spindle: { name: 'The Spindle', blurb: 'corporate core: clean glass, private police, nobody lingers', fog: 0x2b6d78, sky: 0x0a2c38, neon: [0xf4f1de, 0x9be8e0, 0xffd23f], wall: [0x27505a, 0x1c3f4b, 0x35646b], h: [70, 190], police: .3 },
  rust: { name: 'Rustmarket', blurb: 'open-air stalls, repair shops, pawnbrokers and families who never left', fog: 0xc4513a, sky: 0x161a3a, neon: [0xffd23f, 0xff4a2e, 0x7df2c5], wall: [0x7a3b34, 0x2f3c52, 0x8a6a45, 0x35595a, 0x54354a], h: [12, 42], police: .06 },
  salt: { name: 'Saltstack', blurb: 'container housing stacked against the seawall; dock crews and climate refugees', fog: 0x2f7f86, sky: 0x0c2630, neon: [0xff6b4a, 0xf2f0c2, 0x58d6d0], wall: [0x2c5560, 0x8a4a36, 0x31424c, 0x6d7a72], h: [14, 48], police: .05 },
  vat: { name: 'Vat Row', blurb: 'protein vats, tanneries and biolabs; the air tastes of yeast', fog: 0x8a8f2f, sky: 0x20260f, neon: [0xd8f03c, 0xff8a3c, 0xf4f1de], wall: [0x4b5230, 0x6b5f34, 0x2f4540, 0x5a4038], h: [16, 60], police: .1 },
  glass: { name: 'Glass Mile', blurb: 'clubs, body-mod parlours and the people who sell a good night', fog: 0xc13a5e, sky: 0x2a1030, neon: [0xff3d6e, 0xffd23f, 0x5ee6f2], wall: [0x5a2348, 0x28234f, 0x7a3350, 0x1f4358], h: [24, 90], police: .1 },
};
export function districtOf(i, j) {
  const r = Math.hypot(i, j) + (hash(i, j, 9) % 100) / 100 - .5; if (r < 2.8) return 'spindle';
  const a = (Math.atan2(j, i) + TAU + ((hash(i, j, 4) % 100) / 100 - .5) * .22) % TAU;
  return a < TAU / 4 ? 'rust' : a < TAU / 2 ? 'glass' : a < TAU * .75 ? 'vat' : 'salt';
}
export const CORPS = 'Halloran-Voss (housing and debt; owns most of the poor), Sunda Biologic (medicine, food vats), Tessera (identity, cameras, advertising), Mako Civil (private police paid by the other three)';

/* ---------- people ---------- */
export const FIRST = 'Ade,Bao,Cass,Dewi,Emre,Farah,Goran,Hana,Ines,Jirra,Kofi,Lucía,Minh,Nadia,Oskar,Priya,Quill,Rafi,Sione,Tuya,Uma,Vesna,Wen,Xan,Yusuf,Zola,Marlo,Bettina,Dariusz,Echo,Tamsin,Ravi,Noor,Kirra,Lagi,Petra,Sol,Ichiro,Maeve,Otto'.split(',');
export const LAST = 'Achterberg,Baptiste,Cho,Dlamini,Eze,Fonoti,Gunawan,Hartigan,Ibarra,Joon,Kaur,Lindqvist,Mbeki,Nakata,Okafor,Pereira,Quispe,Rahimi,Santoso,Tran,Ulufa,Varga,Wirrpanda,Xu,Yilmaz,Zielinski'.split(',');
export const ROLES = {
  spindle: ['compliance clerk', 'courier in a corporate jacket', 'lift technician', 'junior analyst who has not slept', 'window drone operator', 'legal temp', 'protester handing out nothing'],
  rust: ['solder jockey', 'pickpocket pretending to browse', 'battery hawker', 'retired union organiser', 'scrap kid', 'street preacher', 'unlicensed electrician', 'knock-off seller'],
  salt: ['crane rigger', 'eel fisher', 'smuggler between boats', 'net mender', 'desalination worker on strike', 'boat-born teenager', 'grandmother who runs the stairwell'],
  vat: ['vat skimmer', 'lab runaway', 'tannery hand', 'plasma donor', 'yeast brewer', 'whistleblower losing nerve', 'waste hauler'],
  glass: ['door bouncer', 'idol impersonator', 'body-mod artist', 'card sharp', 'burnt-out DJ', 'escort driver', 'off-shift dancer'],
};
export const TRAITS = 'suspicious,generous when nobody is looking,vain,exhausted,funny in a dry way,superstitious,proud,nosy,grieving,ambitious,paranoid about cameras,sentimental,blunt,flirtatious but guarded,easily bored,devout,quick to anger,loyal to a fault'.split(',');
export const WANTS = 'money for a sister’s surgery,a way out of the city,someone to deliver a thing without asking,revenge on a landlord,a decent meal,proof their brother is alive,to be left alone,to get a debt erased,an audience,a new identity,to sell something stolen today,someone honest to talk to'.split(',');
export const SECRETS = 'informs for Mako Civil,is not using their real name,stole from a gang last week,used to be rich,is slowly dying of vat lung,saw a Tessera executive killed,is hiding a child,is a union courier,lost their licence for a good reason,owes the same collectors you do,is recording this conversation,has nothing to hide and hates being asked'.split(',');
export const VOICES = 'short clipped sentences,rambling and warm,formal and careful,heavy street slang,answers questions with questions,quiet and precise,salesman patter,sarcastic,old-fashioned politeness,talks about themselves in every reply'.split(',');

/* ---------- places that sell things ---------- */
export const SHOPS = {
  noodle: { name: 'Noodle stall', sign: 0, role: 'noodle cook', stock: [{ label: 'Vat broth', price: 8, food: 35 }, { label: 'Eel skewers', price: 15, food: 60, rest: 5 }, { label: 'Kopi, double', price: 6, rest: 14 }] },
  threads: { name: 'Thread dealer', sign: 1, role: 'clothes dealer with very strong opinions on style', stock: [] },
  clinic: { name: 'Back-room clinic', sign: 2, role: 'unlicensed street doctor', stock: [{ label: 'Patch me up', price: 30, hp: 55 }, { label: 'Stim shot', price: 22, rest: 40, hp: -5 }] },
  pawn: { name: 'Pawnbroker', sign: 3, role: 'pawnbroker who has seen every trick', stock: [] },
  hotel: { name: 'Capsule hotel', sign: 4, role: 'night clerk at a capsule hotel', stock: [{ label: 'Capsule till morning', price: 35, sleep: true }] },
  fixer: { name: 'Fixer', sign: 5, role: 'fixer who finds people for jobs', stock: [] },
};
export const PROPS = {
  dumpster: { name: 'Dumpster', use: 'Search', scene: 'an overfull dumpster', tries: ['Dig through it for anything I can sell', 'Look for food that is still sealed', 'Check whether someone is hiding in it'] },
  vending: { name: 'Vending machine', use: 'Use', scene: 'a battered vending machine with a talking advert', tries: ['Hit it in the spot that always works', 'Argue with the talking advert', 'Reach up through the slot'] },
  terminal: { name: 'Public terminal', use: 'Use', scene: 'a cracked Tessera public terminal', tries: ['Try to pull my own debt record', 'Look for anyone hiring today', 'Leave a message for whoever reads these'] },
  shrine: { name: 'Kerb shrine', use: 'Look', scene: 'a small shrine to people who died on this street', tries: ['Leave something and say a few words', 'Read the names', 'Take the offerings'] },
  shutter: { name: 'Locked shutter', use: 'Try', scene: 'a rusted roller shutter with light under it', tries: ['Knock and see who answers', 'Force the lock quietly', 'Listen at the gap'] },
  car: { name: 'Parked car', use: 'Look', scene: 'a parked car that nobody has moved in days', tries: ['Check the doors', 'See what is on the back seat', 'Siphon the cell'] },
};
export const JUNK = ['cracked datapad', 'spool of copper', 'half a drone', 'sealed noodle cup', 'child’s prosthetic hand', 'unlabelled ampoule', 'transit token', 'burnt memory stick', 'corporate lanyard', 'jar of eel paste'];

/* ---------- the wardrobe: [id, name, price]. Price 0 is yours from the start. ---------- */
export const WARDROBE = {
  hair: ['Hair', [['buzz', 'Buzz', 0], ['crop', 'Crop', 0], ['shag', 'Shag', 0], ['bob', 'Bob', 0], ['mohawk', 'Mohawk', 0], ['spikes', 'Spikes', 0], ['undercut', 'Undercut sweep', 0], ['long', 'Long', 0], ['bun', 'Top knot', 0], ['tails', 'Twin tails', 0], ['locs', 'Locs', 0], ['afro', 'Afro', 0], ['bald', 'Shaved', 0]]],
  top: ['Top', [['tee', 'Boxy tee', 0], ['tank', 'Tank', 0], ['hoodie', 'Hoodie', 0], ['bomber', 'Cropped bomber', 0], ['raincoat', 'Clear-trim raincoat', 40], ['puffer', 'Puffer', 65], ['wrap', 'Wrap jacket', 70], ['vest', 'Plate vest', 90], ['trench', 'Long trench', 120], ['poncho', 'Slash poncho', 85]]],
  legs: ['Legs', [['slim', 'Slim', 0], ['cargo', 'Cargos', 0], ['shorts', 'Long shorts', 0], ['wide', 'Wide-leg', 0], ['skirt', 'Short skirt', 0], ['strap', 'Strapped techwear', 60], ['hakama', 'Pleated hakama', 75], ['plated', 'Knee-plated', 80]]],
  feet: ['Feet', [['sneaker', 'Fat sneakers', 0], ['boot', 'Work boots', 0], ['split', 'Split-toe', 35], ['platform', 'Platforms', 55], ['high', 'Knee-high boots', 70]]],
  face: ['Face', [['none', 'Bare', 0], ['shades', 'Shades', 0], ['paint', 'Eye stripe', 0], ['mask', 'Dust mask', 0], ['visor', 'Glow visor', 60], ['goggles', 'Goggles', 45], ['resp', 'Twin respirator', 70], ['oni', 'Jaw guard', 95]]],
  head: ['Headwear', [['none', 'None', 0], ['beanie', 'Beanie', 0], ['cap', 'Cap', 0], ['phones', 'Headphones', 30], ['bucket', 'Bucket hat', 25], ['kasa', 'Rain kasa', 60], ['ears', 'Antenna ears', 50], ['horns', 'Horns', 65], ['halo', 'Light halo', 140]]],
  back: ['Back', [['none', 'None', 0], ['sling', 'Sling bag', 0], ['pack', 'Roll-top pack', 40], ['tube', 'Umbrella tube', 35], ['cape', 'Half cape', 80], ['rig', 'Antenna rig', 110]]],
  neck: ['Neck', [['none', 'None', 0], ['scarf', 'Scarf', 0], ['chain', 'Heavy chain', 45], ['collar', 'Glow collar', 55]]],
  chrome: ['Chrome', [['none', 'All flesh', 0], ['left', 'Left arm', 0], ['right', 'Right arm', 0], ['both', 'Both arms', 160], ['legs', 'Both legs', 180]]],
  pattern: ['Print', [['0', 'Plain', 0], ['1', 'Bars', 0], ['2', 'Checks', 0], ['3', 'Hazard', 0], ['4', 'Camo', 0], ['5', 'Pinstripe', 0], ['6', 'Dots', 0]]],
  build: ['Build', [['0', 'Lean', 0], ['1', 'Even', 0], ['2', 'Broad', 0]]],
};
export const COLOURS = { skin: 'Skin', hairC: 'Hair', topC: 'Top', top2: 'Trim', legsC: 'Legs', feetC: 'Shoes', gear: 'Gear', glow: 'Glow' };
export const SKINS = ['#f1c9a5', '#dba27a', '#c98757', '#a9673f', '#84492c', '#5d3221', '#3f231b', '#e8b8a0', '#9fb8ad'];
export const DYES = ['#14151c', '#f4f1de', '#8d949c', '#ff4a2e', '#b5232f', '#ff8a3c', '#ffd23f', '#d8f03c', '#4fae5a', '#14675c', '#5ee6f2', '#2f6fd0', '#22315e', '#ff3d6e', '#f7a8b8', '#6d3b2c', '#c9a36a', '#4a4f3a'];
export const DEFAULT_LOOK = { hair: 'undercut', top: 'bomber', legs: 'cargo', feet: 'sneaker', face: 'none', head: 'none', back: 'sling', neck: 'none', chrome: 'left', pattern: '0', build: '1', skin: '#c98757', hairC: '#ff4a2e', topC: '#ffd23f', top2: '#14151c', legsC: '#22315e', feetC: '#f4f1de', gear: '#14151c', glow: '#5ee6f2' };
const SCHEMES = [['#14151c', '#ff4a2e', '#4a4f3a', '#ffd23f'], ['#f4f1de', '#14675c', '#14151c', '#5ee6f2'], ['#ffd23f', '#14151c', '#8d949c', '#ff3d6e'], ['#22315e', '#f7a8b8', '#14151c', '#5ee6f2'], ['#b5232f', '#f4f1de', '#22315e', '#ffd23f'], ['#14675c', '#ff8a3c', '#6d3b2c', '#d8f03c'], ['#ff8a3c', '#22315e', '#14151c', '#f4f1de'], ['#8d949c', '#d8f03c', '#14151c', '#d8f03c'], ['#c9a36a', '#b5232f', '#4a4f3a', '#ff4a2e'], ['#ff3d6e', '#14151c', '#f4f1de', '#5ee6f2'], ['#4a4f3a', '#ff8a3c', '#14151c', '#ff8a3c']];
export function randomLook(r) {
  const L = {}; for (const k in WARDROBE) L[k] = pick(r, WARDROBE[k][1])[0];
  for (const k of ['face', 'head', 'back', 'neck', 'chrome']) if (r() < .55) L[k] = 'none';
  if (r() < .6) L.pattern = '0';
  const s = pick(r, SCHEMES); L.topC = s[0]; L.top2 = s[1]; L.legsC = s[2]; L.glow = s[3];
  L.skin = pick(r, SKINS.slice(0, 8)); L.hairC = r() < .5 ? pick(r, ['#14151c', '#3a2418', '#6d3b2c', '#8d949c']) : pick(r, DYES); L.feetC = pick(r, ['#14151c', '#f4f1de', s[1]]); L.gear = pick(r, ['#14151c', '#8d949c', s[1]]);
  return L;
}
const CNAMES = { '#14151c': 'black', '#f4f1de': 'bone white', '#8d949c': 'grey', '#ff4a2e': 'vermilion', '#b5232f': 'blood red', '#ff8a3c': 'orange', '#ffd23f': 'yellow', '#d8f03c': 'acid green', '#4fae5a': 'green', '#14675c': 'teal', '#5ee6f2': 'ice blue', '#2f6fd0': 'blue', '#22315e': 'navy', '#ff3d6e': 'hot pink', '#f7a8b8': 'pale pink', '#6d3b2c': 'brown', '#c9a36a': 'tan', '#4a4f3a': 'olive', '#3a2418': 'dark brown' };
export const pieceName = (slot, id) => (WARDROBE[slot][1].find(p => p[0] === id) || [])[1] || id;
export function describeLook(L) {
  const c = k => CNAMES[L[k]] || 'odd-coloured', n = s => pieceName(s, L[s]).toLowerCase(), out = [];
  out.push(L.hair === 'bald' ? 'shaved head' : `${c('hairC')} ${n('hair')} hair`);
  out.push(`${c('topC')} ${n('top')} with ${c('top2')} trim${L.pattern !== '0' ? ` in a ${n('pattern')} print` : ''}`, `${c('legsC')} ${n('legs')}`, `${c('feetC')} ${n('feet')}`);
  for (const s of ['face', 'head', 'back', 'neck']) if (L[s] !== 'none') out.push(n(s));
  if (L.chrome !== 'none') out.push(`chrome (${n('chrome')})`);
  return out.join(', ');
}
