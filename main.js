// Minimal game loop scaffold for quick testing
(function() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const healthEl = document.getElementById('health');
  const waveEl = document.getElementById('wave');
  const enemiesEl = document.getElementById('enemies');
  const bulletsEl = document.getElementById('bullets');
  const fpsEl = document.getElementById('fps');

  let running = true;
  let last = performance.now();
  let frames = 0;
  let fpsTimer = 0;

  const state = {
    player: { x: 100, y: 100, r: 10, speed: 180 },
    bullets: [],
    enemies: [],
    score: 0,
    health: 100,
    wave: 1,
    input: { up: false, down: false, left: false, right: false, shoot: false }
  };

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = Math.floor(rect.width);
    canvas.height = Math.floor(rect.height);
  }
  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();

  // Input
  const keymap = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
    Space: 'shoot', KeyP: 'pause', KeyR: 'restart'
  };
  document.addEventListener('keydown', (e) => {
    const k = keymap[e.code];
    if (!k) return;
    if (k === 'pause') { running = !running; e.preventDefault(); return; }
    if (k === 'restart') { restart(); e.preventDefault(); return; }
    state.input[k] = true; e.preventDefault();
  });
  document.addEventListener('keyup', (e) => {
    const k = keymap[e.code];
    if (!k) return;
    state.input[k] = false; e.preventDefault();
  });

  document.getElementById('btn-pause').addEventListener('click', () => { running = !running; });
  document.getElementById('btn-restart').addEventListener('click', restart);

  function restart() {
    state.player.x = canvas.width / 2; state.player.y = canvas.height / 2;
    state.bullets.length = 0; state.enemies.length = 0;
    state.score = 0; state.health = 100; state.wave = 1;
  }
  restart();

  function spawnEnemy() {
    const side = Math.floor(Math.random() * 4);
    const margin = 30;
    let x=0, y=0;
    if (side === 0) { x = Math.random()*canvas.width; y = -margin; }
    if (side === 1) { x = canvas.width+margin; y = Math.random()*canvas.height; }
    if (side === 2) { x = Math.random()*canvas.width; y = canvas.height+margin; }
    if (side === 3) { x = -margin; y = Math.random()*canvas.height; }
    state.enemies.push({ x, y, r: 10, speed: 60 + Math.random()*60 });
  }

  let enemyTimer = 0;
  function update(dt) {
    const p = state.player;
    const v = p.speed;
    const input = state.input;
    if (input.up) p.y -= v * dt;
    if (input.down) p.y += v * dt;
    if (input.left) p.x -= v * dt;
    if (input.right) p.x += v * dt;
    p.x = Math.max(p.r, Math.min(canvas.width - p.r, p.x));
    p.y = Math.max(p.r, Math.min(canvas.height - p.r, p.y));

    // Shooting
    if (input.shoot) {
      if (state.bullets.length === 0 || (performance.now() - state.bullets[state.bullets.length-1].t) > 120) {
        state.bullets.push({ x: p.x, y: p.y - p.r, vx: 0, vy: -380, r: 3, t: performance.now() });
      }
    }

    // Bullets
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const b = state.bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y < -10 || b.x < -10 || b.x > canvas.width + 10) state.bullets.splice(i, 1);
    }

    // Enemies
    enemyTimer += dt;
    const spawnInterval = Math.max(0.25, 1.2 - state.wave * 0.1);
    if (enemyTimer > spawnInterval) { enemyTimer = 0; spawnEnemy(); }
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      const dx = state.player.x - e.x; const dy = state.player.y - e.y;
      const len = Math.hypot(dx, dy) || 1;
      e.x += (dx/len) * e.speed * dt; e.y += (dy/len) * e.speed * dt;

      // Collide with player
      const dist = Math.hypot(e.x - p.x, e.y - p.y);
      if (dist < e.r + p.r) {
        state.health -= 10; state.enemies.splice(i, 1);
        if (state.health <= 0) { running = false; }
        continue;
      }

      // Collide with bullets
      for (let j = state.bullets.length - 1; j >= 0; j--) {
        const b = state.bullets[j];
        const d = Math.hypot(e.x - b.x, e.y - b.y);
        if (d < e.r + b.r) {
          state.bullets.splice(j, 1);
          state.enemies.splice(i, 1);
          state.score += 10;
          if (state.score % 100 === 0) state.wave++;
          break;
        }
      }
    }

    // Stats/HUD
    scoreEl.textContent = state.score;
    healthEl.textContent = Math.max(0, state.health);
    waveEl.textContent = state.wave;
    enemiesEl.textContent = state.enemies.length;
    bulletsEl.textContent = state.bullets.length;
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Player
    ctx.fillStyle = '#5ac8fa';
    ctx.beginPath(); ctx.arc(state.player.x, state.player.y, state.player.r, 0, Math.PI*2); ctx.fill();
    // Bullets
    ctx.fillStyle = '#ffd166';
    for (const b of state.bullets) { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI*2); ctx.fill(); }
    // Enemies
    ctx.fillStyle = '#ff6b6b';
    for (const e of state.enemies) { ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI*2); ctx.fill(); }
  }

  function loop(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;

    if (running) {
      update(dt);
      draw();
    }

    frames++; fpsTimer += dt;
    if (fpsTimer >= 0.5) { fpsEl.textContent = Math.round(frames / fpsTimer); frames = 0; fpsTimer = 0; }
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
