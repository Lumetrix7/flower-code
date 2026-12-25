/**
 * Процедурный 3D-генератор букета гипсофил из символов.
 * Координаты строятся в 3D-пространстве (x, y, z) вокруг центра (0, 0, 0),
 * чтобы букет идеально центрировался на любом экране — от телефона до монитора.
 */
window.GypsophilaBuilder = (function () {
  function createRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function buildBouquet3D() {
    const rng = createRng(20261225);
    const points = [];

    const stemColors = ["#265c44", "#2d6a4f", "#40916c", "#52b788", "#74c69d"];
    const leafChars = ["|", "/", "\\", "i", ":", ";", "v", "y"];

    // Палитра гипсофилы: снежно-белый, кремовый, нежно-розовый и лёгкий сиреневый оттенок
    const blossomPalette = [
      { color: "#ffffff", glow: "#ffd6e7", weight: 0.44 },
      { color: "#fff6f9", glow: "#ffb8d0", weight: 0.24 },
      { color: "#ffd4e3", glow: "#ff8ab5", weight: 0.17 },
      { color: "#ffb8d0", glow: "#ff669e", weight: 0.10 },
      { color: "#f3dcff", glow: "#d89eff", weight: 0.05 }
    ];

    const openFlorets = ["*", "✿", "❀", "✦", "✶"];
    const budFlorets = ["·", "°", "o", "+", "∗"];

    function pickBlossomColor() {
      const r = rng();
      let acc = 0;
      for (const item of blossomPalette) {
        acc += item.weight;
        if (r <= acc) return item;
      }
      return blossomPalette[0];
    }

    // Вертикальные границы букета в локальных единицах (центр по Y = 0)
    // Стебли снизу (+175), шапка цветов сверху (-175)
    const baseY = 175;
    const branchTips = [];

    // 1. 3D-стебли, расходящиеся объёмным пучком (в 360 градусов по X/Z)
    const stemRings = [
      { count: 1, radiusAngle: 0.04, lenBase: 265 },
      { count: 6, radiusAngle: 0.30, lenBase: 250 },
      { count: 10, radiusAngle: 0.56, lenBase: 225 }
    ];

    for (const ring of stemRings) {
      for (let i = 0; i < ring.count; i++) {
        const azimuth = (i / ring.count) * Math.PI * 2 + (rng() - 0.5) * 0.35;
        const tilt = ring.radiusAngle + (rng() - 0.5) * 0.08;
        const stemLen = ring.lenBase + (rng() - 0.5) * 35;

        const sx = Math.cos(azimuth) * 6;
        const sz = Math.sin(azimuth) * 6;
        const sy = baseY;

        const ex = Math.sin(tilt) * Math.cos(azimuth) * stemLen;
        const ez = Math.sin(tilt) * Math.sin(azimuth) * stemLen;
        const ey = baseY - Math.cos(tilt) * stemLen;

        // Изгиб стебля наружу
        const cx = (sx + ex) * 0.5 + Math.cos(azimuth) * 16;
        const cz = (sz + ez) * 0.5 + Math.sin(azimuth) * 16;
        const cy = (sy + ey) * 0.5 - 12;

        const steps = Math.floor(stemLen / 10);
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const mt = 1 - t;
          const x = mt * mt * sx + 2 * mt * t * cx + t * t * ex;
          const y = mt * mt * sy + 2 * mt * t * cy + t * t * ey;
          const z = mt * mt * sz + 2 * mt * t * cz + t * t * ez;

          const ch = t > 0.62 && rng() < 0.35
            ? leafChars[Math.floor(rng() * leafChars.length)]
            : "|";

          points.push({
            x,
            y,
            z,
            char: ch,
            color: stemColors[Math.floor(rng() * stemColors.length)],
            glow: "#2d6a4f",
            size: 10.5 + rng() * 2.5,
            delay: rng() * 750,
            duration: 2100 + rng() * 800,
            layer: "stem",
            swayFactor: Math.pow(t, 1.3),
            alpha: 0.92,
            phase: rng() * Math.PI * 2,
            twinkleSpeed: 1
          });

          // Мелкие веточки-разветвления в верхней половине стебля
          if (t > 0.44 && t < 0.92 && rng() < 0.34) {
            const subAzimuth = azimuth + (rng() < 0.5 ? -1 : 1) * (0.55 + rng() * 0.85);
            const subTilt = tilt + 0.25 + rng() * 0.35;
            const subLen = 42 + rng() * 52;

            const subEx = x + Math.sin(subTilt) * Math.cos(subAzimuth) * subLen;
            const subEz = z + Math.sin(subTilt) * Math.sin(subAzimuth) * subLen;
            const subEy = y - Math.cos(subTilt) * subLen;

            const subSteps = Math.max(3, Math.floor(subLen / 11));
            for (let k = 1; k <= subSteps; k++) {
              const st = k / subSteps;
              points.push({
                x: x + (subEx - x) * st,
                y: y + (subEy - y) * st,
                z: z + (subEz - z) * st,
                char: rng() < 0.5 ? "/" : "\\",
                color: stemColors[Math.floor(rng() * stemColors.length)],
                glow: "#40916c",
                size: 9.5 + rng() * 2,
                delay: 180 + rng() * 750,
                duration: 2100 + rng() * 800,
                layer: "stem",
                swayFactor: Math.pow(t, 1.2) + st * 0.22,
                alpha: 0.85,
                phase: rng() * Math.PI * 2,
                twinkleSpeed: 1
              });
            }

            branchTips.push({
              x: subEx,
              y: subEy,
              z: subEz,
              sway: Math.pow(t, 1.2) + 0.22,
              radius: 22 + rng() * 18
            });
          }
        }

        branchTips.push({
          x: ex,
          y: ey,
          z: ez,
          sway: 1.0,
          radius: 25 + rng() * 20
        });
      }
    }

    // 2. Объёмные 3D-облачка соцветий гипсофилы на кончиках веточек
    for (const tip of branchTips) {
      const floretCount = 14 + Math.floor(rng() * 14);
      for (let f = 0; f < floretCount; f++) {
        // Равномерное распределение внутри 3D-сферы (облачка)
        const u = rng();
        const v = rng();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);
        const r = Math.pow(rng(), 0.55) * tip.radius;

        const fx = tip.x + r * Math.sin(phi) * Math.cos(theta) * 1.1;
        const fy = tip.y + r * Math.cos(phi) * 0.85;
        const fz = tip.z + r * Math.sin(phi) * Math.sin(theta) * 1.1;

        const picked = pickBlossomColor();
        const isOpen = rng() < 0.55;
        const ch = isOpen
          ? openFlorets[Math.floor(rng() * openFlorets.length)]
          : budFlorets[Math.floor(rng() * budFlorets.length)];

        points.push({
          x: fx,
          y: fy,
          z: fz,
          char: ch,
          color: picked.color,
          glow: picked.glow,
          size: isOpen ? 11 + rng() * 6 : 11.5 + rng() * 4.5,
          delay: 420 + rng() * 1300,
          duration: 2200 + rng() * 1000,
          layer: "blossom",
          swayFactor: tip.sway,
          alpha: 0.88 + rng() * 0.12,
          phase: rng() * Math.PI * 2,
          twinkleSpeed: 1.4 + rng() * 2.4
        });
      }
    }

    // 3. Лёгкая атласная лента-колечко, обхватывающая стебли в 3D
    const ribbonY = baseY - 46;
    const ribbonRadius = 11;
    const ribbonSteps = 18;
    for (let i = 0; i < ribbonSteps; i++) {
      const a = (i / ribbonSteps) * Math.PI * 2;
      points.push({
        x: Math.cos(a) * ribbonRadius,
        y: ribbonY + Math.sin(a * 2) * 1.5,
        z: Math.sin(a) * ribbonRadius,
        char: i === 0 ? "✿" : "~",
        color: "#ff9ebb",
        glow: "#ff5c93",
        size: i === 0 ? 14 : 12.5,
        delay: 250 + rng() * 600,
        duration: 2000 + rng() * 700,
        layer: "ribbon",
        swayFactor: 0.08,
        alpha: 0.95,
        phase: rng() * Math.PI * 2,
        twinkleSpeed: 1.2
      });
    }

    // Кончики банта спереди
    for (let k = 1; k <= 4; k++) {
      points.push({
        x: -k * 4.5,
        y: ribbonY + k * 5.5,
        z: ribbonRadius + k * 1.2,
        char: "/",
        color: "#ff9ebb",
        glow: "#ff5c93",
        size: 12,
        delay: 300 + rng() * 600,
        duration: 2000 + rng() * 700,
        layer: "ribbon",
        swayFactor: 0.1,
        alpha: 0.92,
        phase: 0,
        twinkleSpeed: 1
      });
      points.push({
        x: k * 4.5,
        y: ribbonY + k * 5.5,
        z: ribbonRadius + k * 1.2,
        char: "\\",
        color: "#ff9ebb",
        glow: "#ff5c93",
        size: 12,
        delay: 300 + rng() * 600,
        duration: 2000 + rng() * 700,
        layer: "ribbon",
        swayFactor: 0.1,
        alpha: 0.92,
        phase: 0,
        twinkleSpeed: 1
      });
    }

    // Автоматически центрируем геометрию букета ровно в (0, 0, 0)
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of points) {
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const offsetY = (minY + maxY) * 0.5;
    for (const p of points) {
      p.y -= offsetY;
    }

    return points;
  }

  return { buildBouquet3D };
})();
