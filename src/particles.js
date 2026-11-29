// particles.js — частицы, вспышки, кольца и всплывающие тексты (+очки, COMBO).

export const dots = [];      // {x,y,vx,vy,life,maxLife,size,color,drag}
export const rings = [];     // {x,y,life,maxLife,r0,r1,color,width}
export const sparks = [];    // {x,y,vx,vy,life,maxLife,color,width}
export const floaters = [];  // {x,y,text,life,maxLife,color,size,vy}

const rand = (a, b) => a + Math.random() * (b - a);

export function burst(x, y, color, count = 14, speed = 220) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = rand(speed * 0.3, speed);
    dots.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0,
      maxLife: rand(0.35, 0.8),
      size: rand(2, 5),
      color,
      drag: 3.5,
    });
  }
}

export function ring(x, y, color, r0 = 6, r1 = 70, width = 3, life = 0.45) {
  rings.push({ x, y, life: 0, maxLife: life, r0, r1, color, width });
}

export function sparkLine(x, y, color) {
  for (let i = 0; i < 8; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = rand(180, 520);
    sparks.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0,
      maxLife: rand(0.18, 0.4),
      color,
      width: rand(1.5, 3),
    });
  }
}

export function floatText(x, y, text, color = '#ffffff', size = 20, vy = -60) {
  floaters.push({ x, y, text, life: 0, maxLife: 1.1, color, size, vy });
}

export function update(dt) {
  // dots
  for (let i = dots.length - 1; i >= 0; i--) {
    const p = dots[i];
    p.life += dt;
    if (p.life >= p.maxLife) { dots.splice(i, 1); continue; }
    const drag = 1 - Math.min(1, p.drag * dt);
    p.vx *= drag;
    p.vy *= drag;
    p.vy += 300 * dt; // лёгкая гравитация частиц
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  // rings
  for (let i = rings.length - 1; i >= 0; i--) {
    const p = rings[i];
    p.life += dt;
    if (p.life >= p.maxLife) { rings.splice(i, 1); continue; }
  }
  // sparks
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i];
    p.life += dt;
    if (p.life >= p.maxLife) { sparks.splice(i, 1); continue; }
    p.vx *= (1 - 4 * dt);
    p.vy *= (1 - 4 * dt);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  // floaters
  for (let i = floaters.length - 1; i >= 0; i--) {
    const p = floaters[i];
    p.life += dt;
    if (p.life >= p.maxLife) { floaters.splice(i, 1); continue; }
    p.y += p.vy * dt;
    p.vy *= (1 - 0.6 * dt);
  }
}

export function clear() {
  dots.length = 0;
  rings.length = 0;
  sparks.length = 0;
  floaters.length = 0;
}

export default { dots, rings, sparks, floaters, burst, ring, sparkLine, floatText, update, clear };
