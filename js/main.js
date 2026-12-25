// 시작 순서와 인식 루프.

import { startCamera } from './camera.js';
import { classify, createStabilizer } from './gesture.js';
import { loadRecognizer } from './recognizer.js';
import { initUi, showLoading, showPreview, showProblem, showState } from './ui.js';

const video = document.getElementById('video');
const stabilizer = createStabilizer();
let recognizer = null;
let modelFailed = false;
let cameraReady = false;
let cameraProblem = null;
let frame = 0;
let lastVideoTime = -1;

// 카메라 안내가 인식 도구 상태보다 먼저다.
function render() {
  if (cameraProblem) showProblem(cameraProblem);
  else if (modelFailed) showProblem('model');
  else if (cameraReady && recognizer) {
    showState('default');
    startLoop();
  } else showLoading();
}

function startLoop() {
  cancelAnimationFrame(frame);
  stabilizer.reset();
  lastVideoTime = -1;
  frame = requestAnimationFrame(tick);
}

function tick() {
  if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;
    const now = performance.now();
    try {
      const hand = recognizer.recognize(video, now);
      showState(stabilizer.update(classify(hand), now));
    } catch (error) {
      console.error('손 인식 실패', error);
      modelFailed = true;
      render();
      return;
    }
  }
  frame = requestAnimationFrame(tick);
}

function stopWithCameraProblem(kind) {
  cancelAnimationFrame(frame);
  cameraReady = false;
  cameraProblem = kind;
  showPreview(false);
  render();
}

async function connectCamera() {
  cameraProblem = null;
  render();
  try {
    await startCamera(video, () => stopWithCameraProblem('ended'));
  } catch (error) {
    console.warn('카메라를 켤 수 없음', error.kind, error.cause);
    stopWithCameraProblem(error.kind ?? 'unsupported');
    return;
  }
  cameraReady = true;
  showPreview(true);
  render();
}

initUi({ onRetry: connectCamera });
connectCamera();
loadRecognizer()
  .then((loaded) => {
    recognizer = loaded;
  })
  .catch((error) => {
    console.error('인식 도구를 불러오지 못함', error);
    modelFailed = true;
  })
  .finally(render);
