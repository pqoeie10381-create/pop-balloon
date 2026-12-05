// 전시장 스크린 화면(screen)
// 단계: 0 = 풍선 생성, 1 = 작게 커짐, 2 = 중간 크기, 3 = 크게 커짐, 4 = 풍선 터짐

const firebaseConfig = {
  apiKey: "AIzaSyAhwhUgQ7j6qK3pD7qXa8MiFqup5D-ert8",
  authDomain: "pop-balloon-591c7.firebaseapp.com",
  databaseURL: "https://pop-balloon-591c7-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "pop-balloon-591c7",
  storageBucket: "pop-balloon-591c7.firebasestorage.app",
  messagingSenderId: "981700533826",
  appId: "1:981700533826:web:1b1714f617accd21f557db",
  measurementId: "G-33KEXV8DZF"
};

let db = null;
if (typeof firebase !== "undefined") {
  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }
  db = firebase.database();
}

let stage = 0;

let balloonSize = 70;
let popProgress = 0;
let shards = [];

const BALLOON_SIZES = [70, 125, 190, 260, 260];
const GROW_SPEED = 0.08;

function setup() {
  createCanvas(windowWidth, windowHeight);
  strokeCap(ROUND);
  initShards();
  setupFirebaseListeners();
}

function initShards() {
  const created = [];
  for (let i = 0; i < 28; i++) {
    let angle = (TWO_PI / 28) * i + random(-0.12, 0.12);
    let distMax = random(70, 185);
    let size = random(10, 22);
    created.push({
      angle: angle,
      distMax: distMax,
      size: size,
      rot: random(TWO_PI),
      spin: random(-0.12, 0.12)
    });
  }
  shards = created;
}

function draw() {
  background(238, 238, 230);

  const targetSize = BALLOON_SIZES[stage];
  balloonSize = lerp(balloonSize, targetSize, GROW_SPEED);

  const targetPop = stage === 4 ? 1 : 0;
  if (stage === 4) {
    popProgress = min(1, popProgress + 0.05);
  } else {
    popProgress = lerp(popProgress, targetPop, 0.25);
  }

  push();
  translate(width / 2, height * 0.48);
  scale(min(width, height) / 500);

  if (stage <= 3) {
    let wobble = sin(frameCount * (0.06 + stage * 0.04)) * (2 + stage * 1.8);
    let liftY = -stage * 10 + cos(frameCount * 0.05) * 4;

    let r = map(stage, 0, 3, 108, 62);
    let g = map(stage, 0, 3, 196, 152);
    let b = map(stage, 0, 3, 225, 198);

    push();
    translate(wobble, liftY);

    stroke(120, 115, 110);
    strokeWeight(2.5);
    noFill();
    bezier(
      0,
      balloonSize * 0.54,
      -12,
      balloonSize * 0.9,
      14,
      balloonSize * 1.25,
      0,
      balloonSize * 1.55
    );

    noStroke();
    fill(r, g, b);
    triangle(
      0,
      balloonSize * 0.49,
      -7,
      balloonSize * 0.61,
      7,
      balloonSize * 0.61
    );

    ellipse(0, 0, balloonSize * 0.92, balloonSize * 1.08);

    fill(255, 255, 255, 110);
    ellipse(-balloonSize * 0.18, -balloonSize * 0.22, balloonSize * 0.18, balloonSize * 0.3);

    pop();
  } else if (stage === 4) {
    noFill();
    stroke(108, 196, 225, (1 - popProgress) * 220);
    strokeWeight(4);
    circle(0, 0, 70 + popProgress * 220);

    noStroke();
    for (let s of shards) {
      let currentDist = s.distMax * (1 - pow(1 - popProgress, 3));
      let sx = cos(s.angle) * currentDist;
      let sy = sin(s.angle) * currentDist + popProgress * 28;

      push();
      translate(sx, sy);
      rotate(s.rot + popProgress * s.spin * 25);
      fill(108, 196, 225, (1 - popProgress) * 255);
      triangle(
        0,
        -s.size * 0.6,
        -s.size * 0.5,
        s.size * 0.5,
        s.size * 0.5,
        s.size * 0.4
      );
      pop();
    }
  }

  pop();
}

function grow() {
  stage = stage + 1;
  if (stage > 4) {
    stage = 0;
  }
  if (stage === 4) {
    popProgress = 0;
    initShards();
  } else if (stage === 0) {
    balloonSize = 35;
  }
}

function mousePressed() {
  grow();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

let lastClicks = null;
let sliderValue = 0;
let sliderReady = false;

function setupFirebaseListeners() {
  if (!db) return;

  db.ref("balloon/clicks").on("value", (snap) => {
    const clicks = snap.val() || 0;
    if (lastClicks !== null && clicks > lastClicks) {
      grow();
    }
    lastClicks = clicks;
  });

  db.ref("balloon/slider").on("value", (snap) => {
    if (sliderReady && snap.val() !== null) {
      sliderValue = snap.val();
      let nextStage = constrain(floor(sliderValue / 20), 0, 4);
      if (nextStage === 4 && stage !== 4) {
        popProgress = 0;
        initShards();
      } else if (nextStage === 0 && stage !== 0) {
        balloonSize = 35;
      }
      stage = nextStage;
    }
    sliderReady = true;
  });
}