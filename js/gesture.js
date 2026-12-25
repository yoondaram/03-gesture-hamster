// 상태 판정과 깜빡임 방지. 화면이나 카메라에 의존하지 않는 순수 함수만 둔다.

export const HOLD_MS = 400;
export const MIN_SCORE = 0.5;

// 손가락이 펴졌다고 볼 거리 비율 (실제 테스트로 조정하는 값)
const FINGER_RATIO = 1.15; // 손목→끝 / 손목→둘째 마디
const THUMB_RATIO = 1.15; // 새끼 뿌리→엄지 끝 / 새끼 뿌리→엄지 둘째 관절
const THUMB_ANGLE = 140; // 엄지 끝마디가 곧게 펴진 각도(도)

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
}

// 점 b에서 a, c 방향이 이루는 각도
function angle(a, b, c) {
  const ab = distance(a, b);
  const cb = distance(c, b);
  const ac = distance(a, c);
  const cos = (ab * ab + cb * cb - ac * ac) / (2 * ab * cb);
  return (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI;
}

/** MediaPipe의 손 좌표 21개로 다섯 손가락이 모두 펴졌는지 확인한다. */
export function allFingersExtended(points) {
  if (!points || points.length < 21) return false;

  const wrist = points[0];
  const fingers = [
    [6, 8], // 검지 [둘째 마디, 끝]
    [10, 12], // 중지
    [14, 16], // 약지
    [18, 20], // 새끼
  ];
  const fourExtended = fingers.every(
    ([pip, tip]) => distance(wrist, points[tip]) > distance(wrist, points[pip]) * FINGER_RATIO,
  );

  const pinkyBase = points[17];
  const thumbExtended =
    distance(pinkyBase, points[4]) > distance(pinkyBase, points[2]) * THUMB_RATIO &&
    angle(points[2], points[3], points[4]) > THUMB_ANGLE;

  return fourExtended && thumbExtended;
}

/**
 * @param {{gesture?: string, score?: number, landmarks?: Array}|null} hand
 * @returns {'default'|'rock'|'v'|'paper'}
 */
export function classify(hand) {
  if (!hand || (hand.score ?? 0) < MIN_SCORE) return 'default';
  if (hand.gesture === 'Closed_Fist') return 'rock';
  if (hand.gesture === 'Victory') return 'v';
  if (hand.gesture === 'Open_Palm' && allFingersExtended(hand.landmarks)) return 'paper';
  return 'default';
}

/** 같은 결과가 holdMs 동안 이어질 때만 상태를 바꾼다. */
export function createStabilizer(holdMs = HOLD_MS) {
  let current = 'default';
  let candidate = 'default';
  let since = 0;
  let lastSeen = 0;

  return {
    update(next, now) {
      // 탭을 숨겼다 돌아온 것처럼 관찰이 끊기면 시간을 새로 잰다.
      if (next !== candidate || now - lastSeen > 1000) {
        candidate = next;
        since = now;
      }
      lastSeen = now;
      if (candidate !== current && now - since >= holdMs) current = candidate;
      return current;
    },
    reset() {
      current = candidate = 'default';
      since = lastSeen = 0;
    },
  };
}
