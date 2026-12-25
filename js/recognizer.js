// MediaPipe Gesture Recognizer 불러오기. 버전은 고정해 둔다.

const VERSION = '1.5.0';
const PACKAGE_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}`;
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task';

export async function loadRecognizer() {
  const { FilesetResolver, GestureRecognizer } = await import(`${PACKAGE_URL}/vision_bundle.mjs`);
  const fileset = await FilesetResolver.forVisionTasks(`${PACKAGE_URL}/wasm`);
  const create = (delegate) =>
    GestureRecognizer.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: 'VIDEO',
      numHands: 1,
    });

  let recognizer;
  try {
    recognizer = await create('GPU');
  } catch {
    recognizer = await create('CPU');
  }

  return {
    /** 손이 없으면 null */
    recognize(video, timestamp) {
      const result = recognizer.recognizeForVideo(video, timestamp);
      if (!result.landmarks.length) return null;
      const top = result.gestures[0]?.[0];
      return {
        gesture: top?.categoryName,
        score: top?.score,
        landmarks: result.worldLandmarks[0],
      };
    },
  };
}
