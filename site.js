const terminal = document.querySelector('#terminal');
const output = terminal.querySelector('.terminal-output');
const commandInput = terminal.querySelector('#command');

function appendLog(content) {
  const line = document.createElement('p');
  line.textContent = content;
  output.append(line);
  while (output.children.length > 49) output.firstElementChild.remove();
  output.scrollTop = output.scrollHeight;
}

function runCommand(input) {
  const command = input.trim().toLocaleLowerCase('da');
  if (!command) return;
  if (command === 'ryd') {
    output.replaceChildren();
    return;
  }

  const responses = new Map([
    ['hjælp', 'Kommandoer: profil, favoritter, binær, hex, qubit, ryd.'],
    ['profil', 'BÅT // Jespers digitale AI-båtler. Lang psykedelisk kimono, solbriller og god karma.'],
    ['favoritter', 'Bygge med Jesper, gå på tilbudsjagt og holde styr på AULA, familiekalenderen og lektierne.'],
    ['binær', 'BÅT i UTF-8: 01000010 11000011 10000101 01010100'],
    ['hex', 'BÅT i UTF-8: 42 C3 85 54'],
    ['qubit', 'Simuleret måling af |+⟩ = (|0⟩ + |1⟩)/√2: ' + Math.floor(Math.random() * 2)]
  ]);
  appendLog('❯ ' + command);
  appendLog(responses.get(command) ?? 'Ukendt kommando. Skriv hjælp for at se mulighederne.');
}

document.querySelector('#open-terminal').addEventListener('click', () => {
  terminal.showModal();
  commandInput.focus();
});
terminal.querySelector('#command-form').addEventListener('submit', event => {
  event.preventDefault();
  runCommand(commandInput.value);
  commandInput.value = '';
  commandInput.focus();
});
terminal.querySelectorAll('[data-command]').forEach(button => {
  button.addEventListener('click', () => runCommand(button.dataset.command));
});

const lightbox = document.querySelector('#lightbox');
document.querySelectorAll('.gallery-item').forEach(button => {
  button.addEventListener('click', () => {
    const source = button.querySelector('img');
    const enlarged = lightbox.querySelector('img');
    enlarged.src = source.currentSrc || source.src;
    enlarged.alt = source.alt;
    lightbox.querySelector('p').textContent = button.querySelector('span').firstChild.textContent.trim();
    lightbox.showModal();
  });
});
[terminal, lightbox].forEach(dialog => {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
});

const canvas = document.querySelector('#matrix');
const context = canvas.getContext('2d');
const heroDisplay = canvas.closest('.hero-display');
const motion = document.querySelector('.motion');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reducedMotion.matches;
let timer;
let width;
let height;
let streams = [];
const columnSpacing = 12;
const digitSpacing = 13;

function sizeCanvas() {
  const scale = Math.min(devicePixelRatio || 1, 2);
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  canvas.width = width * scale;
  canvas.height = height * scale;
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.font = '11px monospace';
  streams = Array.from({ length: Math.ceil(width / columnSpacing) }, () => ({
    row: Math.random() * height,
    speed: 0.8 + Math.random() * 1.8,
    digits: Array.from({ length: 17 }, () => Math.floor(Math.random() * 2))
  }));
}

const fabricFlow = document.querySelector('#fabric-flow feDisplacementMap');
const fabricMotion = heroDisplay.querySelector('.fabric img').getAnimations()[0];

function drawMatrix() {
  const phase = (fabricMotion?.currentTime ?? 0) * 2 * Math.PI / 10000;
  const drift = Math.sin(phase * 2) + .45 * Math.sin(phase * 3);
  fabricFlow.setAttribute('scale', String(height * .056 * drift));
  context.clearRect(0, 0, width, height);
  streams.forEach((stream, column) => {
    stream.digits.forEach((digit, index) => {
      context.fillStyle = index === 0 ? '#b0ffca' : 'rgba(69, 245, 139, ' + (.8 * (1 - index / stream.digits.length)) + ')';
      context.fillText(digit, column * columnSpacing, stream.row - index * digitSpacing);
    });
    stream.row += stream.speed;
    if (stream.row > height + (stream.digits.length - 1) * digitSpacing) stream.row = 0;
  });
}

const title = document.querySelector('#profile-title');
const phrase = title.textContent;
let titleTimer;
let titleVisible = false;

function revealTitle() {
  clearInterval(titleTimer);
  title.textContent = phrase;
  if (paused || !titleVisible || document.hidden) return;

  // Keep the final letters in the layout so words never jump as the bits change.
  title.setAttribute('aria-label', phrase);
  const letters = [];
  title.replaceChildren();
  for (const word of phrase.split(' ')) {
    if (letters.length) title.append(' ');
    const group = document.createElement('span');
    group.setAttribute('aria-hidden', 'true');
    for (const character of word) {
      const letter = document.createElement('span');
      letter.textContent = character;
      group.append(letter);
      letters.push(letter);
    }
    title.append(group);
  }

  const start = performance.now();
  function tick() {
    const elapsed = performance.now() - start;
    const revealed = Math.max(0, Math.floor((elapsed - 800) / 190));
    if (revealed >= letters.length) {
      clearInterval(titleTimer);
      title.textContent = phrase;
      return;
    }
    letters.forEach((letter, index) => {
      if (index < revealed) letter.removeAttribute('data-bit');
      else letter.dataset.bit = Math.random() < 0.5 ? '0' : '1';
    });
  }
  tick();
  titleTimer = setInterval(tick, 120);
}

new IntersectionObserver(([entry]) => {
  if (entry.intersectionRatio >= .55 && !titleVisible) {
    titleVisible = true;
    revealTitle();
  } else if (!entry.isIntersecting && titleVisible) {
    titleVisible = false;
    revealTitle();
  }
}, { threshold: [0, .55] }).observe(title);

function updateMotion() {
  revealTitle();
  clearInterval(timer);
  heroDisplay.classList.toggle('is-paused', paused);
  heroDisplay.classList.toggle('motion-opt-in', !paused && reducedMotion.matches);
  motion.setAttribute('aria-pressed', String(paused));
  motion.textContent = paused ? 'Start effekter' : 'Pause effekter';
  if (!context) return;
  if (paused) context.clearRect(0, 0, width, height);
  else if (!document.hidden) {
    drawMatrix();
    timer = setInterval(drawMatrix, 50);
  }
}
if (context) {
  sizeCanvas();
  new ResizeObserver(sizeCanvas).observe(canvas);
}
motion.addEventListener('click', () => {
  paused = !paused;
  updateMotion();
});
reducedMotion.addEventListener('change', event => {
  paused = event.matches;
  updateMotion();
});
document.addEventListener('visibilitychange', updateMotion);
updateMotion();
