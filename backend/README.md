# CareGesture backend: hand gesture recognition and API

Prototype only. These gestures are not clinically validated and this is not a nurse-call system.

## 1. Architecture
    webcam -> hand_detector -> feature_extractor -> classifier -> threshold
           -> stability + cooldown -> gesture_mapping -> request shown on screen

| Module | What it does, in simple words |
|---|---|
| config.py | Paths and settings in one place |
| camera.py | Opens and safely releases the webcam |
| hand_detector.py | MediaPipe finds 21 points on up to 2 hands; the largest is used |
| feature_extractor.py | Turns points into 63 numbers that ignore hand position and distance |
| collect_data.py | Saves labelled numbers to CSV |
| dataset.py | Reads and validates the CSV, chooses the train/test groups |
| train_model.py | Compares KNN, SVM, Random Forest and saves the best |
| evaluate_model.py | Scores the saved model on new, unseen data |
| predictor.py | Applies the model and the safety rules |
| stability_checker.py | Needs N agreeing frames; blocks repeats |
| gesture_mapping.py | Gesture name to patient request |
| demo.py | Live window |
| download_model.py | Fetches the MediaPipe hand model |

Changes from the suggested layout: `config.py`, `download_model.py` and `__init__.py` were added.
`models/` holds MediaPipe's model; `artifacts/` holds your trained classifier and reports.

## 2. Install on Windows (PowerShell, 64-bit Python 3.12)
    cd backend
    py -3.12 -m venv .venv
    .\.venv\Scripts\python -m pip install -r requirements.txt
    .\.venv\Scripts\Activate.ps1
    python -m caregesture.download_model
    python -m pytest
If activation is blocked: `Set-ExecutionPolicy -Scope Process RemoteSigned`.
Do not also install `opencv-python`; MediaPipe already uses `opencv-contrib-python`.

## 3. Webcam setup
Settings > Privacy & security > Camera: allow desktop apps. Close Teams/Zoom.
Check detection first (no training needed):

    python -m caregesture.demo --detect-only
Use `--camera 1` for an external webcam. Press Q to quit.

## 4. Collect samples
    python -m caregesture.collect_data
Get consent, use codes (P01, S01), never names. Keys 1-6 pick a gesture, SPACE records, Q quits.
No video or images are saved.

Suggested first dataset: 3 participants x 2 sessions x 6 gestures x 40 samples (1440 rows).
The script requires at least 20 per class from 2 sessions, which only proves the pipeline runs.
Within a session, move the hand, vary distance and angle, and use both hands.
For Neutral, record several relaxed shapes, not one.

Poses follow `src/data/gestures.ts`: Assistance = spread open palm, Water = C shape,
Food = bunched fingertips, Comfort = thumbs up, Discomfort = closed fist, Neutral = resting hand.

## 5. Dataset format
`data/raw/samples.csv`: `participant_id, session_id, label, lm00_x, lm00_y, lm00_z ... lm20_z`
(66 columns). Values are wrist-centred, palm-scaled, left hands mirrored.
`data/processed/` is reserved; nothing is written there yet.

## 6. Train
    python -m caregesture.train_model
Cross-validation leaves out a whole participant (3+ participants) or a whole session each time,
so near-identical frames never sit in both train and test. The scaler is fitted inside the pipeline.
The best model (macro F1) is refitted on all rows.
Output: `artifacts/gesture_model.joblib`, `metadata.json`, `confusion_matrix.png`.

## 7. Evaluate
Accuracy = share correct. Precision = when it says X, how often it is right.
Recall = how many real X it catches. F1 = balance of the two.
In the confusion matrix, rows are the truth and columns the prediction.
The cross-validation score picked the model, so it is slightly optimistic. For an honest number,
move `samples.csv` aside (e.g. rename to `train.csv`), collect a NEW person, rename that file to
`heldout.csv`, restore the training file, then:

    python -m caregesture.evaluate_model --data data/raw/heldout.csv

## 8. Live demonstration
    python -m caregesture.demo
    python -m caregesture.demo --threshold 0.8 --frames 8 --cooldown 30

## 9. Interpreting predictions
The score is the model's estimate, not a guarantee. Below the threshold: rejected.
Neutral and no hand: no request. A request appears once after 8 stable frames; relax the hand before
repeating. The same request within 30 s is suppressed. These defaults come from the frontend demo
and are not medically validated.

## 10. Limitations
- S03 held-out accuracy is 91.9% (247 frames). The person (P01) is also in training, so this does not measure new users.
- A classifier must pick one of six classes, so a random hand shape can score high. Better Neutral data helps.
- Single frames only; motion is not recognised.
- If two hands are visible, the larger one is used, which may be a caregiver's.
- Stability counts frames, so its duration depends on webcam speed.
- Cooldown resets when the program restarts.
- Only load model files you trained yourself.

## 11. FastAPI (Stage 5)
    app/main.py                     application, CORS, startup model loading
    app/config.py                   environment settings
    app/api/                        health.py, ml.py, requests.py (routes)
    app/schemas/                    request and response contracts
    app/services/ml_service.py      connects routes to caregesture
    app/services/prediction_session.py  one Predictor and lock per session
    app/core/                       model loading and error handling

The model is loaded once from `artifacts/gesture_model.joblib` and checked (feature version, six
classes, 63 inputs, scikit-learn version). If a check fails, health and predict return 503.

### Run (Windows PowerShell)
    cd backend
    .\.venv\Scripts\Activate.ps1
    python -m pip install -r requirements.txt
    python -m uvicorn app.main:app --reload
    python -m pytest
Swagger UI: http://127.0.0.1:8000/docs (needs internet for its scripts).
Settings: copy `.env.example` to `.env`, then add `--env-file .env`.

### Endpoints
| Method and path | Body | Result |
|---|---|---|
| GET /api/health | - | 200 ready, 503 not ready |
| GET /api/ml/status | - | model and settings |
| GET /api/ml/gestures | - | six classes |
| POST /api/ml/predict | session_id, features[63], feature_version (optional) | prediction |
| POST /api/ml/no-hand | session_id | restarts the count |
| POST /api/ml/reset | session_id | restarts the count, keeps cooldown |
| POST, GET /api/requests; PATCH /api/requests/{id}/status | see Swagger | 501 until Stage 7 |

Predict response:

    {"hand_detected": true, "gesture": "Water", "confidence": 0.94,
     "status": "Accepted", "request": "Patient requests water", "request_accepted": true}

Errors: `{"error": {"code": "...", "message": "...", "details": []}}` with 422 invalid input,
429 session limit, 503 model unavailable, 501 not implemented, 500 unexpected.

### Sessions
- One call is one frame. Send one at a time per session; about 10 per second is suggested.
- A gap over 2 s restarts the count.
- Idle sessions expire after 15 minutes; at most 200 exist.
- State is in memory: restarting (including `--reload`) clears cooldowns. Use ONE worker.
  Several workers or servers need a shared store such as Redis with per-session locking.
- No authentication or rate limiting. Keep it on 127.0.0.1; add both, plus HTTPS, before any
  networked use. A session ID is not a credential.

## 12. Stage 6: React connection (built; see ../README.md)
Design notes that the implementation follows:
Browser webcam -> MediaPipe tasks-vision HandLandmarker -> features -> POST /api/ml/predict.

    function extractFeatures(landmarks, width, height, handedness) {
      if (!landmarks || landmarks.length !== 21) return null
      const pts = landmarks.map(p => [p.x * width, p.y * height, p.z * width])
      const rel = pts.map(p => p.map((v, i) => v - pts[0][i]))
      const scale = Math.hypot(...rel[9])
      if (!(scale >= 1e-6)) return null
      const mirror = handedness === 'Left' ? -1 : 1
      return rel.flatMap(([x, y, z]) => [(x / scale) * mirror, y / scale, z / scale])
    }

Requirements: the same `hand_landmarker.task`; `landmarks` (not `worldLandmarks`);
`videoWidth`/`videoHeight`; an unmirrored input frame (mirror with CSS only);
`handedness[i][0].categoryName`; `numHands: 2`, keeping the largest hand by wrist-to-landmark-9
distance. This arithmetic matched Python on 200 random inputs. Whether the JavaScript DETECTOR
returns the same landmarks as Python's is NOT verified: compare both on the same images first.
Fallback: send frames to a new endpoint using `HandDetector`, processed in memory and never saved.

Files to connect:
- `pages/caregiver/GestureStation.tsx`: replace `simulateDetection` with API results; create a
  request only when `request_accepted` is true, using `gesture` and `confidence` (0-1).
- `pages/patient/Patient.tsx`: add the camera and consent; keep manual buttons.
- `context/DataContext.tsx` `create()`: keep as the single entry point. Its `settings.threshold`
  is 0-100 and admin settings do not reach the API yet.
- `services/requestService.ts`: stays on local storage until Stage 7. Its timeline text says
  "Simulated" for gesture requests and should change then.
- `context/AuthContext.tsx`: demo login only; real authentication is needed before deployment.
