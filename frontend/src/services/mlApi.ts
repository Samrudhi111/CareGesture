// The only place the frontend talks to the FastAPI backend (Stage 5 contract).
import type { GestureClass } from '../types'

export const API_URL = (import.meta.env?.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

export interface Prediction {
  hand_detected: boolean
  gesture: GestureClass | null
  confidence: number | null
  status: string
  request: string | null
  request_accepted: boolean
}

export interface ModelStatus {
  model_loaded: boolean
  model_available: boolean
  model_name: string | null
  feature_version: string | null
  expected_feature_version: string
  confidence_threshold: number
  stability_frames: number
  cooldown_seconds: number
}

export interface GestureInfo {
  name: GestureClass
  request_description: string
  creates_request: boolean
  pose_description: string
}

export interface Health {
  status: 'ok' | 'unavailable'
  prediction_ready: boolean
  model_loaded: boolean
}

export class ApiError extends Error {
  constructor(message: string, public status: number | null = null) {
    super(message)
  }
}

async function call<T>(path: string, body?: unknown): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 4000)
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })
    const data = await res.json()
    // /health answers 503 with a normal body when the model is missing.
    if (!res.ok && path !== '/api/health') {
      throw new ApiError(data?.error?.message ?? `Request failed (${res.status})`, res.status)
    }
    return data as T
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('Cannot reach the recognition service')
  } finally {
    clearTimeout(timer)
  }
}

export const mlApi = {
  health: () => call<Health>('/api/health'),
  status: () => call<ModelStatus>('/api/ml/status'),
  gestures: () => call<GestureInfo[]>('/api/ml/gestures'),
  predict: (session_id: string, features: number[], feature_version: string) =>
    call<Prediction>('/api/ml/predict', { session_id, features, feature_version }),
  noHand: (session_id: string) => call<Prediction>('/api/ml/no-hand', { session_id }),
  reset: (session_id: string) => call<{ reset: boolean }>('/api/ml/reset', { session_id }),
}

export type MlApi = typeof mlApi
