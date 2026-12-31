// Copies MediaPipe's WASM files and the SAME hand model Python uses into public/,
// so the browser loads them from this app instead of a third-party server.
import { cpSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public', 'mediapipe')
mkdirSync(out, { recursive: true })
cpSync(join(root, 'node_modules/@mediapipe/tasks-vision/wasm'), join(out, 'wasm'), { recursive: true })

const model = join(root, '..', 'backend', 'models', 'hand_landmarker.task')
if (existsSync(model)) cpSync(model, join(out, 'hand_landmarker.task'))
else console.warn('WARNING: backend/models/hand_landmarker.task is missing; the camera will not start.')
