const bubblesContainer = document.querySelector("#bubbles");
const scene = document.querySelector("#scene");
const prompt = document.querySelector("#prompt");
const countLabel = document.querySelector("#bubbleCount");
const soundButton = document.querySelector("#soundButton");
const resetButton = document.querySelector("#resetButton");
const breathButton = document.querySelector("#breathButton");
const breathText = document.querySelector("#breathText");

const palettes = [
  ["#b9d3cd", "#91b5ae"],
  ["#d9af96", "#c88f77"],
  ["#c1bdd3", "#9fa3bd"],
  ["#a9c7c4", "#84aaa6"],
  ["#ddc7ad", "#c7aa8b"],
];

let audioContext;
let soundEnabled = true;
let remaining = 24;
let breathTimer;

function getAudioContext() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioContext.state === "suspended") {
    audioContext.resume();
  }
  return audioContext;
}

function playPop(size) {
  if (!soundEnabled) return;

  const ctx = getAudioContext();
  const now = ctx.currentTime;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  const frequency = 620 - Math.min(size, 120) * 1.8 + Math.random() * 90;

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency, now);
  oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.55, now + 0.12);
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(2200, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.12, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.17);
}

function seededPosition(index, total) {
  const columns = window.innerWidth < 700 ? 5 : 8;
  const rows = Math.ceil(total / columns);
  const col = index % columns;
  const row = Math.floor(index / columns);
  const jitterX = ((index * 37) % 13) - 6;
  const jitterY = ((index * 53) % 11) - 5;
  const x = ((col + 0.5) / columns) * 100 + jitterX;
  const y = 10 + ((row + 0.5) / rows) * 80 + jitterY;
  return { x, y };
}

function createBubbles() {
  bubblesContainer.replaceChildren();
  remaining = 24;
  countLabel.textContent = remaining;
  prompt.querySelector(".eyebrow").textContent = "take a breath";
  prompt.querySelector("h1").innerHTML = "Let each bubble<br /><em>float away</em>";
  prompt.classList.remove("hidden");

  for (let i = 0; i < 24; i += 1) {
    const bubble = document.createElement("button");
    const position = seededPosition(i, 24);
    const size = 64 + ((i * 29) % 54);
    const palette = palettes[i % palettes.length];
    const safeX = Math.max(7, Math.min(93, position.x));
    const safeY = Math.max(10, Math.min(88, position.y));

    bubble.className = "bubble";
    bubble.type = "button";
    bubble.style.setProperty("--x", `${safeX}%`);
    bubble.style.setProperty("--y", `${safeY}%`);
    bubble.style.setProperty("--size", `${size}px`);
    bubble.style.setProperty("--duration", `${5.5 + (i % 7) * 0.45}s`);
    bubble.style.setProperty("--delay", `${-(i % 9) * 0.43}s`);
    bubble.style.setProperty("--bubble-a", palette[0]);
    bubble.style.setProperty("--bubble-b", palette[1]);
    bubble.setAttribute("aria-label", `Pop bubble ${i + 1}`);

    bubble.addEventListener("pointerdown", (event) => popBubble(event, bubble, size));
    bubble.addEventListener("click", (event) => popBubble(event, bubble, size));
    bubblesContainer.appendChild(bubble);
  }
}

function popBubble(event, bubble, size) {
  event.preventDefault();
  if (bubble.classList.contains("pop")) return;

  bubble.classList.add("pop");
  remaining -= 1;
  countLabel.textContent = remaining;
  prompt.classList.toggle("hidden", remaining < 24);
  playPop(size);

  const rect = bubble.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  createParticles(centerX, centerY, bubble);

  bubble.addEventListener("animationend", () => bubble.remove(), { once: true });
  if (remaining === 0) {
    window.setTimeout(() => {
      prompt.querySelector(".eyebrow").textContent("all is quiet");
      prompt.querySelector("h1").innerHTML = "Take this calm<br /><em>with you</em>";
      prompt.classList.remove("hidden");
    }, 400);
  }
}

function createParticles(x, y, bubble) {
  const computed = getComputedStyle(bubble);
  const color = computed.getPropertyValue("--bubble-a").trim();

  for (let i = 0; i < 9; i += 1) {
    const particle = document.createElement("span");
    const angle = (Math.PI * 2 * i) / 9;
    const distance = 28 + Math.random() * 32;
    particle.className = "particle";
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;
    particle.style.setProperty("--tx", `${Math.cos(angle) * distance}px`);
    particle.style.setProperty("--ty", `${Math.sin(angle) * distance}px`);
    particle.style.setProperty("--particle", color);
    document.body.appendChild(particle);
    particle.addEventListener("animationend", () => particle.remove(), { once: true });
  }
}

soundButton.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundButton.classList.toggle("muted", !soundEnabled);
  soundButton.setAttribute("aria-pressed", String(soundEnabled));
  soundButton.setAttribute("aria-label", soundEnabled ? "Mute sound" : "Enable sound");
  if (soundEnabled) playPop(80);
});

resetButton.addEventListener("click", createBubbles);

breathButton.addEventListener("click", () => {
  const active = breathButton.classList.toggle("active");
  window.clearInterval(breathTimer);

  if (!active) {
    breathText.textContent = "inhale";
    return;
  }

  let inhaling = true;
  breathText.textContent = "inhale";
  breathTimer = window.setInterval(() => {
    inhaling = !inhaling;
    breathText.textContent = inhaling ? "inhale" : "exhale";
  }, 4000);
});

createBubbles();
