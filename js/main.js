(function () {
  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d");
  const captionEl = document.getElementById("caption");
  const topBarEl = document.getElementById("topBar");
  const replayBtn = document.getElementById("replayBtn");

  let W = 0;
  let H = 0;
  let dpr = 1;
  let viewScale = 1;
  let centerY = 0;

  let particles = [];
  let ambientStars = [];
  let startTime = 0;
  let maxEndTime = 0;
  let uiShown = false;

  // Состояние 3D-вращения и интерактивного управления
  let rotY = 0;
  let autoSpinSpeed = 0.00032; // плавное вращение
  let isDragging = false;
  let lastPointerX = 0;
  let dragVelocity = 0;

  function randomEdgePoint() {
    const side = Math.floor(Math.random() * 4);
    const margin = 45;
    switch (side) {
      case 0: return { x: Math.random() * W, y: -margin - Math.random() * 110 };
      case 1: return { x: W + margin + Math.random() * 110, y: Math.random() * H };
      case 2: return { x: Math.random() * W, y: H + margin + Math.random() * 110 };
      default: return { x: -margin - Math.random() * 110, y: Math.random() * H };
    }
  }

  function buildScene() {
    const model = window.GypsophilaBuilder.buildBouquet3D();
    particles = [];
    ambientStars = [];
    uiShown = false;
    rotY = -0.35;
    dragVelocity = 0;
    startTime = performance.now();
    maxEndTime = 0;

    captionEl.classList.remove("visible");
    topBarEl.classList.remove("visible");

    for (const pt of model) {
      const edge = randomEdgePoint();
      const endT = pt.delay + pt.duration;
      if (endT > maxEndTime) maxEndTime = endT;

      particles.push({
        ...pt,
        startX: edge.x,
        startY: edge.y,
        ctrlX: (Math.random() - 0.5) * Math.min(W, H) * 0.55,
        ctrlY: (Math.random() - 0.5) * Math.min(W, H) * 0.55,
        screenX: edge.x,
        screenY: edge.y,
        depth: 0,
        perspScale: 1,
        drawAlpha: 0
      });
    }

    for (let i = 0; i < 42; i++) {
      ambientStars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        char: Math.random() < 0.55 ? "·" : "✦",
        size: 8 + Math.random() * 6,
        phase: Math.random() * Math.PI * 2,
        speed: 0.7 + Math.random() * 1.4,
        driftY: -0.07 - Math.random() * 0.14
      });
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // На телефоне (узкий экран) букет точно по центру с запасом под подпись снизу
    const isMobile = W < 600;
    const usableW = W * (isMobile ? 0.88 : 0.75);
    const usableH = H * (isMobile ? 0.68 : 0.74);
    viewScale = Math.min(usableW / 340, usableH / 380);
    viewScale = Math.max(0.55, Math.min(viewScale, 1.45));

    // Центр экрана (чуть выше геометрического центра на мобильных, чтобы подпись внизу не перекрывала стебли)
    centerY = isMobile ? H * 0.46 : H * 0.48;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  let lastFrame = performance.now();

  function animate(now) {
    const dt = Math.min(40, now - lastFrame);
    lastFrame = now;
    const elapsed = now - startTime;

    // Плавное вращение вокруг оси Y + инерция после свайпа/перетаскивания
    if (!isDragging) {
      rotY += autoSpinSpeed * dt + dragVelocity;
      dragVelocity *= 0.94;
    }

    // Небольшой естественный наклон вперёд, чтобы букет смотрелся объёмно
    const tiltX = 0.14 + Math.sin(now * 0.0007) * 0.035;
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const cosX = Math.cos(tiltX);
    const sinX = Math.sin(tiltX);

    const fov = 720;
    const cameraZ = 560;
    const cx = W * 0.5;

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.fillStyle = elapsed < 3800 ? "rgba(5, 5, 9, 0.30)" : "rgba(5, 5, 9, 0.52)";
    ctx.fillRect(0, 0, W, H);

    // Фоновые мерцающие искорки
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const star of ambientStars) {
      star.y += star.driftY;
      if (star.y < -12) star.y = H + 12;
      const a = 0.10 + 0.22 * (0.5 + 0.5 * Math.sin(now * 0.0014 * star.speed + star.phase));
      ctx.fillStyle = `rgba(255, 224, 238, ${a.toFixed(3)})`;
      ctx.font = `${star.size}px "Courier New", monospace`;
      ctx.fillText(star.char, star.x, star.y);
    }

    const visibleParticles = [];

    for (const p of particles) {
      if (elapsed < p.delay) continue;

      const rawT = Math.min(1, (elapsed - p.delay) / p.duration);
      const t = easeOutCubic(rawT);

      // Лёгкое дыхание/покачивание веточек на ветру
      const swayX = Math.sin(now * 0.0015 + p.y * 0.015) * 3.8 * p.swayFactor * t;
      const swayZ = Math.cos(now * 0.0012 + p.x * 0.015) * 3.2 * p.swayFactor * t;

      const lx = (p.x + swayX) * viewScale;
      const ly = p.y * viewScale;
      const lz = (p.z + swayZ) * viewScale;

      // 3D-поворот вокруг Y, затем лёгкий наклон вокруг X
      const rx = lx * cosY - lz * sinY;
      const rz1 = lx * sinY + lz * cosY;
      const ry = ly * cosX - rz1 * sinX;
      const rz = ly * sinX + rz1 * cosX;

      const persp = fov / (fov + rz + cameraZ * 0.35);
      const targetX = cx + rx * persp;
      const targetY = centerY + ry * persp;

      // Плавный полёт со всех краёв экрана к 3D-позиции
      const mt = 1 - t;
      const midX = (p.startX + targetX) * 0.5 + p.ctrlX;
      const midY = (p.startY + targetY) * 0.5 + p.ctrlY;

      p.screenX = mt * mt * p.startX + 2 * mt * t * midX + t * t * targetX;
      p.screenY = mt * mt * p.startY + 2 * mt * t * midY + t * t * targetY;
      p.depth = rz;
      p.perspScale = persp;

      // Глубинное затухание: дальние символы чуть приглушены, передние — ярче
      const depthFade = Math.max(0.42, Math.min(1.08, 0.78 - (rz / (220 * viewScale)) * 0.32));
      const twinkle = p.layer === "blossom"
        ? 0.80 + 0.20 * Math.sin(now * 0.002 * p.twinkleSpeed + p.phase)
        : 1;

      p.drawAlpha = Math.min(1, rawT * 1.8) * p.alpha * depthFade * twinkle;
      visibleParticles.push(p);
    }

    // Сортировка по глубине (от дальних к ближним), чтобы передние цветы перекрывали задние
    visibleParticles.sort((a, b) => b.depth - a.depth);

    for (const p of visibleParticles) {
      const fontSize = Math.max(6, p.size * viewScale * p.perspScale);
      ctx.globalAlpha = p.drawAlpha;
      ctx.font = `${fontSize.toFixed(1)}px "Courier New", monospace`;
      ctx.fillStyle = p.color;

      if (p.layer === "blossom") {
        ctx.shadowColor = p.glow;
        ctx.shadowBlur = p.depth < 0 ? 11 : 5;
      } else if (p.layer === "ribbon") {
        ctx.shadowColor = p.glow;
        ctx.shadowBlur = 8;
      } else {
        ctx.shadowBlur = 0;
      }

      ctx.fillText(p.char, p.screenX, p.screenY);
    }

    if (!uiShown && elapsed > maxEndTime - 350) {
      uiShown = true;
      captionEl.classList.add("visible");
      topBarEl.classList.add("visible");
    }

    requestAnimationFrame(animate);
  }

  // Интерактивное вращение мышкой и пальцем
  canvas.addEventListener("pointerdown", (e) => {
    isDragging = true;
    lastPointerX = e.clientX;
    dragVelocity = 0;
  });

  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPointerX;
    lastPointerX = e.clientX;
    const deltaRot = dx * 0.0075;
    rotY += deltaRot;
    dragVelocity = deltaRot * 0.65;
  });

  window.addEventListener("pointerup", () => {
    isDragging = false;
  });

  window.addEventListener("pointercancel", () => {
    isDragging = false;
  });

  replayBtn.addEventListener("click", () => {
    buildScene();
  });

  window.addEventListener("resize", () => {
    resize();
  });

  resize();
  buildScene();
  requestAnimationFrame(animate);
})();
