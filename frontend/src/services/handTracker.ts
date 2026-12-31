// Browser MediaPipe hand detection, configured like backend/caregesture/hand_detector.py.
import type { DetectedHand } from './features'

export interface HandTracker {
  detect(video: HTMLVideoElement, timestampMs: number): DetectedHand[]
  close(): void
}

export async function createHandTracker(): Promise<HandTracker> {
  // Loaded on demand so other pages do not download MediaPipe.
  const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision')
  const base = `${import.meta.env.BASE_URL}mediapipe`
  const files = await FilesetResolver.forVisionTasks(`${base}/wasm`)
  const landmarker = await HandLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: `${base}/hand_landmarker.task` },
    runningMode: 'VIDEO',
    numHands: 2,
  })
  return {
    detect(video, timestampMs) {
      const result = landmarker.detectForVideo(video, timestampMs)
      return result.landmarks.map((landmarks, i) => ({
        landmarks,
        handedness: result.handedness[i]?.[0]?.categoryName ?? 'Right',
      }))
    },
    close: () => landmarker.close(),
  }
}
