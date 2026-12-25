// 카메라 연결. 실패 원인을 'denied' | 'notfound' | 'busy' | 'unsupported' 로 구분한다.

export class CameraError extends Error {
  constructor(kind, cause) {
    super(kind, { cause });
    this.kind = kind;
  }
}

function errorKind(error) {
  switch (error.name) {
    case 'NotAllowedError': // 차단했거나 허용 창을 닫은 경우
    case 'SecurityError':
      return 'denied';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'notfound';
    case 'NotReadableError':
    case 'AbortError':
      return 'busy';
    default:
      return 'unsupported';
  }
}

/**
 * @param {HTMLVideoElement} video
 * @param {() => void} onEnded 사용 중에 카메라 연결이 끊기면 호출
 */
export async function startCamera(video, onEnded) {
  if (!navigator.mediaDevices?.getUserMedia) throw new CameraError('unsupported');

  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
      audio: false,
    });
  } catch (error) {
    throw new CameraError(errorKind(error), error);
  }

  stream.getVideoTracks()[0].addEventListener('ended', onEnded, { once: true });
  video.srcObject = stream;
  try {
    await video.play();
  } catch (error) {
    stream.getTracks().forEach((track) => track.stop());
    throw new CameraError('busy', error);
  }
}
