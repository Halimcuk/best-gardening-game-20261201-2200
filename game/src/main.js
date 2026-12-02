// Sunpatch Garden — main.js
// One job: boot the game, run the loop, and switch screens (title, play,
// season summary, Master Gardener). The rules live in world.js, the
// pictures in render.js, the clicks in input.js.

import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';
import { GardenWorld } from './world.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { makeSound } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const context = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 20261201);
const shot = params.get('shot');
const world = new GardenWorld(seed);
const sound = makeSound();

let screen = 'title';
let lastTime = 0;

if (shot) {
  const staged = stageShot(shot, world);
  screen = staged.screen;
}

function announce() {
  statusLine.textContent = `Sunpatch Garden. Day ${world.dayInSeason()} of ${world.season().name}, `
    + `${world.coins} coins, ${world.harvests} harvests. ${world.message}`;
}

const hooks = {
  screen: () => screen,
  sound: (name) => sound.play(name),
  toggleMute() {
    const muted = sound.toggleMute();
    world.say(muted ? 'Sound off.' : 'Sound on.');
  },
  advance() {
    if (screen === 'title') {
      screen = 'play';
      sound.play('day');
    } else if (screen === 'summary') {
      world.summary = null;
      screen = 'play';
    } else if (screen === 'master') {
      screen = 'play';
    }
    announce();
  },
  endDay() {
    const result = world.endDay();
    sound.play('day');
    if (result === 'season') screen = 'summary';
    else if (world.isMaster() && !world.masterShown) {
      world.masterShown = true;
      screen = 'master';
      sound.play('harvest');
    }
    announce();
  },
};

const inputState = attachInput(canvas, world, hooks);

function resize() {
  const scale = Math.min(window.innerWidth / CANVAS_WIDTH, window.innerHeight / CANVAS_HEIGHT);
  canvas.style.width = `${Math.floor(CANVAS_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(CANVAS_HEIGHT * scale)}px`;
}

window.addEventListener('resize', resize);
resize();

function frame(time) {
  const dt = Math.min(0.05, (time - lastTime) / 1000 || 0);
  lastTime = time;
  world.tickFx(dt);
  context.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawGame(context, world, {
    screen,
    mouse: inputState.mouse,
    hoverPlot: inputState.hoverPlot,
    hoverWell: inputState.hoverWell,
    muted: sound.isMuted(),
  });
  requestAnimationFrame(frame);
}

announce();
requestAnimationFrame(frame);
