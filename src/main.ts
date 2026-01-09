import { reduce } from "lodash";

import Chance from "chance";

const canvas = document.createElement("canvas");
  canvas.style.position = "absolute";
  canvas.style.top    =    "0px";
  canvas.style.left   =    "0px";
  canvas.style.width  = "100dvw";
  canvas.style.height = "100dvh";
  canvas.style.backgroundColor = "black";
document.body.appendChild(canvas);

new ResizeObserver(() => {
  canvas.width  = canvas.getBoundingClientRect().width ;
  canvas.height = canvas.getBoundingClientRect().height;
}).observe(canvas);

function npot(x: number) { 
  x--;
  x |= x >>  1;
  x |= x >>  2;
  x |= x >>  4;
  x |= x >>  8;
  x |= x >> 16;
  return ++x;
}

interface Rectangle {
  x   : number
  y   : number
  w   : number
  h   : number
}

export namespace Rectangle {

  export function intersects(a: Rectangle, b: Rectangle) {
    return (
      a.x <= b.x + b.w && a.x + a.w >= b.x &&
      a.y <= b.y + b.h && a.y + a.h >= b.y
    );
  }

  export function contains(a: Rectangle, b: Rectangle) {
    return (
      a.x <= b.x && a.x + a.w >= b.x + b.w &&
      a.y <= b.y && a.y + a.h >= b.y + b.h
    );
  }

  export function getMinimumW(...a: Array<Rectangle>) {
    return reduce(a, (w, b) => Math.min(w, b.w), a.length ? a[0].w : Number.POSITIVE_INFINITY);
  }

  export function getMinimumH(...a: Array<Rectangle>) {
    return reduce(a, (h, b) => Math.min(h, b.h), a.length ? a[0].h : Number.POSITIVE_INFINITY);
  }

  export function getMaximumW(...a: Array<Rectangle>) {
    return reduce(a, (w, b) => Math.max(w, b.w), a.length ? a[0].w : 0);
  }

  export function getMaximumH(...a: Array<Rectangle>) {
    return reduce(a, (h, b) => Math.max(h, b.h), a.length ? a[0].h : 0);
  }

  export function getArea(...a: Array<Rectangle>) {
    return reduce(a, (a, b) => a + (b.w * b.h), 0);
  }

  export function split(a: Rectangle, b: Rectangle) {
    const rectangles = new Array<Rectangle>();

    if(b.x > a.x && b.x < a.x + a.w)
      rectangles.push({
        x: a.x,
        y: a.y,
        w: b.x - a.x,
        h: a.h
      });

    if(b.y > a.y && b.y < a.y + a.h)
      rectangles.push({
        x: a.x,
        y: a.y,
        w: a.w,
        h: b.y - a.y
      });

    if(b.x + b.w > a.x && b.x + b.w < a.x + a.w)
      rectangles.push({
        x: b.x + b.w,
        y: a.y,
        w: a.x + a.w - (b.x + b.w),
        h: a.h
      });

    if(b.y + b.h > a.y && b.y + b.h < a.y + a.h)
      rectangles.push({
        x: a.x,
        y: b.y + b.h,
        w: a.w,
        h: a.y + a.h - (b.y + b.h)
      });

    return rectangles;
  }

  export function aabb(a: Rectangle, b: Rectangle) {
    const
      x0 = Math.min(a.x, b.x),
      y0 = Math.min(a.y, b.y),
      x1 = Math.max(a.x + a.w, b.x + b.w),
      y1 = Math.max(a.y + a.h, b.y + b.h),
      w  = x1 - x0,
      h  = y1 - y0;
      
    return { x: x0, y: y0, w, h };
  }

  export function merge(a: Array<Rectangle>) {
    let merged = false

    for(let i = 0; i < a.length; i++) {
      for(let j = i + 1; j < a.length; j++) {
        if(Rectangle.intersects(a[i], a[j])) {
          if(            
            Rectangle.contains(a[i], a[j]) ||
            (a[i].x === a[j].x && a[i].w === a[j].w) ||
            (a[i].y === a[j].y && a[i].h === a[j].h)
          ) {
            a.push(aabb(a[i], a[j]));
            a.splice(j, 1);
            a.splice(i, 1);
            merged = true;
            j -= 2;
            i -= 1;
            break;
          }
        }
      }
    }

    if(merged) merge(a)
  }

  export function prune(a: Array<Rectangle>, w: number, h: number) {
    const pruned = new Array<Rectangle>();
    for(let i = 0; i < a.length; i++) {
      if(
        a[i].w < w ||
        a[i].h < h
      ) pruned.push(...a.splice(i--, 1));
    }
    return pruned
  }
}

const POPULATION = 2506;
const MINIMUM_W  =  4;
const MINIMUM_H  =  4;
const MAXIMUM_W  = 76;
const MAXIMUM_H  = 76;

const chance = new Chance(0);

const unpacked = new Array<Rectangle>();

for (let i = 0; i < POPULATION; i++) {
  const w = chance.integer({ min: MINIMUM_W, max: MAXIMUM_W });
  const h = chance.integer({ min: MINIMUM_H, max: MAXIMUM_H });
  unpacked.push({ x: 0, y: 0, w, h });
}

function sortUnpacked(unpacked: Array<Rectangle>) {
  unpacked.sort((a, b) => b.w - a.w);
  unpacked.sort((a, b) => b.h - a.h);
}
sortUnpacked(unpacked);

const maximumW = Rectangle.getMaximumW(...unpacked);
const maximumH = Rectangle.getMaximumH(...unpacked);
const minimumW = Rectangle.getMinimumW(...unpacked);
const minimumH = Rectangle.getMinimumH(...unpacked);
const area     = Rectangle.getArea    (...unpacked);
let size = Math.max(
  npot(maximumW),
  npot(maximumH),
  npot(Math.sqrt(area))
)

const packed = new Array<Rectangle>();
const vacant = new Array<Rectangle>();
const pruned = new Array<Rectangle>();

// const a = performance.now()
// pack(unpacked, packed, vacant, pruned);
// const b = performance.now()
// console.log(`Took ${b - a}ms`)

vacant.push({ x: 0, y: 0, w: size, h: size });



export function pack(unpacked: Array<Rectangle>, packed: Array<Rectangle>, vacant: Array<Rectangle>, pruned: Array<Rectangle>) {
  vacant.push({ x: 0, y: 0, w: size, h: size });
  while(unpacked.length > 0) {
    if(!step(unpacked, packed, vacant, pruned)) {
      console.log("Unable to pack, resizing...")
      unpacked.push(...packed);
      sortUnpacked(unpacked);
      packed.length = 0;
      vacant.length = 0;
      pruned.length = 0;
      size <<= 1;
      vacant.push({ x: 0, y: 0, w: size, h: size });
    }
  }
}

export function step(unpacked: Array<Rectangle>, packed: Array<Rectangle>, vacant: Array<Rectangle>, pruned: Array<Rectangle>) {
  const u = unpacked.shift();
  if(!u) return true;

  function score(u: Rectangle, v: Rectangle) {
    const dx = u.w - v.w;
    const dy = u.h - v.h;
    return dx * dx + dy * dy;
  }

  vacant.sort((a, b) => score(u, a) - score(u, b));

  for(let i = 0; i < vacant.length; i++) {
    if(
      vacant[i].w >= u.w && 
      vacant[i].h >= u.h
    ) {
      u.x = vacant[i].x;
      u.y = vacant[i].y;
      packed.push(u);

      const pending = new Array<Rectangle>();
      for(let j = 0; j < vacant.length; j++) {
        if(Rectangle.intersects(vacant[j], u)) {
          const w = Rectangle.split(vacant[j], u);
          pending.push  (  ...w);
          vacant .splice(j--, 1);
        }
      }
      vacant.push(...pending);

      Rectangle.merge(vacant);
      const w = Rectangle.getMinimumW(...unpacked);
      const h = Rectangle.getMinimumH(...unpacked);
      pruned.push(...Rectangle.prune(vacant, w, h));

      return true
    }
  }
  unpacked.push(u);
  return false
}

const context = canvas.getContext("2d")!;

function draw(unpacked: Array<Rectangle>, packed: Array<Rectangle>, vacant: Array<Rectangle>, pruned: Array<Rectangle>) {
  context.resetTransform()
  context.scale(1/3, 1/3)
  context.clearRect(0, 0, canvas.width * 3, canvas.height * 3);

  context.font = "10px monospace";
  for(const p of packed) {
    context.fillStyle = "green";
    context.fillRect(p.x, p.y, p.w, p.h);
    context.strokeStyle = "black";
    context.strokeRect(p.x, p.y, p.w, p.h);
  }

  for(const v of vacant) {
    context.strokeStyle = "white";
    context.strokeRect(v.x, v.y, v.w, v.h);
  }

  let x = 0;
  let y = canvas.height * 3;
  for(const u of unpacked) {
    context.fillStyle = "red";
    context.fillRect(x, y - u.h, u.w, u.h);
    context.strokeStyle = "black";
    context.strokeRect(x, y - u.h, u.w, u.h);
    x += u.w;
  }

  context.fillStyle = "white";
  context.font = "48px monospace";
  context.fillText(`Boundary  : ${size}px`, size + 32, 48);
  context.fillText(`Unpacked  : ${unpacked.length}`, size + 32, 96 );
  context.fillText(`Packed    : ${packed.length}`  , size + 32, 144);
  context.fillText(`Vacant    : ${vacant.length}`  , size + 32, 192);
  context.fillText(`Pruned    : ${pruned.length}`  , size + 32, 240);
  context.fillText(`Efficiency: ${(Rectangle.getArea(...packed) / (size * size) * 100).toFixed(2)}%`, size + 32, 288);

}

window.addEventListener("keydown", (event) => {
  if(event.key === " ") {
    if(!step(unpacked, packed, vacant, pruned)) {
      console.log("Unable to pack, resizing...")
      unpacked.push(...packed);
      packed.length = 0;
      vacant.length = 0;
      size <<= 1;
      vacant.push({ x: 0, y: 0, w: size, h: size });
      sortUnpacked(unpacked);
    }
    draw(unpacked, packed, vacant, pruned);
  }
})

function animate() {
  draw(unpacked, packed, vacant, pruned);
  requestAnimationFrame(animate);
}

animate()
