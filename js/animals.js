/* ==========================================================================
   animals.js
   Data + procedural line-art for every animal in the game.
   Each animal exposes 5 drawable "parts" (head, ears, body, legs, tail)
   that are reused by BOTH the tracing canvas (drawing.js) and the
   flood-fill coloring canvas (coloring.js). Coordinates live in a fixed
   400 x 400 design space and are scaled by the caller.
   ========================================================================== */

const DESIGN_SIZE = 400;

/* ---------- small drawing helpers (operate in 400x400 space) ---------- */
function circle(ctx, cx, cy, r) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
}
function ellipse(ctx, cx, cy, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
  ctx.stroke();
}
function polygon(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.stroke();
}
function quadCurve(ctx, x0, y0, cx, cy, x1, y1) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
}
function fourLegs(ctx, cy, w = 14, h = 22) {
  const xs = [150, 182, 218, 250];
  xs.forEach((x) => ellipse(ctx, x, cy, w, h));
}

/* ---------- shared silhouette anchors ---------- */
const HEAD = { cx: 200, cy: 150, r: 62 };
const BODY = { cx: 200, cy: 280, rx: 88, ry: 80 };

/* ==========================================================================
   ANIMAL DEFINITIONS
   ========================================================================== */
const ANIMALS = [
  {
    id: "cat", name: "Cat", emoji: "🐱", sound: "Meow!", speakText: "Meow meow!",
    accent: "#FF9F7A",
    steps: [
      { label: "Head", instruction: "Draw the head", draw: (ctx) => circle(ctx, 200, 150, 62) },
      { label: "Ears", instruction: "Draw the pointy ears", draw: (ctx) => {
        polygon(ctx, [[145, 105], [130, 50], [178, 100]]);
        polygon(ctx, [[255, 105], [270, 50], [222, 100]]);
      } },
      { label: "Body", instruction: "Draw the body", draw: (ctx) => ellipse(ctx, 200, 278, 85, 78) },
      { label: "Legs", instruction: "Draw the legs", draw: (ctx) => fourLegs(ctx, 350) },
      { label: "Tail", instruction: "Draw the curly tail", draw: (ctx) => {
        ctx.beginPath();
        ctx.moveTo(283, 292);
        ctx.bezierCurveTo(340, 270, 345, 210, 315, 185);
        ctx.stroke();
      } },
    ],
  },
  {
    id: "dog", name: "Dog", emoji: "🐶", sound: "Woof Woof!", speakText: "Woof woof!",
    accent: "#FFC98B",
    steps: [
      { label: "Head", instruction: "Draw the head", draw: (ctx) => circle(ctx, 200, 150, 62) },
      { label: "Ears", instruction: "Draw the floppy ears", draw: (ctx) => {
        ellipse(ctx, 148, 132, 24, 48, -0.35);
        ellipse(ctx, 252, 132, 24, 48, 0.35);
      } },
      { label: "Body", instruction: "Draw the body", draw: (ctx) => ellipse(ctx, 200, 280, 88, 80) },
      { label: "Legs", instruction: "Draw the legs", draw: (ctx) => fourLegs(ctx, 352) },
      { label: "Tail", instruction: "Draw the wagging tail", draw: (ctx) => quadCurve(ctx, 285, 285, 340, 250, 322, 195) },
    ],
  },
  {
    id: "lion", name: "Lion", emoji: "🦁", sound: "Roar!", speakText: "Roar!",
    accent: "#FFD166",
    steps: [
      { label: "Head", instruction: "Draw the head and mane", draw: (ctx) => {
        circle(ctx, 200, 150, 60);
        for (let i = 0; i < 14; i++) {
          const a = (Math.PI * 2 * i) / 14;
          const x1 = 200 + Math.cos(a) * 66, y1 = 150 + Math.sin(a) * 66;
          const x2 = 200 + Math.cos(a) * 95, y2 = 150 + Math.sin(a) * 95;
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        }
      } },
      { label: "Ears", instruction: "Draw the small round ears", draw: (ctx) => {
        circle(ctx, 165, 100, 16);
        circle(ctx, 235, 100, 16);
      } },
      { label: "Body", instruction: "Draw the body", draw: (ctx) => ellipse(ctx, 200, 280, 90, 80) },
      { label: "Legs", instruction: "Draw the legs", draw: (ctx) => fourLegs(ctx, 352) },
      { label: "Tail", instruction: "Draw the tail with a tuft", draw: (ctx) => {
        quadCurve(ctx, 285, 290, 335, 260, 330, 210);
        circle(ctx, 330, 205, 12);
      } },
    ],
  },
  {
    id: "elephant", name: "Elephant", emoji: "🐘", sound: "Trumpet!", speakText: "Pawoo!",
    accent: "#B9C4E3",
    steps: [
      { label: "Head", instruction: "Draw the head", draw: (ctx) => circle(ctx, 200, 148, 58) },
      { label: "Ears", instruction: "Draw the big flappy ears", draw: (ctx) => {
        ellipse(ctx, 122, 150, 52, 62);
        ellipse(ctx, 278, 150, 52, 62);
      } },
      { label: "Body", instruction: "Draw the round body", draw: (ctx) => ellipse(ctx, 200, 288, 100, 82) },
      { label: "Legs", instruction: "Draw the sturdy legs", draw: (ctx) => fourLegs(ctx, 355, 20, 24) },
      { label: "Trunk", instruction: "Draw the curly trunk", draw: (ctx) => {
        ctx.beginPath();
        ctx.moveTo(190, 200);
        ctx.bezierCurveTo(170, 230, 175, 260, 195, 270);
        ctx.bezierCurveTo(210, 277, 205, 255, 190, 255);
        ctx.stroke();
      } },
    ],
  },
  {
    id: "monkey", name: "Monkey", emoji: "🐵", sound: "Ooh Ooh Aah Aah!", speakText: "Ooh ooh aah aah!",
    accent: "#D9A066",
    steps: [
      { label: "Head", instruction: "Draw the head", draw: (ctx) => circle(ctx, 200, 150, 58) },
      { label: "Ears", instruction: "Draw the round ears", draw: (ctx) => {
        circle(ctx, 142, 138, 26);
        circle(ctx, 258, 138, 26);
      } },
      { label: "Body", instruction: "Draw the body", draw: (ctx) => ellipse(ctx, 200, 278, 80, 78) },
      { label: "Legs", instruction: "Draw the legs", draw: (ctx) => fourLegs(ctx, 348) },
      { label: "Tail", instruction: "Draw the long curly tail", draw: (ctx) => {
        ctx.beginPath();
        ctx.moveTo(282, 285);
        ctx.bezierCurveTo(345, 280, 355, 220, 320, 200);
        ctx.bezierCurveTo(295, 188, 300, 215, 320, 220);
        ctx.stroke();
      } },
    ],
  },
  {
    id: "rabbit", name: "Rabbit", emoji: "🐰", sound: "Hop Hop!", speakText: "Hop hop!",
    accent: "#F7C6D9",
    steps: [
      { label: "Head", instruction: "Draw the head", draw: (ctx) => circle(ctx, 200, 168, 54) },
      { label: "Ears", instruction: "Draw the tall ears", draw: (ctx) => {
        ellipse(ctx, 175, 78, 16, 68, -0.08);
        ellipse(ctx, 225, 78, 16, 68, 0.08);
      } },
      { label: "Body", instruction: "Draw the body", draw: (ctx) => ellipse(ctx, 200, 285, 80, 78) },
      { label: "Legs", instruction: "Draw the legs", draw: (ctx) => fourLegs(ctx, 352) },
      { label: "Tail", instruction: "Draw the fluffy tail", draw: (ctx) => circle(ctx, 282, 298, 17) },
    ],
  },
  {
    id: "panda", name: "Panda", emoji: "🐼", sound: "Chomp Chomp!", speakText: "Chomp chomp!",
    accent: "#CFCFCF",
    steps: [
      { label: "Head", instruction: "Draw the head", draw: (ctx) => circle(ctx, 200, 150, 62) },
      { label: "Ears", instruction: "Draw the round ears", draw: (ctx) => {
        circle(ctx, 150, 100, 29);
        circle(ctx, 250, 100, 29);
      } },
      { label: "Body", instruction: "Draw the round body", draw: (ctx) => ellipse(ctx, 200, 280, 88, 82) },
      { label: "Legs", instruction: "Draw the chubby legs", draw: (ctx) => fourLegs(ctx, 352, 17, 24) },
      { label: "Tail", instruction: "Draw the tiny tail", draw: (ctx) => circle(ctx, 200, 362, 10) },
    ],
  },
  {
    id: "tiger", name: "Tiger", emoji: "🐯", sound: "Growl!", speakText: "Growl!",
    accent: "#FFB07A",
    steps: [
      { label: "Head", instruction: "Draw the head", draw: (ctx) => circle(ctx, 200, 150, 62) },
      { label: "Ears", instruction: "Draw the pointy ears", draw: (ctx) => {
        polygon(ctx, [[145, 105], [130, 50], [178, 100]]);
        polygon(ctx, [[255, 105], [270, 50], [222, 100]]);
      } },
      { label: "Body", instruction: "Draw the body", draw: (ctx) => ellipse(ctx, 200, 280, 90, 80) },
      { label: "Legs", instruction: "Draw the legs", draw: (ctx) => fourLegs(ctx, 352) },
      { label: "Tail", instruction: "Draw the striped tail", draw: (ctx) => quadCurve(ctx, 285, 288, 335, 250, 318, 195) },
    ],
  },
  {
    id: "giraffe", name: "Giraffe", emoji: "🦒", sound: "Hmmm!", speakText: "Hmm!",
    accent: "#FFD98E",
    steps: [
      { label: "Head", instruction: "Draw the head", draw: (ctx) => circle(ctx, 200, 108, 44) },
      { label: "Ears & horns", instruction: "Draw the ears and horns", draw: (ctx) => {
        ellipse(ctx, 165, 85, 10, 18);
        ellipse(ctx, 235, 85, 10, 18);
        ctx.beginPath(); ctx.moveTo(188, 70); ctx.lineTo(186, 50); ctx.stroke();
        circle(ctx, 186, 46, 5);
        ctx.beginPath(); ctx.moveTo(212, 70); ctx.lineTo(214, 50); ctx.stroke();
        circle(ctx, 214, 46, 5);
      } },
      { label: "Neck & body", instruction: "Draw the long neck and body", draw: (ctx) => {
        ctx.beginPath();
        ctx.moveTo(178, 148); ctx.lineTo(172, 230);
        ctx.moveTo(222, 148); ctx.lineTo(228, 230);
        ctx.stroke();
        ellipse(ctx, 200, 288, 76, 62);
      } },
      { label: "Legs", instruction: "Draw the long legs", draw: (ctx) => {
        const xs = [155, 182, 218, 245];
        xs.forEach((x) => ellipse(ctx, x, 355, 12, 32));
      } },
      { label: "Tail", instruction: "Draw the tail with a tuft", draw: (ctx) => {
        quadCurve(ctx, 270, 300, 300, 320, 296, 355);
        circle(ctx, 296, 362, 8);
      } },
    ],
  },
  {
    id: "penguin", name: "Penguin", emoji: "🐧", sound: "Honk!", speakText: "Honk honk!",
    accent: "#9AD1E6",
    steps: [
      { label: "Head", instruction: "Draw the head", draw: (ctx) => circle(ctx, 200, 138, 48) },
      { label: "Flippers", instruction: "Draw the flippers", draw: (ctx) => {
        ellipse(ctx, 128, 250, 18, 55, -0.25);
        ellipse(ctx, 272, 250, 18, 55, 0.25);
      } },
      { label: "Body", instruction: "Draw the round body", draw: (ctx) => ellipse(ctx, 200, 270, 70, 92) },
      { label: "Feet", instruction: "Draw the feet", draw: (ctx) => {
        ellipse(ctx, 175, 358, 20, 10);
        ellipse(ctx, 225, 358, 20, 10);
      } },
      { label: "Beak", instruction: "Draw the beak", draw: (ctx) => polygon(ctx, [[188, 142], [212, 142], [200, 160]]) },
    ],
  },
  {
    id: "bear", name: "Bear", emoji: "🐻", sound: "Grrr!", speakText: "Grrr!",
    accent: "#C79A6B",
    steps: [
      { label: "Head", instruction: "Draw the head", draw: (ctx) => circle(ctx, 200, 150, 63) },
      { label: "Ears", instruction: "Draw the round ears", draw: (ctx) => {
        circle(ctx, 153, 98, 24);
        circle(ctx, 247, 98, 24);
      } },
      { label: "Body", instruction: "Draw the round body", draw: (ctx) => ellipse(ctx, 200, 282, 92, 82) },
      { label: "Legs", instruction: "Draw the big paws", draw: (ctx) => fourLegs(ctx, 354, 18, 24) },
      { label: "Tail", instruction: "Draw the tiny tail", draw: (ctx) => circle(ctx, 200, 362, 10) },
    ],
  },
  {
    id: "cow", name: "Cow", emoji: "🐮", sound: "Moo!", speakText: "Moo!",
    accent: "#F3F3F3",
    steps: [
      { label: "Head", instruction: "Draw the head", draw: (ctx) => circle(ctx, 200, 150, 60) },
      { label: "Ears & horns", instruction: "Draw the ears and horns", draw: (ctx) => {
        ellipse(ctx, 138, 140, 22, 14, -0.2);
        ellipse(ctx, 262, 140, 22, 14, 0.2);
        ctx.beginPath(); ctx.moveTo(178, 95); ctx.lineTo(172, 75); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(222, 95); ctx.lineTo(228, 75); ctx.stroke();
      } },
      { label: "Body", instruction: "Draw the body", draw: (ctx) => ellipse(ctx, 200, 282, 92, 80) },
      { label: "Legs", instruction: "Draw the legs", draw: (ctx) => fourLegs(ctx, 352) },
      { label: "Tail", instruction: "Draw the tail with a tuft", draw: (ctx) => {
        quadCurve(ctx, 288, 285, 330, 260, 322, 200);
        circle(ctx, 322, 210, 11);
      } },
    ],
  },
];

/* ---------- lookup + full-outline helpers shared by draw/color modes --- */
function getAnimal(id) {
  return ANIMALS.find((a) => a.id === id);
}

/** Draw parts [0..uptoIndex] (inclusive) of an animal onto ctx (400x400 space). */
function drawAnimalUpTo(ctx, animal, uptoIndex) {
  for (let i = 0; i <= uptoIndex && i < animal.steps.length; i++) {
    animal.steps[i].draw(ctx);
  }
}

/** Draw the complete outline of an animal (all parts). */
function drawAnimalFull(ctx, animal) {
  drawAnimalUpTo(ctx, animal, animal.steps.length - 1);
}

/** Simple face dots added after outline is complete, purely decorative. */
function drawFaceDots(ctx, animal) {
  ctx.save();
  ctx.fillStyle = "#2d2a26";
  if (animal.id === "penguin") {
    circle2(ctx, 186, 132, 4); circle2(ctx, 214, 132, 4);
  } else if (animal.id === "giraffe") {
    circle2(ctx, 186, 100, 4); circle2(ctx, 214, 100, 4);
  } else {
    circle2(ctx, 178, 145, 4); circle2(ctx, 222, 145, 4);
  }
  ctx.restore();
  function circle2(c, cx, cy, r) {
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
  }
}
