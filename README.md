# CareGesture frontend (stage 1)

Needs Node.js 18 or newer.

    npm install
    npm run dev

Done: public pages, caregiver and administrator screens (demo data).
Check photo licences before sharing.
Patients, requests and staff are sample data kept in the browser.

## Stage 6: webcam recognition

    Patient page webcam -> MediaPipe Tasks Vision (browser) -> 63 features
      -> POST /api/ml/predict -> Random Forest + threshold, 8 frames, cooldown (backend)
      -> request_accepted -> DataContext.create() -> requestService (localStorage)
      -> caregiver tab of the same browser

Only feature numbers are sent. Video is never uploaded or recorded.

| File (frontend/) | Role |
|---|---|
| src/components/patient/GestureCamera.tsx | camera panel on the patient page |
| src/services/recognitionController.ts | camera lifecycle and prediction loop |
| src/services/handTracker.ts | browser MediaPipe |
| src/services/features.ts | same maths as feature_extractor.py |
| src/services/mlApi.ts | all backend calls |
| src/services/gestureRequest.ts | accepted prediction to DataContext.create() |
| src/services/recognitionStatus.ts | latest status for Gesture Station |
| scripts/copy-mediapipe.mjs | copies WASM and backend hand model into public/ |

### Run (Windows PowerShell, two terminals, starting in caregesture-new)
Terminal 1:

    cd backend
    .\.venv\Scripts\Activate.ps1
    python -m uvicorn app.main:app

Terminal 2:

    cd frontend
    npm install
    npm run dev

Open http://localhost:5173 (use `localhost`, not the network address: the camera needs a secure
origin and the API only allows localhost/127.0.0.1 port 5173).
Sign in as Patient, press Start Camera. In a SECOND TAB open /login and sign in as Caregiver.
Do not refresh the patient tab afterwards: both tabs share the demo login storage.

Settings: `frontend/.env.example` (VITE_API_URL). Restart `npm run dev` after changing it.

### Tests
    cd frontend; npm test
    cd backend; python -m pytest
If feature_extractor.py changes, update features.ts and FEATURE_VERSION, then run
`..\backend\.venv\Scripts\python scripts/make_parity_fixture.py` in frontend/.

### Limitations
- Requests are stored in this browser only; no database or cross-device sync (Stage 7).
- Switching tabs or minimising the patient window pauses recognition.
- Leaving the "Ask for Help" tab stops the camera.
- Admin threshold and stability settings do not change the backend (use backend/.env).
  Gestures switched off by the admin and paused beds are respected by the app.
- No authentication. Local demonstration only; not an emergency or clinical system.
