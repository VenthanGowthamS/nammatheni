// The first sight of every area: a slow look at the best thing there is, before the ride begins. Heights are above the ground (or the lake) at that spot.
// [camera starts, camera ends, looks at, Tamil, English, one line, glide to the rider (true) or cut]
export const SHOTS = {
  theni: [[15, -16, 9], [4, -14, 5.2], [-28, 16, 4.5], 'பழைய பேருந்து நிலையம், தேனி', 'Old Bus Stand, Theni', 'Where every ride in our town begins.', true],
  dam: [[655, -215, 44], [606, -252, 33], [553, -420, 4], 'வைகை அணை', 'Vaigai Dam', 'The lake behind, the river let loose in front.'],
  ghat: [[-1796, -622, 54], [-1832, -598, 42], [-2010, -480, -10], 'போடிமெட்டு', 'Bodimettu ghat', 'Hairpin bends all the way up to Kerala.'],
  munnar: [[2486, -972, 11], [2498, -961, 8.5], [2620, -860, -14], 'மூணாறு', 'Munnar', 'Tea gardens on every side.'],
  veerapandi: [[-322, 98, 13], [-321, 109, 7.5], [-316, 138, 4], 'கௌமாரியம்மன் கோயில், வீரபாண்டி', 'Gowmariamman temple, Veerapandi', 'The goddess the whole district comes to see.'],
  suruli: [[846, 983, 4.5], [863, 987, 3.2], [893, 991, 8.5], 'சுருளி அருவி', 'Suruli Falls', 'Walk in and stand under the water.'],
  periyar: [[-992, 577, 6], [-982, 574, 3], [-958, 571, 1.4], 'முல்லைப் பெரியாறு', 'Mullai Periyar', 'Wild elephants come down to the lake to drink.'],
};
export const LAST = 6.4;
const el = document.createElement('div'); el.id = 'arrive'; el.hidden = true; el.innerHTML = '<div><p lang="ta"></p><h2></h2><p class="t"></p></div><button type="button">Start</button>'; document.body.append(el);
const dip = document.createElement('div'); dip.id = 'dip'; document.body.append(dip);
export function titles(q, word, done) { const [a, b, c] = el.firstChild.children; a.textContent = q[3]; b.textContent = q[4]; c.textContent = q[5]; el.lastChild.textContent = word; el.hidden = false; document.body.classList.add('arrive'); el.onclick = e => { e.stopPropagation(); done(); }; }
export function untitle() { el.hidden = true; el.onclick = null; document.body.classList.remove('arrive'); }
// a short blink of darkness, the change of place happens while it is dark
export function blink(change) { dip.className = 'on'; setTimeout(() => { change(); requestAnimationFrame(() => requestAnimationFrame(() => { dip.className = ''; })); }, 260); }
