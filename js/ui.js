// HUD, floating text, overlays, taunts
const $ = id => document.getElementById(id);

export const TAUNTS = [
  "THAT'S MY GRANDSMILE",
  "BITE LIKE IT'S 1962",
  "CHEW THROUGH THEM, DEAR",
  "YOUR DENTIST WOULD BE PROUD",
  "TEETH FIRST, QUESTIONS LATER",
  "GNOME-SHATTERING FORM, ETHEL",
];

export const HIT_TAUNTS = [
  'MIND THE HIPS, SWEETIE',
  'THAT TOOTH WAS CROWNING WORK',
  'OW. RIGHT IN THE ENAMEL',
];

export function setScore(m) { $('score').textContent = m + ' m'; }
export function setHi(m) { $('hi').textContent = 'HI ' + m + ' m'; }
export function setTeeth(n) {
  // no emojis; use text glyphs only
  $('teeth').textContent = 'TOOTH '.concat(n).concat('/3');
}

export function floatText(text, x, y, color = '#ffe94a') {
  const el = document.createElement('div');
  el.className = 'float';
  el.textContent = text;
  el.style.left = (x - 60) + 'px';
  el.style.top = y + 'px';
  el.style.color = color;
  document.body.appendChild(el);
  requestAnimationFrame(() => {
    el.style.transform = 'translateY(-90px)';
    el.style.opacity = '0';
  });
  setTimeout(() => el.remove(), 1100);
}

export function setMutator(t) { $('mutatorLine').textContent = t; }

// Nurse Penny intercom banner (milestones)
let msTimer = null;
export function showMilestone(text) {
  const el = $('milestone');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(msTimer);
  msTimer = setTimeout(() => el.classList.remove('show'), 3200);
}

// melodramatic fail screen thunder tint
export function thunder(on) { $('thunder').style.opacity = on ? '0.55' : '0'; }

// new-record ceremony
export function recordCeremony() {
  const b = $('recordBanner');
  b.classList.add('show');
  setTimeout(() => b.classList.remove('show'), 2800);
}
export function confetti(n = 40) {
  if (window.FPS_Story && FPS_Story.reducedMotion()) n = Math.min(n, 8);
  const colors = ['#ffe94a', '#ff5a7a', '#8adfff', '#7be07b', '#d97bc0'];
  for (let i = 0; i < n; i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = colors[i % colors.length];
    document.body.appendChild(c);
    const dur = 1200 + Math.random() * 900;
    requestAnimationFrame(() => {
      c.style.transition = 'transform ' + dur + 'ms cubic-bezier(.3,.4,.6,1)';
      c.style.transform = 'translateY(' + (innerHeight + 60) + 'px) rotate(' + ((Math.random() * 720) - 360) + 'deg)';
    });
    setTimeout(() => c.remove(), dur + 150);
  }
}

export function showStart() { $('start').classList.remove('hidden'); }
export function hideStart() { $('start').classList.add('hidden'); }
export function showOver(line, meters, hi, extra) {
  $('overLine').textContent = line;
  $('finalScore').textContent = 'You chomped ' + meters + ' m. High score: ' + hi + ' m.' + (extra ? ' ' + extra : '');
  $('over').classList.remove('hidden');
}
export function hideOver() { $('over').classList.add('hidden'); }

export function bindButtons(onStart) {
  $('startBtn').addEventListener('click', onStart);
  $('againBtn').addEventListener('click', onStart);
  // sound toggle, persisted
  const sb = $('soundBtn');
  const paint = () => { sb.textContent = 'SOUND: ' + (soundOn() ? 'ON' : 'OFF'); };
  sb.addEventListener('click', () => {
    try { localStorage.setItem('denturesSound', soundOn() ? '0' : '1'); } catch (e) {}
    paint();
  });
  paint();
}
function soundOn() { try { return localStorage.getItem('denturesSound') !== '0'; } catch (e) { return true; } }
