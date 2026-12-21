# HealthPredict AI

A local image processing and health information lab project using React, FastAPI, SQLite and Google Gemini. Use synthetic examples for study. The app has no clinical validation. Prior versions may have stored fabricated results or demonstration records. Treat those records as unverified.

## Run locally

Use Python 3.12 and Node.js 24. For image text extraction, install the Tesseract executable with English language data. PDF text extraction and image previews work without it.

On a fresh checkout, run the following from the project root.

```bash
python3.12 -m venv backend/venv
backend/venv/bin/python -m pip install --upgrade pip
backend/venv/bin/python -m pip install -r backend/requirements.txt
(cd frontend && npm ci)
./run.sh
```

For an existing installation, run `./run.sh`. Open [the app](http://127.0.0.1:3000) after the backend reports startup complete. Stop both servers with Ctrl+C.

1. The first run creates a random local access key in `.env`. Copy the value for `owner` inside `APP_KEYS` into the sign-in field. Copy only the value inside the double quotes.
2. Open **Report & Prescription Analyzer**, select **Demo CBC Blood Report**, then **Preview text locally**. The preview should contain the sample hemoglobin value of 10.2 g/dL.
3. For cloud analysis, set a new `GEMINI_API_KEY` in `.env` and restart, or enter a temporary key in Settings. Never reuse an exposed key. Revoke it in the provider console. The local access key and Gemini key are separate.
4. Sign out or reload to clear the in-memory credentials and profile. Saved records remain in the database.

## Local accounts and data

- Run `backend/venv/bin/python setup_init.py --add student2` and restart to add a separate account. Give the user only their key. Account names identify record owners. Replacing a key under the same name retains access to that account's records. Remove its entry and restart to disable access. Keep the owner entry.
- Requests use an Authorization bearer token. The dashboard, reports, assessments, chat history and attached context are scoped to the authenticated account. Use **Authorize** in [API docs](http://127.0.0.1:8000/docs) with the account key.
- SQLite defaults to `medical_app.db`. On startup the app adds an owner column to older tables. All preexisting rows belong to the local `owner` account because older copies contained no account mapping. Back up the database and uploads before upgrading. No demo rows are added at startup.
- Successful report analyses retain the original file in `uploads/` and extracted text in the database. Deleting a report removes the stored original and its record. Separate chat messages can still contain references to the report.
- Keep `.env`, the database, backups and uploads private. Storage is local and unencrypted. The launcher binds to loopback only. Anyone with filesystem access to these files can bypass app-level controls. Do not expose this development setup publicly.

## Document and AI processing

| Workflow | Behavior |
| --- | --- |
| Local PDF preview | PyPDF reads embedded text from up to 40 unencrypted pages. Scanned PDFs without a text layer may return no text. |
| Local image preview | Pillow checks the image, applies EXIF orientation, grayscale, a median filter and automatic contrast. The preview shows both stages. Tesseract reads the enhanced image when available. |
| Analyze with Gemini | Sends the original document and an extracted text excerpt to Google. The original may contain identifying information. |
| Symptoms and chat | Sends submitted details or messages, up to ten recent messages and any selected record context to Gemini. A small local keyword check can display an emergency warning without contacting Gemini. It can miss emergencies and produce false alerts. |
| Failure handling | Missing keys, model errors, unreadable reports and invalid response structures produce errors. No synthetic analysis is substituted. Schema validation cannot establish medical accuracy. |

Uploads accept PDF, JPEG, PNG and WebP up to 15 MiB. Images must be single-frame and at most 16 megapixels. Local preview does not persist a record. Verify extracted values against the original, especially decimals and medication names.

Use `GEMINI_MODEL` for the primary model and an optional JSON array in `GEMINI_FALLBACK_MODELS` for alternatives. Model availability depends on your Google account. The server key, if configured, is available for AI requests from all local accounts. Health status reflects database connectivity, not model availability.

## Verification

```bash
backend/venv/bin/python -m pytest -q
backend/venv/bin/python -m pip check
(cd frontend && npm ci && npm run build && npm audit)
```

Tests use temporary databases, synthetic uploads and mocked model responses. The optional command `backend/venv/bin/python test_models.py` makes live requests with a short test prompt and can consume quota.
