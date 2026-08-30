(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const groundY = 430;

  const screens = {
    menu: document.getElementById("menu"),
    game: document.getElementById("gameScreen"),
    over: document.getElementById("gameOver")
  };

  const scoreEl = document.getElementById("score");
  const levelEl = document.getElementById("level");
  const energyEl = document.getElementById("energy");
  const menuHighScoreEl = document.getElementById("menuHighScore");
  const finalScoreEl = document.getElementById("finalScore");
  const finalBestEl = document.getElementById("finalBest");
  const finalLevelEl = document.getElementById("finalLevel");
  const pauseOverlay = document.getElementById("pauseOverlay");

  let best = 0;
  try {
    const saved = Number(localStorage.getItem("riftRunnerBest") || 0);
    if (Number.isFinite(saved) && saved >= 0 && saved < 1e9) best = Math.floor(saved);
  } catch (_) {}

  menuHighScoreEl.textContent = best;

  const player = {
    x: 170, y: groundY - 86, w: 46, h: 86,
    vy: 0, grounded: true, anim: 0
  };

  let obstacles = [];
  let pickups = [];
  let particles = [];
  let score = 0;
  let energy = 0;
  let level = 1;
  let speed = 6;
  let spawnTimer = 0;
  let pickupTimer = 0;
  let running = false;
  let paused = false;
  let last = 0;
  let worldTime = 0;

  function show(name) {
    Object.values(screens).forEach(s => s.classList.remove("active"));
    screens[name].classList.add("active");
  }

  function resetGame() {
    obstacles = [];
    pickups = [];
    particles = [];
    score = 0;
    energy = 0;
    level = 1;
    speed = 6;
    spawnTimer = 0;
    pickupTimer = 0;
    worldTime = 0;
    player.y = groundY - player.h;
    player.vy = 0;
    player.grounded = true;
    player.anim = 0;
    running = true;
    paused = false;
    pauseOverlay.classList.add("hidden");
    show("game");
    last = performance.now();
    requestAnimationFrame(loop);
  }

  function jump() {
    if (!running || paused || !player.grounded) return;
    player.vy = -17;
    player.grounded = false;
    burst(player.x + 20, groundY, 8);
  }

  function togglePause() {
    if (!running) return;
    paused = !paused;
    pauseOverlay.classList.toggle("hidden", !paused);
    if (!paused) last = performance.now();
  }

  function spawnObstacle() {
    const tall = Math.random() < Math.min(.25 + level * .01, .45);
    const h = tall ? 70 + Math.random() * 35 : 38 + Math.random() * 25;
    const w = 32 + Math.random() * Math.min(32, 8 + level);
    obstacles.push({x: W + 30, y: groundY - h, w, h});
  }

  function spawnPickup() {
    const y = groundY - 90 - Math.random() * 110;
    pickups.push({x: W + 20, y, r: 10, spin: Math.random() * 6.28});
  }

  function burst(x, y, count) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x, y,
        vx: (Math.random() - .5) * 4,
        vy: (Math.random() - .5) * 4,
        life: .5 + Math.random() * .5
      });
    }
  }

  function update(dt) {
    worldTime += dt;
    score += dt * speed * .42;
    level = Math.floor(score / 150) + 1;
    speed = Math.min(15.5, 6 + (level - 1) * .5);

    player.vy += 0.9 * dt;
    player.y += player.vy * dt;
    if (player.y + player.h >= groundY) {
      player.y = groundY - player.h;
      player.vy = 0;
      player.grounded = true;
    }
    player.anim += dt * (player.grounded ? speed * .06 : .02);

    spawnTimer += dt;
    const delay = Math.max(42, 105 - level * 3.5);
    if (spawnTimer >= delay) {
      spawnTimer = 0;
      spawnObstacle();
      if (level >= 5 && Math.random() < .12) spawnObstacle();
    }

    pickupTimer += dt;
    if (pickupTimer >= 85) {
      pickupTimer = 0;
      spawnPickup();
    }

    obstacles.forEach(o => o.x -= speed * dt);
    pickups.forEach(p => { p.x -= speed * dt; p.spin += .12 * dt; });
    particles.forEach(p => {
      p.x += p.vx * dt * 2;
      p.y += p.vy * dt * 2;
      p.life -= .03 * dt;
    });

    obstacles = obstacles.filter(o => o.x + o.w > -50);
    pickups = pickups.filter(p => p.x + p.r > -30);
    particles = particles.filter(p => p.life > 0);

    collide();
    collect();
    updateHud();
  }

  function collide() {
    const a = {x: player.x + 9, y: player.y + 7, w: player.w - 18, h: player.h - 9};
    for (const o of obstacles) {
      if (a.x < o.x + o.w && a.x + a.w > o.x && a.y < o.y + o.h && a.y + a.h > o.y) {
        gameOver();
        return;
      }
    }
  }

  function collect() {
    const cx = player.x + player.w / 2;
    const cy = player.y + player.h / 2;
    pickups = pickups.filter(p => {
      const dx = cx - p.x, dy = cy - p.y;
      if (Math.hypot(dx, dy) < 30) {
        energy++;
        score += 25;
        burst(p.x, p.y, 12);
        return false;
      }
      return true;
    });
  }

  function updateHud() {
    scoreEl.textContent = Math.floor(score);
    levelEl.textContent = level;
    energyEl.textContent = energy;
  }

  function gameOver() {
    if (!running) return;
    running = false;
    const finalScore = Math.floor(score);
    if (finalScore > best) {
      best = finalScore;
      try { localStorage.setItem("riftRunnerBest", String(best)); } catch (_) {}
    }
    finalScoreEl.textContent = finalScore;
    finalBestEl.textContent = best;
    finalLevelEl.textContent = level;
    menuHighScoreEl.textContent = best;
    show("over");
  }

  function draw() {
    drawBackground();
    drawPickups();
    drawObstacles();
    drawPlayer();
    drawParticles();
  }

  function drawBackground() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#080b20");
    g.addColorStop(.65, "#101737");
    g.addColorStop(1, "#070a13");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(0,212,255,.08)";
    ctx.beginPath();
    ctx.arc(760, 130, 150 + Math.sin(worldTime * .03) * 15, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 18; i++) {
      const x = ((i * 79 - worldTime * speed * .7) % (W + 80) + W + 80) % (W + 80);
      const h = 60 + (i * 31) % 130;
      ctx.fillStyle = i % 3 === 0 ? "#111a35" : "#0d142b";
      ctx.fillRect(x, groundY - h, 55 + (i % 4) * 14, h);
      ctx.fillStyle = "rgba(0,212,255,.16)";
      for (let wy = groundY - h + 20; wy < groundY - 10; wy += 25) {
        ctx.fillRect(x + 10, wy, 5, 8);
      }
    }

    ctx.fillStyle = "#080b12";
    ctx.fillRect(0, groundY, W, H - groundY);
    ctx.fillStyle = "rgba(0,212,255,.25)";
    ctx.fillRect(0, groundY, W, 3);

    for (let x = -50; x < W + 100; x += 70) {
      const sx = x - ((worldTime * speed * 1.8) % 70);
      ctx.fillStyle = "rgba(255,255,255,.08)";
      ctx.fillRect(sx, groundY + 35, 30, 3);
    }
  }

  function drawPlayer() {
    const x = player.x, y = player.y;
    const run = player.grounded ? Math.sin(player.anim) : 0;
    const leg1 = run * 17, leg2 = -run * 17;
    const arm1 = -run * 11, arm2 = run * 11;

    ctx.fillStyle = "rgba(0,0,0,.4)";
    ctx.beginPath();
    ctx.ellipse(x + 24, groundY + 5, 32, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineCap = "round";
    ctx.lineWidth = 11;
    ctx.strokeStyle = "#252b39";
    ctx.beginPath();
    ctx.moveTo(x + 18, y + 58);
    ctx.lineTo(x + 8 + leg1, y + 84);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 31, y + 58);
    ctx.lineTo(x + 43 + leg2, y + 84);
    ctx.stroke();

    ctx.fillStyle = "#0b0d12";
    ctx.beginPath();
    ctx.ellipse(x + 7 + leg1, y + 86, 16, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 44 + leg2, y + 86, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#b87550";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 30);
    ctx.lineTo(x - 2 + arm1, y + 51);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 36, y + 30);
    ctx.lineTo(x + 51 + arm2, y + 50);
    ctx.stroke();

    const body = ctx.createLinearGradient(x, y + 20, x + 40, y + 65);
    body.addColorStop(0, "#40a9ff");
    body.addColorStop(1, "#193f91");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.roundRect(x + 8, y + 22, 31, 42, 9);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,.18)";
    ctx.fillRect(x + 14, y + 28, 4, 28);

    ctx.fillStyle = "#b87550";
    ctx.fillRect(x + 19, y + 14, 12, 12);

    ctx.fillStyle = "#d79b6c";
    ctx.beginPath();
    ctx.arc(x + 25, y + 9, 19, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#191219";
    ctx.beginPath();
    ctx.arc(x + 25, y + 3, 19, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + 6, y + 3, 7, 15);

    ctx.fillStyle = "#151822";
    ctx.beginPath();
    ctx.arc(x + 33, y + 10, 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#8e583f";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x + 34, y + 18, 5, 0, Math.PI);
    ctx.stroke();

    ctx.fillStyle = "rgba(120,230,255,.35)";
    ctx.beginPath();
    ctx.arc(x + 12, y + 38, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawObstacles() {
    for (const o of obstacles) {
      ctx.fillStyle = "rgba(0,0,0,.35)";
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, groundY + 5, o.w * .7, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      const g = ctx.createLinearGradient(o.x, o.y, o.x + o.w, o.y + o.h);
      g.addColorStop(0, "#ff3f76");
      g.addColorStop(1, "#6b164a");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(o.x, o.y, o.w, o.h, 7);
      ctx.fill();

      ctx.fillStyle = "rgba(255,255,255,.2)";
      ctx.fillRect(o.x + 7, o.y + 8, 4, Math.max(10, o.h - 20));
    }
  }

  function drawPickups() {
    for (const p of pickups) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.sin(p.spin) * .2);
      ctx.shadowBlur = 18;
      ctx.shadowColor = "#00eaff";
      ctx.fillStyle = "#75f5ff";
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawParticles() {
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = "#75f5ff";
      ctx.fillRect(p.x, p.y, 3, 3);
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    if (!running) return;
    const dt = Math.min(2, (now - last) / 16.6667);
    last = now;
    if (!paused) update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  document.getElementById("playBtn").addEventListener("click", resetGame);
  document.getElementById("againBtn").addEventListener("click", resetGame);
  document.getElementById("menuBtn").addEventListener("click", () => show("menu"));
  document.getElementById("howBtn").addEventListener("click", () => {
    document.getElementById("howPanel").classList.toggle("hidden");
  });
  document.getElementById("jumpBtn").addEventListener("pointerdown", e => {
    e.preventDefault();
    jump();
  });
  document.getElementById("pauseBtn").addEventListener("click", togglePause);
  document.getElementById("resumeBtn").addEventListener("click", togglePause);
  document.getElementById("quitBtn").addEventListener("click", () => {
    paused = false;
    running = false;
    pauseOverlay.classList.add("hidden");
    show("menu");
  });
  document.addEventListener("keydown", e => {
    if (e.code === "Space" || e.code === "ArrowUp") {
      e.preventDefault();
      jump();
    } else if (e.code === "KeyP") {
      togglePause();
    }
  });

  show("menu");
})();
