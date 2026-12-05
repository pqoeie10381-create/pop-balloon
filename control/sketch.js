// 핸드폰 조작 화면(control)
// - 커다란 붉은색 버튼(회색 테두리, 입체 그림자/눌림 효과)
// - 스크린과 같은 배경색 rgb(238, 238, 230)
// - 터치/클릭 시 버튼이 눌리며 Firebase(balloon/clicks)에 +1 신호 전송
// - 4단계가 되면 화면 전체에 크게 퍼지는 폭발 + 연기 연출이 3초(3000ms) 진행된 뒤 0단계로 복귀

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

// 0: 생성, 1~3: 커짐, 4: 화면 전체 폭발 + 연기(3초)
let stage = 0;
let stage4StartTime = 0;
const STAGE4_DURATION = 3000; // 3초(밀리초)

// 버튼 레이아웃 및 누름 애니메이션 값
let btnX = 0;
let btnY = 0;
let btnW = 0;
let btnH = 0;
let pressAmount = 0; // 0(안 눌림) ~ 1(눌림)
let isPointerDown = false;

// 폭발 파편 및 연기 입자
let blastShards = [];
let smokePuffs = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  textAlign(CENTER, CENTER);
  layoutButton();
  initExplosionAndSmoke();
  setupFirebaseListener();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  layoutButton();
  initExplosionAndSmoke();
}

function layoutButton() {
  btnW = min(width * 0.78, 380);
  btnH = min(height * 0.24, 160);
  btnX = width / 2;
  btnY = height * 0.54;
}

function initExplosionAndSmoke() {
  const maxSpan = max(width, height) * 0.72;
  const nextShards = [];
  for (let i = 0; i < 42; i++) {
    let angle = (TWO_PI / 42) * i + random(-0.08, 0.08);
    nextShards.push({
      angle: angle,
      distMax: maxSpan * random(0.45, 1.05),
      size: random(14, 34),
      rot: random(TWO_PI),
      vRot: random(-0.18, 0.18)
    });
  }
  blastShards = nextShards;

  const nextSmoke = [];
  for (let i = 0; i < 32; i++) {
    nextSmoke.push({
      offsetX: random(-width * 0.35, width * 0.35),
      offsetY: random(-height * 0.15, height * 0.15),
      vx: random(-width * 0.18, width * 0.18),
      vy: random(-height * 0.45, -height * 0.18),
      baseSize: random(55, 130),
      delay: random(0, 0.35),
      seed: random(100)
    });
  }
  smokePuffs = nextSmoke;
}

function draw() {
  // 스크린과 동일한 배경색
  background(238, 238, 230);

  // 4단계 3초 경과 체크 -> 자동 0단계 복귀
  if (stage === 4 && millis() - stage4StartTime >= STAGE4_DURATION) {
    stage = 0;
  }

  // 버튼 눌림 깊이 부드럽게 보간
  let targetPress = isPointerDown && isInsideButton(mouseX, mouseY) ? 1 : 0;
  pressAmount = lerp(pressAmount, targetPress, 0.35);

  drawBig3DButton();
  drawStageStatus();

  if (stage === 4) {
    let elapsed = millis() - stage4StartTime;
    let progress = constrain(elapsed / STAGE4_DURATION, 0, 1);
    drawBlastAndSmoke(progress);
  }
}

function drawBig3DButton() {
  let depth = 14;
  let sink = pressAmount * (depth - 3);
  let radius = 26;

  push();
  rectMode(CENTER);

  // 바닥 그림자(3D 띄움 느낌)
  noStroke();
  fill(0, 0, 0, lerp(35, 12, pressAmount));
  rect(btnX, btnY + depth + 4 - sink * 0.4, btnW, btnH, radius);

  // 측면 두께(3D 옆면, 누르면 줄어듦)
  let sideTop = btnY - btnH / 2 + sink;
  let sideHeight = btnH + (depth - sink);
  fill(145, 28, 36);
  stroke(130, 130, 130); // 회색 테두리
  strokeWeight(3);
  rect(btnX, sideTop + sideHeight / 2, btnW, sideHeight, radius);

  // 버튼 윗면(붉은색 + 회색 테두리)
  let faceY = btnY + sink;
  let r = lerp(225, 192, pressAmount);
  let g = lerp(52, 38, pressAmount);
  let b = lerp(64, 48, pressAmount);

  fill(r, g, b);
  stroke(135, 135, 135); // 회색 테두리
  strokeWeight(3.5);
  rect(btnX, faceY, btnW, btnH, radius);

  // 상단 하이라이트(3D 광택)
  noStroke();
  fill(255, 255, 255, lerp(75, 25, pressAmount));
  rect(btnX, faceY - btnH * 0.24, btnW * 0.88, btnH * 0.22, radius * 0.6);

  // 버튼 텍스트
  fill(255);
  noStroke();
  textSize(min(btnW * 0.085, 30));
  text(stage === 4 ? "폭발 중..." : "PUSH", btnX, faceY);

  pop();
}

function drawStageStatus() {
  fill(70);
  noStroke();
  textSize(16);
  let label =
    stage === 4
      ? "4단계 · 전체 폭발 및 연기 (3초)"
      : "현재 " + stage + "단계 (4단계에서 폭발)";
  text(label, width / 2, btnY + btnH * 0.72 + 18);
}

function drawBlastAndSmoke(progress) {
  let centerX = width / 2;
  let centerY = height * 0.5;
  let maxRadius = max(width, height) * 1.15;

  push();

  // 1) 초반 폭발 플래시 & 화면 전체로 퍼지는 충격파/파편
  if (progress < 0.65) {
    let blastT = progress / 0.65;
    let easeOut = 1 - pow(1 - blastT, 3);

    // 화면 전체 플래시 오버레이
    noStroke();
    fill(255, 220, 180, (1 - blastT) * 130);
    rectMode(CORNER);
    rect(0, 0, width, height);

    // 대형 충격파 링
    noFill();
    stroke(235, 85, 55, (1 - blastT) * 230);
    strokeWeight(7);
    circle(centerX, centerY, 90 + easeOut * maxRadius);

    // 대형 파편
    noStroke();
    for (let s of blastShards) {
      let distMoved = s.distMax * easeOut;
      let sx = centerX + cos(s.angle) * distMoved;
      let sy = centerY + sin(s.angle) * distMoved + blastT * height * 0.12;

      push();
      translate(sx, sy);
      rotate(s.rot + blastT * s.vRot * 24);
      fill(230, lerp(75, 130, blastT), 55, (1 - blastT) * 250);
      triangle(0, -s.size * 0.65, -s.size * 0.55, s.size * 0.55, s.size * 0.55, s.size * 0.45);
      pop();
    }
  }

  // 2) 3초 동안 화면 넓게 피어오르는 연기
  noStroke();
  for (let p of smokePuffs) {
    let localP = (progress - p.delay) / max(0.01, 1 - p.delay);
    if (localP > 0 && localP <= 1) {
      let sway = sin(localP * TWO_PI * 1.6 + p.seed) * 28;
      let px = centerX + p.offsetX * (0.35 + localP * 0.9) + p.vx * localP + sway;
      let py = centerY + p.offsetY + p.vy * localP;
      let sz = p.baseSize * (0.55 + localP * 1.45);
      let smokeAlpha = sin(localP * PI) * 145;

      fill(150, 150, 145, smokeAlpha);
      circle(px, py, sz);
    }
  }

  pop();
}

function isInsideButton(px, py) {
  return (
    px >= btnX - btnW / 2 &&
    px <= btnX + btnW / 2 &&
    py >= btnY - btnH / 2 &&
    py <= btnY + btnH / 2
  );
}

function advanceLocalStage() {
  stage = stage + 1;
  if (stage > 4) {
    stage = 0;
  }
  if (stage === 4) {
    stage4StartTime = millis();
    initExplosionAndSmoke();
  }
}

function sendGrowSignal() {
  if (db) {
    db.ref("balloon/clicks").set(firebase.database.ServerValue.increment(1));
  } else {
    advanceLocalStage();
  }
}

function mousePressed() {
  if (isInsideButton(mouseX, mouseY)) {
    isPointerDown = true;
    sendGrowSignal();
  }
}

function mouseReleased() {
  isPointerDown = false;
}

// 모바일 터치 대응(스크롤/중복 클릭 방지)
function touchStarted() {
  if (isInsideButton(mouseX, mouseY)) {
    isPointerDown = true;
    sendGrowSignal();
    return false;
  }
}

function touchEnded() {
  isPointerDown = false;
}

// --- Firebase 수신: 스크린과 4단계 폭발·연기 타이밍 동기화 ---
let lastClicks = null;

function setupFirebaseListener() {
  if (!db) return;

  db.ref("balloon/clicks").on("value", (snap) => {
    const clicks = snap.val() || 0;
    if (lastClicks !== null && clicks > lastClicks) {
      advanceLocalStage();
    }
    lastClicks = clicks;
  });
}