# HealthPredict AI

A local image processing and health information lab project using React, FastAPI, SQLite and Google Gemini. Use synthetic examples for study. The app has no clinical validation. Prior versions may have stored fabricated results or demonstration records. Treat those records as unverified.

## Project documentation

Read the [complete project manual](docs/HealthPredict.md) for the installation guide, illustrated lab exercises, system architecture, database design, all 22 API operations, configuration, tests and troubleshooting.

- [Printable PDF](docs/HealthPredict.pdf)
- [Editable Word document](docs/HealthPredict.docx)
- [OpenAPI 3.1 schema](docs/openapi.json)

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

1. Select **Sign up** and choose a username and password. For existing key-based records, choose **Sign in with an access key** and enter the account value from `APP_KEYS` in `.env`.
2. Open **Reports**, select **Blood report**, then **Preview text locally**. The preview should contain the sample hemoglobin value of 10.2 g/dL.
3. For cloud analysis, set a new `GEMINI_API_KEY` in `.env` and restart, or enter a temporary key in Settings. Never reuse an exposed key. Revoke it in the provider console. The local access key and Gemini key are separate.
4. Sign out or reload to clear the in-memory credentials and profile. Saved records remain in the database.

## Nearby hospitals

Open **Nearby hospitals** before signing in or choose **Hospitals** after signing in. Select **Use my location** to request browser permission, or type a city, area or landmark and choose the intended place. Browser location requires localhost or HTTPS.

The browser sends the search text or coordinates rounded to three decimal places to [Photon](https://github.com/komoot/photon). The map loads tiles from [OpenStreetMap](https://www.openstreetmap.org/copyright). Directions open [Google Maps](https://developers.google.com/maps/documentation/urls/get-started) with the selected destination. These services receive network requests directly. HealthPredict does not save searches or send them to Gemini.

The list shows up to ten named hospitals from the returned data within 10 km. Expand to 40 km if needed. Distances are straight-line estimates from the selected point. Coverage varies, public services may be unavailable, and listings do not confirm opening hours, emergency facilities or capacity. In an emergency, call local emergency services immediately.

## Local accounts and data

- Usernames are case-insensitive and accept 3–32 English letters, digits or underscores. Passwords must contain 12–128 characters. The database stores Argon2id hashes. There is no email or password recovery service.
- Password sign-in starts an eight-hour session. Sign out to revoke it on the server. Reloading clears the browser’s in-memory token. New accounts have separate records from existing access-key accounts.
- Anyone who can reach this local app can register and use its configured Gemini quota. Keep it on loopback. Existing installations should update dependencies with `backend/venv/bin/python -m pip install -r backend/requirements.txt` before restarting.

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
(cd frontend && npm ci && npm test && npm run build && npm audit)
```

Tests use temporary databases, synthetic uploads and mocked model responses. The optional command `backend/venv/bin/python test_models.py` makes live requests with a short test prompt and can consume quota.

## Medicine Assistant

Restart the backend after upgrading. Startup adds a shared reference table, separate from account-owned assessments and reports. The catalog covers nine generic ingredients and fourteen selected single-ingredient brands. Each card links to its brand references and NHS guidance. The catalog does not establish local availability, prescription status, bioequivalence or whether a medicine is appropriate for a particular person.

- **Generic finder** searches by name. Try Napa, Ace or acetaminophen. Check the exact formulation on the original packaging.
- **Scan prescription** extracts text locally using the same PDF and image processing as report preview. Try `frontend/public/samples/rx.pdf`. Mentions are unconfirmed search links. Verify the original and enter any missing items. You can also open the checker from a completed report.
- **Interaction checker** accepts exact names separated by commas. It checks duplicate ingredients, reported allergies and six pairs involving warfarin, ibuprofen or naproxen. Other pairs are explicitly unchecked. Use the linked ingredient cards for sources. The form is not saved.
- **Symptom information** links a topic to educational reading. The prototype limits this to ages 18–64 with confirmed inputs and no listed safety flags. Linked assessments also require a single supported symptom, low recorded risk, severity below 7 and no recorded chronic history. These are conservative software scope limits, not validated clinical thresholds. A missing alert never establishes safety.
- **Find an answer with Gemini** sends the question, ingredient and three public reference passages to Google only when requested. Gemini can select passage identifiers. The server supplies all displayed text from the database and rejects unexpected model fields. Other medicine features work without an API key.

Reference data lives in `backend/services/medicine_catalog.py` and pair rules in `backend/routes/medicines.py`. Check product labels and update the source date and tests when editing the catalog. Have a pharmacist review the data, rules and local product status before considering any clinical use.
