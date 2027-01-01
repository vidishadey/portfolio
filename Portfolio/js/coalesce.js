/*
 * Coalesce canvas background animation
 * Original concept and code by Sean Free / Codrops:
 * https://github.com/crnacura/AmbientCanvasBackgrounds
 *
 * Adapted for this portfolio:
 * - Recolored to shades of blue only (hue 200 to 240) on a very dark navy base
 * - Uses helpers already defined in js/util.js (loaded before this file)
 * - Fewer particles on smaller/mobile screens
 * - Pauses when the browser tab is hidden
 * - Respects prefers-reduced-motion
 * - Uses a CSS-filtered glow layer so the glow renders smoothly in Safari too
 */

'use strict';

const MOBILE_BREAKPOINT = 768;
const DESKTOP_PARTICLE_COUNT = 650;
const MOBILE_PARTICLE_COUNT = 260;

const particlePropCount = 9;
const baseTTL = 100;
const rangeTTL = 500;
const baseSpeed = 0.1;
const rangeSpeed = 1;
const baseSize = 2;
const rangeSize = 10;

/* Shades of blue only: hue 200 (cyan-blue) through 240 (deep royal blue) */
const baseHue = 200;
const rangeHue = 40;

/* Matches --bg-navy (#050814) in css/style.css */
const backgroundColor = 'hsla(228, 60%, 5%, 1)';

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

let container;
let canvas;
let ctx;
let center;
let tick;
let particleCount;
let particlePropsLength;
let particleProps;
let animationFrameId = null;
let isAnimating = false;

function getTargetParticleCount() {
  return window.innerWidth < MOBILE_BREAKPOINT
    ? MOBILE_PARTICLE_COUNT
    : DESKTOP_PARTICLE_COUNT;
}

function setup() {
  container = document.querySelector('.content--canvas');
  if (!container) return;

  createCanvas();
  particleCount = getTargetParticleCount();
  particlePropsLength = particleCount * particlePropCount;

  resize();
  initParticles();

  if (reducedMotionQuery.matches) {
    /* Draw a single calm static frame when reduced motion is enabled */
    renderStaticFrame();
  } else {
    startAnimation();
  }
}

function initParticles() {
  tick = 0;
  particleProps = new Float32Array(particlePropsLength);

  for (let i = 0; i < particlePropsLength; i += particlePropCount) {
    initParticle(i);
  }
}

function initParticle(i) {
  const x = rand(canvas.a.width);
  const y = rand(canvas.a.height);
  const theta = angle(x, y, center[0], center[1]);
  const vx = cos(theta) * 6;
  const vy = sin(theta) * 6;
  const life = 0;
  const ttl = baseTTL + rand(rangeTTL);
  const speed = baseSpeed + rand(rangeSpeed);
  const size = baseSize + rand(rangeSize);
  const hue = baseHue + rand(rangeHue);

  particleProps.set([x, y, vx, vy, life, ttl, speed, size, hue], i);
}

function drawParticles() {
  for (let i = 0; i < particlePropsLength; i += particlePropCount) {
    updateParticle(i);
  }
}

function updateParticle(i) {
  const i2 = 1 + i;
  const i3 = 2 + i;
  const i4 = 3 + i;
  const i5 = 4 + i;
  const i6 = 5 + i;
  const i7 = 6 + i;
  const i8 = 7 + i;
  const i9 = 8 + i;

  const x = particleProps[i];
  const y = particleProps[i2];
  const theta = angle(x, y, center[0], center[1]) + 0.75 * HALF_PI;
  const vx = lerp(particleProps[i3], 2 * cos(theta), 0.05);
  const vy = lerp(particleProps[i4], 2 * sin(theta), 0.05);
  let life = particleProps[i5];
  const ttl = particleProps[i6];
  const speed = particleProps[i7];
  const x2 = x + vx * speed;
  const y2 = y + vy * speed;
  const size = particleProps[i8];
  const hue = particleProps[i9];

  drawParticle(x, y, theta, life, ttl, size, hue);

  life++;

  particleProps[i] = x2;
  particleProps[i2] = y2;
  particleProps[i3] = vx;
  particleProps[i4] = vy;
  particleProps[i5] = life;

  if (life > ttl) {
    initParticle(i);
  }
}

function drawParticle(x, y, theta, life, ttl, size, hue) {
  const xRel = x - 0.5 * size;
  const yRel = y - 0.5 * size;

  ctx.a.save();
  ctx.a.lineCap = 'round';
  ctx.a.lineWidth = 1;
  ctx.a.strokeStyle = `hsla(${hue}, 95%, 60%, ${fadeInOut(life, ttl)})`;
  ctx.a.beginPath();
  ctx.a.translate(xRel, yRel);
  ctx.a.rotate(theta);
  ctx.a.translate(-xRel, -yRel);
  ctx.a.strokeRect(xRel, yRel, size, size);
  ctx.a.closePath();
  ctx.a.restore();
}

function createCanvas() {
  canvas = {
    /* Offscreen buffer where each frame's raw particles are drawn */
    a: document.createElement('canvas'),
    /* Visible base layer with dark navy fill + sharp particles */
    b: document.createElement('canvas'),
    /* Visible glow layer softened with CSS blur + screen blending (Safari-safe) */
    g: document.createElement('canvas')
  };

  canvas.b.className = 'canvas-base';
  canvas.g.className = 'canvas-glow';

  container.appendChild(canvas.b);
  container.appendChild(canvas.g);

  ctx = {
    a: canvas.a.getContext('2d'),
    b: canvas.b.getContext('2d'),
    g: canvas.g.getContext('2d')
  };

  center = [];
}

function resize() {
  if (!canvas) return;

  const { innerWidth, innerHeight } = window;
  const nextCount = getTargetParticleCount();

  canvas.a.width = innerWidth;
  canvas.a.height = innerHeight;
  canvas.b.width = innerWidth;
  canvas.b.height = innerHeight;
  canvas.g.width = innerWidth;
  canvas.g.height = innerHeight;

  center[0] = 0.5 * canvas.a.width;
  center[1] = 0.5 * canvas.a.height;

  /* Rebuild particles when crossing the phone/desktop breakpoint */
  if (particleCount !== undefined && nextCount !== particleCount) {
    particleCount = nextCount;
    particlePropsLength = particleCount * particlePropCount;
    initParticles();
  }

  if (reducedMotionQuery.matches && particleProps) {
    renderStaticFrame();
  }
}

function renderFrame() {
  ctx.a.clearRect(0, 0, canvas.a.width, canvas.a.height);

  ctx.b.fillStyle = backgroundColor;
  ctx.b.fillRect(0, 0, canvas.b.width, canvas.b.height);

  drawParticles();

  /* Draw sharp particles over the dark navy base */
  ctx.b.save();
  ctx.b.globalCompositeOperation = 'lighter';
  ctx.b.drawImage(canvas.a, 0, 0);
  ctx.b.restore();

  /* Copy particles to the CSS-blurred glow canvas */
  ctx.g.clearRect(0, 0, canvas.g.width, canvas.g.height);
  ctx.g.drawImage(canvas.a, 0, 0);
}

function renderStaticFrame() {
  /* Pre-advance particle lives once so the still image looks nicely populated */
  for (let i = 0; i < particlePropsLength; i += particlePropCount) {
    particleProps[i + 4] = rand(particleProps[i + 5]);
  }
  renderFrame();
}

function draw() {
  if (!isAnimating) return;

  tick++;
  renderFrame();
  animationFrameId = window.requestAnimationFrame(draw);
}

function startAnimation() {
  if (isAnimating || reducedMotionQuery.matches || document.hidden) return;
  isAnimating = true;
  animationFrameId = window.requestAnimationFrame(draw);
}

function stopAnimation() {
  isAnimating = false;
  if (animationFrameId !== null) {
    window.cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
}

function handleVisibilityChange() {
  if (document.hidden) {
    stopAnimation();
  } else {
    startAnimation();
  }
}

function handleReducedMotionChange(event) {
  if (event.matches) {
    stopAnimation();
    renderStaticFrame();
  } else {
    startAnimation();
  }
}

window.addEventListener('load', setup);
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', handleVisibilityChange);

if (typeof reducedMotionQuery.addEventListener === 'function') {
  reducedMotionQuery.addEventListener('change', handleReducedMotionChange);
} else if (typeof reducedMotionQuery.addListener === 'function') {
  /* Older Safari fallback */
  reducedMotionQuery.addListener(handleReducedMotionChange);
}
