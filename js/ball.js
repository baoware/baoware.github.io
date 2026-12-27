// an 8-bit basketball and hoop, pull the ball back and let go to shoot, click to punch it
{
  const gravity = 1100, bounce = 0.72;
  const size = 72, radius = size / 2, pixels = 17;
  const boardX = 16, rimX = 152, middleX = (boardX + rimX) / 2;
  const party = ["#e57200", "#5b7fc7", "#f6c445", "#ff9a5c", "#232d4b"];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function add(tag, name) {
    const el = document.createElement(tag);
    el.className = name;
    document.body.append(el);
    return el;
  }
  const ball = add("canvas", "ball");
  const hoop = add("canvas", "hoop");
  const aim = add("i", "dots");
  const confetti = add("i", "dots");
  ball.width = ball.height = pixels;
  hoop.width = 38;
  hoop.height = 76;
  const ballPen = ball.getContext("2d");
  const hoopPen = hoop.getContext("2d");

  let x = innerWidth * (0.5 + Math.random() * 0.4), y = -radius;
  let vx = 90, vy = 0, turn = 0;
  let rimY, sway = 0;
  let held = null, bits = [], last = 0;

  // the seams turn with the ball, the light stays put
  function ballColor(px, py, angle) {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const u = px * cos + py * sin, v = py * cos - px * sin;
    const outline = Math.hypot(px, py) > 7.4;
    const cross = Math.min(Math.abs(u), Math.abs(v)) < 0.5;
    const curves = Math.abs(Math.hypot(Math.abs(u) - 11, v) - 7) < 0.5;
    if (outline || cross || curves) return "#2a1610";
    if (px + py > 6) return "#c4551a";
    if (Math.hypot(px + 4, py + 4) < 1.5) return "#ffc078";
    return "#ee7f2d";
  }

  function drawBall() {
    const angle = Math.round(turn / Math.PI * 4) * Math.PI / 4;  // 45 degree steps
    for (let px = -8; px <= 8; px++) {
      for (let py = -8; py <= 8; py++) {
        if (Math.hypot(px, py) >= 8.5) continue;
        ballPen.fillStyle = ballColor(px, py, angle);
        ballPen.fillRect(px + 8, py + 8, 1, 1);
      }
    }
    ball.style.transform = `translate(${x - radius}px, ${y - radius}px)`;
  }

  function drawHoop() {
    const box = (color, ...at) => {
      hoopPen.fillStyle = color;
      hoopPen.fillRect(...at);
    };
    hoopPen.clearRect(0, 0, hoop.width, hoop.height);

    // ten strands zigzag down a net that narrows
    for (let row = 0; row < 25; row++) {
      const width = 16 - Math.min(row, 18) * 0.38;
      const swing = Math.sin(sway * 14) * sway * row / 5;
      for (let strand = 0; strand < 10; strand++) {
        const zigzag = Math.abs((strand * 0.4 + row * 0.066) % 4 - 2) - 1;
        box("#a39d94", Math.round(21 + zigzag * width + swing), 51 + row, 1, 1);
      }
    }

    // backboard
    box("#232d4b", 0, 0, 4, 58);
    box("#e8eff4", 0, 1, 3, 56);
    box("#e57200", 0, 29, 3, 2);
    box("#e57200", 0, 46, 3, 2);
    // rim
    box("#9c2c0e", 4, 49, 3, 5);
    box("#9c2c0e", 7, 51, 2, 1);
    box("#d8431f", 4, 49, 34, 2);
    box("#ff7a3d", 4, 49, 34, 1);
  }

  function cheer() {
    bits = Array.from({ length: 60 }, (_, i) => ({
      x: middleX,
      y: rimY,
      vx: Math.random() * 640 - 200,
      vy: -200 - Math.random() * 600,
      color: party[i % party.length],
    }));
  }

  function moveConfetti(dt) {
    for (const b of bits) {
      b.vy = Math.min(b.vy + 1000 * dt, 240);
      b.vx *= 1 - dt;
      b.x += (b.vx + Math.sin(b.y / 25) * 60) * dt;
      b.y += b.vy * dt;
    }
    bits = bits.filter((b) => b.y < innerHeight);
    confetti.style.boxShadow = bits.map((b) => `${b.x}px ${b.y}px ${b.color}`).join();
  }

  function hitPoint(px, py) {
    const distance = Math.hypot(x - px, y - py) || 1;
    if (distance >= radius) return;
    const nx = (x - px) / distance, ny = (y - py) / distance;
    const hit = Math.min(vx * nx + vy * ny, 0) * 1.6;
    x = px + nx * radius;
    y = py + ny * radius;
    vx -= hit * nx;
    vy -= hit * ny;
  }

  function moveBall(dt) {
    const floor = innerHeight - radius, wall = innerWidth - radius;
    const before = y;
    vy += gravity * dt;
    x += vx * dt;
    y += vy * dt;
    turn += vx * dt / radius;
    sway = Math.max(sway - dt, 0);

    if (x < radius || x > wall) {
      x = x < radius ? radius : wall;
      vx *= -bounce;
    }
    if (y < radius) {
      y = radius;
      vy *= -bounce;
    }
    if (y > floor) {
      y = floor;
      vy = vy < 60 ? 0 : -vy * bounce;
      vx *= vy ? 0.92 : 1 - 2 * dt;
    }

    // the backboard is a column of points
    hitPoint(rimX, rimY);
    for (let above = -29; above <= 191; above += 11) hitPoint(boardX, rimY - above);

    // a make, the net slows and centers the ball
    if (before < rimY && y >= rimY && x < rimX) {
      sway = 0.9;
      vx = (middleX - x) * 3;
      vy *= 0.5;
      if (!calm) cheer();
    }
  }

  function step(now) {
    const dt = Math.min(Math.max(now - last, 0) / 1000, 1 / 30);
    last = now;
    if (!held) for (let i = 0; i < 4; i++) moveBall(dt / 4);
    drawBall();
    drawHoop();
    moveConfetti(dt);
    const resting = y === innerHeight - radius && !vy && Math.abs(vx) < 4;
    if (resting && !sway && !bits.length) last = 0;
    else requestAnimationFrame(step);
  }

  function wake() {
    if (last) return;
    last = performance.now();
    requestAnimationFrame(step);
  }

  function placeHoop() {
    rimY = innerHeight - Math.min(innerHeight * 0.6, 440);
    hoop.style.top = rimY - 200 + "px";
    drawHoop();
  }

  // speed for a pull of dx, dy, stronger when the edge of the window leaves little room to pull
  function shot(dx, dy) {
    if (Math.hypot(dx, dy) < 6) return [0, 0];
    const gain = (reach, room) => Math.max(6, reach / Math.max(room, 30));
    const side = dx * gain(innerWidth * 0.9, dx < 0 ? innerWidth - held.x : held.x);
    const up = dy * gain(1300, innerHeight - held.y) - Math.abs(side) * 0.8;  // a flat pull still arcs
    const limit = Math.min(1, 1700 / Math.hypot(side, up));
    return [side * limit, up * limit];
  }

  function drawAim() {
    const path = Array.from({ length: 12 }, (_, i) => {
      const t = 0.05 * (i + 1);
      return `${x + held.vx * t}px ${y + held.vy * t + gravity * t * t / 2}px #ee7f2d`;
    });
    aim.style.boxShadow = held.vx || held.vy ? path.join() : "";
  }

  ball.onpointerdown = (e) => {
    ball.setPointerCapture(e.pointerId);
    held = { x: e.clientX, y: e.clientY, vx: 0, vy: 0 };
  };

  ball.onpointermove = (e) => {
    if (!held) return;
    [held.vx, held.vy] = shot(held.x - e.clientX, held.y - e.clientY);
    drawAim();
  };

  ball.onpointerup = ball.onpointercancel = () => {
    if (!held) return;
    if (held.vx || held.vy) {
      ({ vx, vy } = held);
    } else {
      // a punch, away from the click
      const dx = x - held.x, dy = y - held.y, distance = Math.hypot(dx, dy) || 1;
      vx = dx / distance * 650;
      vy = Math.min(dy / distance * 650, 0) - 550;
    }
    held = null;
    aim.style.boxShadow = "";
    wake();
  };

  onresize = () => {
    placeHoop();
    wake();
  };

  placeHoop();
  if (calm) {
    y = innerHeight - radius;
    drawBall();
  } else {
    wake();
  }
}
