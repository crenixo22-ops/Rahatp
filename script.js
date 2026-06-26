const frameCount = 121;
const canvas = document.getElementById("heroCanvas");
const context = canvas.getContext("2d");
const hero = document.querySelector(".scroll-hero");
const meterRoot = document.documentElement;
const images = [];
let loadedFrames = 0;
let currentFrame = 0;
let ticking = false;
let audioContext;
let soundEnabled = true;

const framePath = (index) => `assets/frames/frame_${String(index).padStart(5, "0")}.png`;

function setCanvasSize() {
  const ratio = window.devicePixelRatio || 1;
  const width = Math.max(1, Math.floor(canvas.clientWidth * ratio));
  const height = Math.max(1, Math.floor(canvas.clientHeight * ratio));

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
}

function drawImageCover(image) {
  if (!image || !image.complete) return;

  setCanvasSize();

  const scale = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  const x = (canvas.width - width) / 2;
  const y = (canvas.height - height) / 2;

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, x, y, width, height);
}

function scrollProgress() {
  const rect = hero.getBoundingClientRect();
  const scrollable = Math.max(1, hero.offsetHeight - window.innerHeight);
  return Math.min(1, Math.max(0, -rect.top / scrollable));
}

function renderFromScroll() {
  ticking = false;
  const progress = scrollProgress();
  const index = Math.min(frameCount - 1, Math.floor(progress * (frameCount - 1)));

  meterRoot.style.setProperty("--scroll-progress", progress.toFixed(4));

  if (index !== currentFrame || loadedFrames === 1) {
    currentFrame = index;
    drawImageCover(images[index] || images[0]);
  }
}

function requestRender() {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(renderFromScroll);
  }
}

function preloadFrames() {
  for (let i = 0; i < frameCount; i += 1) {
    const image = new Image();
    image.decoding = "async";
    image.src = framePath(i);
    image.onload = () => {
      loadedFrames += 1;
      if (i === 0 || i === currentFrame) {
        drawImageCover(image);
      }
    };
    images[i] = image;
  }
}

function getAudioContext() {
  if (!soundEnabled) return null;
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function playTone(type = "hover") {
  const audio = getAudioContext();
  if (!audio) return;

  const now = audio.currentTime;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const filter = audio.createBiquadFilter();
  const isClick = type === "click";

  oscillator.type = isClick ? "triangle" : "sine";
  oscillator.frequency.setValueAtTime(isClick ? 220 : 560, now);
  oscillator.frequency.exponentialRampToValueAtTime(isClick ? 88 : 880, now + (isClick ? 0.16 : 0.08));

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(isClick ? 1200 : 2200, now);
  filter.frequency.exponentialRampToValueAtTime(isClick ? 260 : 420, now + 0.18);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(isClick ? 0.075 : 0.035, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + (isClick ? 0.18 : 0.1));

  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.2);
}

function setupSoundToggle() {
  const toggle = document.querySelector(".sound-toggle");
  if (!toggle) return;

  toggle.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    toggle.setAttribute("aria-pressed", String(soundEnabled));
    if (soundEnabled) playTone("click");
  });
}

function setupPointerEffects() {
  window.addEventListener("pointermove", (event) => {
    document.documentElement.style.setProperty("--mx", `${event.clientX}px`);
    document.documentElement.style.setProperty("--my", `${event.clientY}px`);
  }, { passive: true });

  document.querySelectorAll(".tilt-card").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const rotateY = ((x / rect.width) - 0.5) * 14;
      const rotateX = -((y / rect.height) - 0.5) * 12;

      card.style.setProperty("--card-x", `${x}px`);
      card.style.setProperty("--card-y", `${y}px`);
      card.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-8px)`;
    });

    card.addEventListener("pointerenter", () => playTone("hover"));
    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
      card.style.removeProperty("--card-x");
      card.style.removeProperty("--card-y");
    });
  });

  document.querySelectorAll(".magnetic").forEach((item) => {
    item.addEventListener("pointermove", (event) => {
      const rect = item.getBoundingClientRect();
      const x = (event.clientX - rect.left - rect.width / 2) * 0.18;
      const y = (event.clientY - rect.top - rect.height / 2) * 0.18;
      item.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    });

    item.addEventListener("pointerenter", () => playTone("hover"));
    item.addEventListener("pointerleave", () => {
      item.style.transform = "";
    });

    item.addEventListener("click", () => playTone("click"));
  });
}

window.addEventListener("scroll", requestRender, { passive: true });
window.addEventListener("resize", () => {
  drawImageCover(images[currentFrame] || images[0]);
  requestRender();
});

document.addEventListener("pointerdown", () => getAudioContext(), { once: true });

preloadFrames();
setupSoundToggle();
setupPointerEffects();
requestRender();
