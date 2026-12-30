# CareGesture backend (stage 1): hand gesture recognition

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
- No model exists until you collect data; no accuracy has been measured.
- A classifier must pick one of six classes, so a random hand shape can score high. Better Neutral data helps.
- Single frames only; motion is not recognised.
- If two hands are visible, the larger one is used, which may be a caregiver's.
- Stability counts frames, so its duration depends on webcam speed.
- Cooldown resets when the program restarts.
- Only load model files you trained yourself.

## 11. Future React/FastAPI integration (not built)
- FastAPI wraps one `Predictor` per bed/camera; React sends landmarks or frames over WebSocket.
- `POST /requests` replaces the local-storage `create()` in the frontend, using
  `gesture`, `confidence` (0-1), `bedId`; the server should also enforce duplicate suppression.
- `GET/PUT /gesture-config` supplies threshold, stability frames and inactive gestures
  (the demo does not read the admin settings today).
- The frontend's Gesture Station stays in simulation mode until then.
