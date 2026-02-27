const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const livesEl = document.getElementById("lives");
const levelEl = document.getElementById("level");
const statusEl = document.getElementById("status");

const TILE = 20;
const HUD_HEIGHT = 60;
const WIDTH = 28;
const HEIGHT = 28;

const MAP_ROWS = [
  "############################",
  "#............##............#",
  "#.####.#####.##.#####.####.#",
  "#o####.#####.##.#####.####o#",
  "#.####.#####.##.#####.####.#",
  "#..........................#",
  "#.####.##.########.##.####.#",
  "#.####.##.########.##.####.#",
  "#......##....##....##......#",
  "######.##### ## #####.######",
  "     #.##### ## #####.#     ",
  "     #.##          ##.#     ",
  "     #.## ###--### ##.#     ",
  "######.## #      # ##.######",
  "      .   #      #   .      ",
  "######.## #      # ##.######",
  "     #.## ######## ##.#     ",
  "     #.##          ##.#     ",
  "     #.## ######## ##.#     ",
  "######.## ######## ##.######",
  "#............##............#",
  "#.####.#####.##.#####.####.#",
  "#o..##................##..o#",
  "###.##.##.########.##.##.###",
  "#......##....##....##......#",
  "#.##########.##.##########.#",
  "#..........................#",
  "############################",
];

const DIRS = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
};

const game = {
  map: [],
  pellets: 0,
  score: 0,
  level: 1,
  lives: 3,
  running: false,
  over: false,
  tickMs: 100,
  pacman: {
    x: 14,
    y: 23,
    dir: "left",
    nextDir: "left",
    mouthOpen: true,
  },
  ghosts: [],
};

function cloneMap() {
  game.map = MAP_ROWS.map((row) => row.split(""));
  game.pellets = game.map.flat().filter((cell) => cell === "." || cell === "o").length;
}

function createGhost(name, color, x, y) {
  return {
    name,
    color,
    x,
    y,
    dir: "left",
    frightened: false,
    frightenedTimer: 0,
  };
}

function resetEntities() {
  game.pacman = { x: 14, y: 23, dir: "left", nextDir: "left", mouthOpen: true };
  game.ghosts = [
    createGhost("blinky", "#ff4b4b", 13, 14),
    createGhost("pinky", "#ff8fd0", 14, 14),
    createGhost("inky", "#6de5ff", 13, 15),
    createGhost("clyde", "#ffb454", 14, 15),
  ];
}

function canMove(x, y) {
  if (y < 0 || y >= game.map.length) return false;
  if (x < 0 || x >= WIDTH) return false;
  const cell = game.map[y][x];
  return cell !== "#" && cell !== "-";
}

function warp(entity) {
  if (entity.x < 0) entity.x = WIDTH - 1;
  if (entity.x >= WIDTH) entity.x = 0;
}

function movePacman() {
  const pac = game.pacman;
  const wanted = DIRS[pac.nextDir];
  if (wanted && canMove(pac.x + wanted.x, pac.y + wanted.y)) {
    pac.dir = pac.nextDir;
  }

  const move = DIRS[pac.dir];
  if (move && canMove(pac.x + move.x, pac.y + move.y)) {
    pac.x += move.x;
    pac.y += move.y;
    warp(pac);
  }

  pac.mouthOpen = !pac.mouthOpen;
  eatAt(pac.x, pac.y);
}

function eatAt(x, y) {
  const cell = game.map[y]?.[x];
  if (cell === ".") {
    game.map[y][x] = " ";
    game.score += 10;
    game.pellets -= 1;
  } else if (cell === "o") {
    game.map[y][x] = " ";
    game.score += 50;
    game.pellets -= 1;
    game.ghosts.forEach((ghost) => {
      ghost.frightened = true;
      ghost.frightenedTimer = 40;
    });
  }

  if (game.pellets === 0) {
    game.level += 1;
    game.tickMs = Math.max(60, game.tickMs - 6);
    cloneMap();
    resetEntities();
    statusEl.textContent = `Level ${game.level}!`; 
  }
}

function ghostOptions(ghost) {
  return Object.entries(DIRS)
    .filter(([name, d]) => canMove(ghost.x + d.x, ghost.y + d.y))
    .filter(([name]) => !isOpposite(name, ghost.dir));
}

function isOpposite(a, b) {
  return (
    (a === "left" && b === "right") ||
    (a === "right" && b === "left") ||
    (a === "up" && b === "down") ||
    (a === "down" && b === "up")
  );
}

function chooseGhostDirection(ghost) {
  const options = ghostOptions(ghost);
  if (!options.length) {
    ghost.dir = oppositeOf(ghost.dir);
    return;
  }

  const target = ghost.frightened
    ? { x: Math.floor(Math.random() * WIDTH), y: Math.floor(Math.random() * HEIGHT) }
    : game.pacman;

  options.sort(([, a], [, b]) => {
    const da = Math.abs(ghost.x + a.x - target.x) + Math.abs(ghost.y + a.y - target.y);
    const db = Math.abs(ghost.x + b.x - target.x) + Math.abs(ghost.y + b.y - target.y);
    return da - db;
  });
  ghost.dir = options[0][0];
}

function oppositeOf(dir) {
  if (dir === "left") return "right";
  if (dir === "right") return "left";
  if (dir === "up") return "down";
  return "up";
}

function moveGhosts() {
  game.ghosts.forEach((ghost) => {
    if (Math.random() < 0.2) chooseGhostDirection(ghost);

    const d = DIRS[ghost.dir];
    if (!canMove(ghost.x + d.x, ghost.y + d.y)) chooseGhostDirection(ghost);

    const move = DIRS[ghost.dir];
    if (canMove(ghost.x + move.x, ghost.y + move.y)) {
      ghost.x += move.x;
      ghost.y += move.y;
      warp(ghost);
    }

    if (ghost.frightenedTimer > 0) {
      ghost.frightenedTimer -= 1;
      if (ghost.frightenedTimer === 0) ghost.frightened = false;
    }
  });
}

function checkCollisions() {
  const pac = game.pacman;
  game.ghosts.forEach((ghost) => {
    if (ghost.x === pac.x && ghost.y === pac.y) {
      if (ghost.frightened) {
        game.score += 200;
        ghost.x = 13;
        ghost.y = 14;
        ghost.frightened = false;
        ghost.frightenedTimer = 0;
      } else {
        game.lives -= 1;
        if (game.lives <= 0) {
          game.running = false;
          game.over = true;
          statusEl.textContent = "Game over — press R to restart";
        } else {
          resetEntities();
          statusEl.textContent = "Ouch! Keep going.";
        }
      }
    }
  });
}

function drawMap() {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < game.map.length; y += 1) {
    for (let x = 0; x < game.map[y].length; x += 1) {
      const cell = game.map[y][x];
      const px = x * TILE;
      const py = y * TILE + HUD_HEIGHT;

      if (cell === "#") {
        ctx.fillStyle = "#2743ff";
        ctx.fillRect(px, py, TILE, TILE);
      } else if (cell === ".") {
        ctx.fillStyle = "#fff5c2";
        ctx.beginPath();
        ctx.arc(px + TILE / 2, py + TILE / 2, 2.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (cell === "o") {
        ctx.fillStyle = "#fff5c2";
        ctx.beginPath();
        ctx.arc(px + TILE / 2, py + TILE / 2, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawPacman() {
  const pac = game.pacman;
  const x = pac.x * TILE + TILE / 2;
  const y = pac.y * TILE + TILE / 2 + HUD_HEIGHT;

  let angle = 0;
  if (pac.dir === "right") angle = 0;
  else if (pac.dir === "left") angle = Math.PI;
  else if (pac.dir === "up") angle = -Math.PI / 2;
  else angle = Math.PI / 2;

  const mouth = pac.mouthOpen ? 0.26 : 0.08;
  ctx.fillStyle = "#ffe24a";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, 8.5, angle + mouth, angle + Math.PI * 2 - mouth);
  ctx.closePath();
  ctx.fill();
}

function drawGhost(ghost) {
  const x = ghost.x * TILE + 3;
  const y = ghost.y * TILE + 3 + HUD_HEIGHT;
  const color = ghost.frightened ? "#3b6fff" : ghost.color;

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x + 7, y + 7, 7, Math.PI, 0);
  ctx.rect(x, y + 7, 14, 7);
  ctx.fill();

  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(x + 5, y + 7, 2, 0, Math.PI * 2);
  ctx.arc(x + 9, y + 7, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawHud() {
  ctx.fillStyle = "#060a1f";
  ctx.fillRect(0, 0, canvas.width, HUD_HEIGHT);

  ctx.fillStyle = "#c5d1ff";
  ctx.font = "18px Segoe UI";
  ctx.fillText(`Score: ${game.score}`, 12, 26);
  ctx.fillText(`Lives: ${game.lives}`, 220, 26);
  ctx.fillText(`Level: ${game.level}`, 410, 26);
}

function render() {
  drawMap();
  drawHud();
  drawPacman();
  game.ghosts.forEach(drawGhost);

  scoreEl.textContent = String(game.score);
  livesEl.textContent = String(game.lives);
  levelEl.textContent = String(game.level);
}

function tick() {
  if (!game.running) {
    render();
    return;
  }

  movePacman();
  moveGhosts();
  checkCollisions();
  render();
}

function gameLoop() {
  tick();
  setTimeout(gameLoop, game.tickMs);
}

function restartGame() {
  game.score = 0;
  game.level = 1;
  game.lives = 3;
  game.tickMs = 100;
  game.over = false;
  cloneMap();
  resetEntities();
  game.running = true;
  statusEl.textContent = "Game running";
}

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "arrowleft" || key === "a") game.pacman.nextDir = "left";
  if (key === "arrowright" || key === "d") game.pacman.nextDir = "right";
  if (key === "arrowup" || key === "w") game.pacman.nextDir = "up";
  if (key === "arrowdown" || key === "s") game.pacman.nextDir = "down";

  if (key === " ") {
    event.preventDefault();
    if (game.over) restartGame();
    game.running = !game.running;
    statusEl.textContent = game.running ? "Game running" : "Paused";
  }

  if (key === "r") {
    restartGame();
  }
});

cloneMap();
resetEntities();
render();
gameLoop();
