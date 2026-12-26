# HealthPredict AI project manual

HealthPredict is a local teaching application for exploring medical document processing, symptom assessments and reference lookup. A student can inspect a sample blood report, see the text the software extracted, and decide whether to send it for a model-generated summary. The same application supports separate accounts, conversations, medicine lookup and hospital search.

This guide covers the working project on 26 December 2026, including local changes. The API reports version 1.1.0. Use synthetic examples. The project has no clinical validation, and previous versions may have saved sample results.

![Figure 1. The overview for a new demonstration account. Activity counts start at zero.](images/overview.png)

### Guide to the manual

| If you want to | Read |
| --- | --- |
| Install the app and create an account | Sections 1–2 |
| Demonstrate reports, symptoms, chat, medicines and maps | Sections 3–7 |
| Understand the code, database and data sharing | Sections 8–10 |
| Integrate with the API or configure the service | Sections 11–13 |
| Verify a change or resolve a failure | Sections 14–15 |

## 1. Install and run the project

Use a local Linux environment with Bash, Python 3.12, the Python virtual environment module, Node.js 24 and npm. Start in the repository root, where `run.sh` and `setup_init.py` are located. The checkout directory can have any name.

### First installation

```bash
python3.12 -m venv backend/venv
backend/venv/bin/python -m pip install --upgrade pip
backend/venv/bin/python -m pip install -r backend/requirements.txt
(cd frontend && npm ci)
./run.sh
```

For image text recognition, install Tesseract with English language data. On Debian or Ubuntu, the packages are `tesseract-ocr` and `tesseract-ocr-eng`. Run `tesseract --list-langs` and look for `eng`. The sample text PDF works without Tesseract.

### What startup does

The launcher sets restrictive permissions for newly created files, prefers the project’s Python environment and invokes `setup_init.py`. On first use the setup script generates an owner access key if none exists. The API creates missing tables and initializes the medicine catalog. Vite serves the browser interface and forwards requests beginning with `/api` to FastAPI.

| Local address | Expected result |
| --- | --- |
| [App](http://127.0.0.1:3000/) | A sign-in page with a Sign up link and guest hospital search. |
| [Health check](http://127.0.0.1:3000/api/health) | A JSON response showing healthy status and a connected database. |
| [API explorer](http://127.0.0.1:8000/docs) | An interactive description of request fields and responses. |

### Later runs and upgrades

Run `./run.sh` again from the root. Stop both development servers with Ctrl+C in the launching terminal. Restart after changing `.env`. When updating an older checkout, back up the local data first, rerun the Python dependency installation and run `npm ci` inside `frontend`. The password feature requires `argon2-cffi`.

## 2. Create an account and manage records

### New users

1. Select **Sign up**. Choose a username with 3–32 English letters, numbers or underscores. The server trims surrounding spaces and stores the name in lowercase.
2. Enter and confirm a password of 12–128 characters. Choose **Create account**. A successful registration opens the overview immediately.
3. Use **Settings** for temporary profile defaults and, if needed, a temporary Gemini key. The theme preference stays in the browser. Credentials and the profile clear on reload.
4. Select **Sign out** when finished. To return, enter the username and password and choose **Sign in**. There is no email verification or password recovery workflow.

### Existing access-key users

Choose **Sign in with an access key**. Use only the value associated with the account under `APP_KEYS` in the local `.env` file. The Google credential belongs in the Gemini configuration. Signing up creates a separate record collection and does not migrate older records.

An administrator can add a key-based account with the following command, then restart the server. Share only the intended account’s value through a private channel.

```bash
backend/venv/bin/python setup_init.py --add student2
```

### Overview and History

The overview combines up to five recent assessments and five recent report summaries, sorts them by time and displays the newest five overall. The activity panel counts assessments, reports, chat messages and emergency assessment alerts. A pair of chat messages contributes two to the message total.

**History** loads the newest 50 assessments and 50 reports by default. Search within the loaded records or filter by type. Open **Details** to inspect a record, print it or discuss it in Chat. Older entries outside the loaded set will not appear in search.

Deleting a report removes its database row and original file. Separate chat messages and backups can still contain details. The current API has no individual assessment deletion or self-service account deletion operation.

## 3. Demonstrate local report extraction

This exercise checks the path from a browser upload to the extracted text. A Gemini key is unnecessary. The sample contains fictional data and is bundled at `frontend/public/samples/cbc.pdf`.

1. Open **Reports** and choose **Blood report** in Sample documents. The app selects the sample and supplies a title.
2. Select **Preview text locally**. The browser uploads the file to the local FastAPI server. The server returns the text and any image preview stages.
3. Find the hemoglobin entry and compare it with **10.2 g/dL** in the original. Check the decimal point and unit. The value is a transcription check for this sample.
4. Open History. A preview alone should leave the number of saved reports unchanged.

![Figure 2. Local extraction of the sample blood report. The original selection and extracted text can be checked side by side.](images/report.png)

### Optional cloud analysis

**Analyze with Gemini** sends the original file and a text excerpt to Google. A successful analysis saves the original and a record. Use only a synthetic document for this exercise. Section 4 explains how to distinguish extracted text from model output.

## 4. How the image-processing pipeline works

The parser in `backend/services/document_parser.py` selects a PDF or image path. It checks the filename and actual contents. The maximum upload is 15 MiB by default. A renamed extension does not convert the file.

### Text PDFs

PyPDF opens an unencrypted file of 1–40 pages and reads embedded text. The parser rejects more than 150,000 extracted characters. A scan can look legible to a person while containing no text layer. The PDF path does not render pages for optical character recognition (OCR), the conversion of image text into editable characters. For the image path, export one sample page as a supported image.

### Image processing stages

| Stage | Operation and reason |
| --- | --- |
| Validate | Pillow opens a JPEG, PNG or WebP image. The parser accepts a single frame of up to 16 million pixels and rejects a uniform blank image. |
| Orient and simplify | Apply the orientation stored in EXIF metadata, convert to grayscale and fit within 2,400 × 2,400 pixels while preserving proportions. |
| Filter | A 3 × 3 median filter replaces a pixel with the median of its neighborhood. This can suppress isolated specks but can also erase fine marks. |
| Adjust contrast | Automatic contrast stretches the grayscale intensity range. Compare the enhanced preview with the grayscale version, especially around punctuation. |
| Recognize text | When installed, Tesseract reads an English PNG stream with a 15-second timeout. The parser retains up to 150,000 characters. Missing or failed OCR can leave the text empty. |
| Return a preview | The server encodes two image thumbnails, each bounded by 520 × 520 pixels, as Base64 PNG data. The browser displays them alongside the text. |

### From preview to a saved analysis

Analysis parses the upload again. The model receives the original bytes, document category and up to 8,000 extracted characters. A response marked unreadable stops processing. For an accepted result, FastAPI writes a uniquely named file and saves the original filename, extracted text, summary and structured findings. Compare all generated statements against the source.

## 5. Symptoms and contextual chat

### Submit a symptom check

Open **Symptoms**. Enter the age, select an appropriate sex value or leave it unspecified, and add a symptom. A typed symptom must be added to the list before submission. Set severity and duration. Leave unknown measurements blank. Check units before submitting, particularly temperature and glucose.

The request accepts ages 0–125, 1–50 symptoms and severity from 1 to 10. These are input constraints. The interface sends “Unknown” for a blank duration. The API also uses “Unknown” when the duration is omitted.

### How an assessment is produced

1. The route excludes the separate patient name field from the model input. Free text may still contain identifying details.
2. A local pattern check scans the main concern and symptom names, descriptions and durations. A match can return a critical alert without a model call. This check can miss emergencies and can also match a phrase used in a different context.
3. Otherwise, the model receives the structured input. The service checks the response format before saving a result with the account ID and time. Editing the form clears the displayed result. A previously saved record remains in History.

Risk labels are Low, Moderate, High and Critical. They are categories produced by the software. The project has no measured probability calibration, diagnostic accuracy or clinical outcome data. In an emergency, contact local emergency services immediately.

### Continue in Chat

Open **Discuss in Chat** on a saved record or start a conversation from **Chat**. An assessment can supply symptoms, age, gender, risk, possible conditions and tests. A report can supply its title, type, diagnoses, abnormal values and prescriptions. Check which record is attached before sending a question.

The server retrieves up to ten earlier messages in chronological order for context. Discussing a record starts a new thread. Leaving Chat detaches the record. Starting another thread leaves the earlier one in the session list. Clearing a thread deletes that account’s messages for the selected ID. It does not remove the report or assessment behind the discussion.

## 6. Medicine lookup and the hybrid design

The medicine assistant combines a small reference catalog, explicit rules and an optional language model. Each has a separate responsibility. The catalog supplies the text, the rules decide which warnings and topic links to show, and Gemini can select passages for a question.

### Try the local tools

| Tool | Demonstration and expected behavior |
| --- | --- |
| Generic finder | Search for Napa, Ace or acetaminophen. Each points to the Paracetamol entry in this catalog. Compare its source links with the selected product. |
| Scan prescription | Open `frontend/public/samples/rx.pdf`. Local preview extracts text. A possible match opens a search. Verify the spelling and formulation against the source document. |
| Interaction checker | Enter `Napa, Ace`. Both names resolve to one ingredient, so the checker flags a duplicate. A pair outside its rules appears as unchecked. |
| Symptom information | Choose Fever, Headache, Hay fever or Heartburn. Complete the confirmation fields. The server can withhold topic links and return reasons for review. |

### What the rules cover

The nine generic entries are Paracetamol, Ibuprofen, Naproxen, Cetirizine, Omeprazole, Metformin, Amlodipine, Atorvastatin and Warfarin. The seed data includes fourteen selected brand names. Search supports aliases. Review uses exact names after trimming and case normalization.

The six pair rules cover Ibuprofen with Naproxen and Warfarin with each of Ibuprofen, Naproxen, Paracetamol, Atorvastatin and Omeprazole. Unknown products, duplicate ingredients and reported allergies can trigger alerts. An empty alert list cannot establish that a combination is safe.

Topic links require confirmed information, age 18–64 and no blocking conditions, medicines, allergies or alerts. A linked assessment must also have one supported symptom, low risk, severity below 7 and no recorded medical history. These limits define the prototype’s scope.

### What Gemini can return

The optional question feature sends one ingredient, a question and three stored passages to Gemini. The server accepts up to three identifiers drawn from `uses`, `effects` and `caution`. It removes duplicates and returns the corresponding stored text. The model can choose an irrelevant section or none. This flow does not generate a prescription.

## 7. Find nearby hospitals

Choose **Nearby hospitals** before signing in or **Hospitals** from the navigation. The finder runs in the browser without a Gemini key. Public map services require internet access. In an emergency, call local emergency services immediately.

### Search by position or place

1. Select **Use my location** and grant permission, or type a neighborhood, landmark or city. For a demonstration, try “Dhaka, Bangladesh” and select a matching place.
2. Check the center shown above the results. A typed place uses its mapped center, which may be far from your actual position. The blue dot marks that point.
3. Compare the numbered markers with the list. Select a result and choose **Directions in Google Maps** to open a route request to its coordinates.
4. If the first search is too narrow, choose **Expand to 40 km**. If location permission fails, enter a place manually. If tiles fail, the list can still provide directions.

### How the app ranks results

[Photon](https://github.com/komoot/photon) returns up to six place candidates for a typed search. The browser requests up to 50 nearby entries tagged `amenity:hospital` within 10 km or 40 km. It sends the search center rounded to three decimal places. Invalid coordinates, missing names and some nonclinical facility names are discarded.

The Haversine formula estimates the straight-line distance along a sphere. Let φ be latitude, λ longitude and Δ the difference between two points. Convert angles to radians before calculating.

```text
h = sin²(Δφ / 2) + cos(φ₁) × cos(φ₂) × sin²(Δλ / 2)
distance in km = 2 × 6,371 × asin(√min(1, h))
```

For points on the equator one degree apart, the result is 6,371 × π / 180, approximately 111.2 km. The service list is filtered by radius and sorted. Similar names within 250 m can be merged. The app shows at most ten entries.

Leaflet displays [OpenStreetMap](https://www.openstreetmap.org/copyright) tiles. Results depend on available listings and can omit closer facilities. Distances do not predict travel time. Verify opening hours, entrance location and services independently.

## 8. Architecture and code map

There are two local processes. Vite serves the React application on port 3000. FastAPI runs under Uvicorn on port 8000. The Vite proxy lets the browser use relative API paths. A separate browser path handles maps.

```text
Browser running React
  +-- /api requests --> Vite proxy --> FastAPI
  |                                      +-- SQLite database
  |                                      +-- Upload directory
  |                                      +-- PDF and image parser
  |                                      +-- Optional Gemini calls
  +-- Hospital search --> Photon and OpenStreetMap
  +-- Directions link --> Google Maps
```

### Where to make a change

| File or directory | Responsibility |
| --- | --- |
| `frontend/src/App.jsx` | Switches tabs and manages the profile, theme, session ID and selected records. |
| `frontend/src/components/` | Holds the sign-in form, navigation, dashboard, feature tabs, settings dialog and hospital map. |
| `frontend/src/api.js` | Manages the in-memory bearer credential, authentication requests and API error messages. |
| `frontend/src/hospitals.js` | Validates coordinates, computes distance, filters results and requests external listings. |
| `backend/main.py` | Registers routers, initializes the database, limits requests and exposes status endpoints. |
| `backend/routes/` | Implements accounts, symptoms, reports, chat, dashboard and medicines. |
| `backend/services/` | Contains the document parser, Gemini adapter and medicine reference data. |
| `backend/schemas.py` | Defines Pydantic request and response models. Individual routers also define local schemas. |
| `backend/models.py` and `backend/database.py` | Define SQLAlchemy tables, database sessions, owner checks and startup changes. |

The interface uses React 19, Vite 6, Tailwind CSS 3, Lucide icons and Leaflet 1.9. The Python dependencies are listed in `backend/requirements.txt`. The browser dependency tree is recorded in `frontend/package-lock.json`.

## 9. Database design and ownership

The default SQLite file is `medical_app.db` in the repository root. The application uses six tables. A row’s primary key identifies the row. Account ownership determines who can retrieve it through the API.

| Table | Key and important data |
| --- | --- |
| `accounts` | A generated ID beginning with `user:`, unique normalized username and Argon2id password hash. |
| `login_sessions` | SHA-256 digest of the opaque token, account ID and expiry as Unix time. One account can have multiple sessions. |
| `symptom_assessments` | Integer ID, owner, creation time, profile, symptoms, measurements, history, risk, possible causes, tests and summary. |
| `medical_reports` | Integer ID, owner, creation time, filename, absolute path, size, extracted text, findings, prescriptions and summary. The original file lives separately. |
| `chat_messages` | Integer ID, owner, conversation ID, time, sender, content, emergency flag, suggestions and sources. A conversation is a group of rows. |
| `medicine_catalog` | Generic name as the primary key and a JSON object containing the shared reference information. |

### Relationships and isolation

A password account’s generated ID becomes the owner of its records. A legacy account uses its configured key name as the owner. The application reserves the `user:` prefix for generated IDs. A username does not identify the owner directly. The database does not enforce these associations with foreign keys.

The `records(db, model)` helper filters by the authenticated owner. Use it before loading an assessment, report, chat thread or related context. The same conversation ID can exist under two owners. Report lists and dashboard summaries omit raw extracted text. The individual report endpoint returns it.

### Startup and older data

Startup creates missing tables and adds a missing owner column to older record tables. Rows without a prior owner mapping are assigned to the legacy `owner` account. The shared catalog is seeded separately. This startup routine handles specific schema changes only. Back up the database before changing a column or moving an installation.

## 10. Privacy and model behavior

### What crosses the local boundary

| Action | Destination and retention |
| --- | --- |
| Sign up or sign in | The local server checks credentials. The browser keeps the active bearer credential in memory. After eight hours the app returns to sign-in and clears unsaved drafts. |
| Preview a document or scan a prescription | The local server parses the uploaded bytes and returns text or image stages. Preview creates no saved report or retained original. |
| Analyze a report | Google receives the original and a text excerpt. Successful results and the original are retained locally. |
| Check symptoms or send a message | Unless a local alert ends processing, Google can receive the submitted details, recent conversation and selected context relevant to the action. Successful records are saved locally. |
| Review medicines | Rules run locally. The optional question feature sends the question, ingredient and reference passages to Google. Review inputs have no dedicated history table. |
| Find hospitals | Photon receives place text or rounded coordinates. The map requests tiles. Directions open Google Maps with the destination. HealthPredict does not save a location record. |

### How model responses are checked

The adapter in `backend/services/gemini_service.py` uses a request-specific key when supplied, otherwise the server key. It tries the configured primary model and distinct fallbacks in order. Each generation has a 35-second application timeout. The requested temperature is 0.1. The generation request includes a JSON schema.

Pydantic checks the response using strict validation. A malformed response can trigger a fallback attempt. A structurally valid answer can still contain factual errors. Failed generation does not create a substitute analysis. For chat, the service saves the user message and reply together after successful generation.

### Local-use boundary

Anyone who can reach the registration endpoint can create an account and use the configured server quota. Keep the development app bound to loopback. Local files are unencrypted. Do not use real patient records, put secrets into screenshots, or publish the database, uploads or environment file. A public deployment would require a separate security and privacy review.

## 11. HTTP API reference

The local API base is `http://127.0.0.1:8000`. The paths below are complete. Except for the root, health check, signup and signin, send `Authorization: Bearer <token>`. A legacy access key also works for record requests. Use the [live OpenAPI schema](http://127.0.0.1:8000/openapi.json) for field types and the interactive explorer for testing.

| Method and path | Behavior |
| --- | --- |
| GET / | Project name and service links. |
| GET /api/health | Database connectivity and version. |
| POST /api/auth/signup | Returns 201 with owner, token and expires_in (seconds). |
| POST /api/auth/signin | Return owner, a fresh token and expires_in (seconds). |
| POST /api/auth/signout | Revoke the supplied session token. Returns 204. |
| GET /api/account | Display the current account name. |
| GET /api/dashboard/stats | Counts, recent records and aggregate distributions. |
| POST /api/symptoms/assess | Validate input, assess and save the result. |
| GET /api/symptoms/history | Recent assessments, newest timestamps first. |
| GET /api/symptoms/{assessment_id} | One account-owned assessment. |
| POST /api/reports/preview | Multipart file to local text and preview stages. |
| POST /api/reports/analyze | Multipart file to saved analysis. |
| GET /api/reports/all | Recent report summaries. |
| GET /api/reports/{report_id} | One report including extracted text. |
| DELETE /api/reports/{report_id} | Delete a report and its original. |
| POST /api/chat/message | Save a successful message pair and return the reply. |
| GET /api/chat/sessions | Thread counts and latest message excerpts. |
| GET /api/chat/history/{session_id} | Messages in ascending ID order. |
| DELETE /api/chat/history/{session_id} | Clear this account’s selected conversation. |
| GET /api/medicines | Read the shared catalog. |
| POST /api/medicines/review | Return rule results and unchecked pairs. |
| POST /api/medicines/explain | Return selected catalog passages. |

Assessment and report lists accept `limit` from 1 to 100, default 50. Hospital search is a direct browser request. There is no hospital endpoint in this API.

## 12. Worked API examples

### Exercise the local API without a cloud key

Use a disposable account created in the interface. Save this example as a script in the project root and run it with `backend/venv/bin/python`. The password prompt hides input. The example keeps the token in memory and signs out in the final step.

```python
from getpass import getpass
from fastapi.testclient import TestClient
from backend.main import app

with TestClient(app) as client:
    credentials = {"username": input("Username: "),
                   "password": getpass("Password: ")}
    login = client.post("/api/auth/signin", json=credentials)
    login.raise_for_status()
    token = login.json()["token"]
    client.headers["Authorization"] = "Bearer " + token
    try:
        response = client.post("/api/medicines/review",
                               json={"medicines": ["Napa", "Ace"]})
        response.raise_for_status()
        print(response.json()["alerts"])
    finally:
        client.post("/api/auth/signout").raise_for_status()
```

This uses FastAPI’s in-process test client with the configured local database. It should print a duplicate ingredient alert. Unlike the automated suite, this example opens the configured database and creates a temporary login session.

### Other request formats

| Operation | Required or useful inputs |
| --- | --- |
| Symptom assessment | Send JSON such as `{"age": 25, "gender": "Unspecified", "symptoms": [{"name": "Headache", "severity": 3, "duration": "1 day"}]}`. This can call Gemini and save a record. |
| File upload | Use multipart field `file`. Analysis also accepts `title` and `report_type`. Supported types are `lab_report`, `prescription`, `imaging`, `discharge_summary` and `other`. |
| Chat | Send `session_id` and `message`. Optional fields are `context_report_id` and `context_assessment_id`. Use a separate ID per thread. |
| Medicine question | Send `generic` exactly as listed and `question` of 1–400 characters. The reply contains a `passages` array. |

## 13. Configuration and maintenance

The settings class reads the root `.env` file. Names are case-sensitive. Keep real secrets outside tracked files. Check `.env.example` for the project’s sample configuration and restart the backend after edits.

| Setting | Meaning and default |
| --- | --- |
| `APP_KEYS` | JSON object mapping legacy account names to distinct ASCII access keys of at least 32 characters without whitespace. The setup script generates keys. |
| `GEMINI_API_KEY` | Optional server credential shared by authenticated requests that supply no override. Empty leaves cloud features unavailable unless a temporary key is provided. |
| `GEMINI_MODEL` | Primary model ID. The code default is `gemini-flash-latest`. Availability depends on the provider account. |
| `GEMINI_FALLBACK_MODELS` | JSON array of alternative model IDs. The default repeats the primary ID, so deduplication leaves one attempt with the default settings. |
| `DATABASE_URL` | SQLAlchemy connection string. Defaults to the project’s SQLite file. |
| `UPLOAD_PATH` | Directory for retained originals. Defaults to `uploads` at the project root. |
| `MAX_FILE_SIZE_MB` | Integer from 1 through 15. The implementation counts units of 1,048,576 bytes. |

The optional `X-Gemini-Api-Key` header overrides the server credential for assessment, report analysis, chat and medicine explanation. The account token belongs in the separate Authorization header.

### Back up and restore a local installation

1. Stop both servers. Copy the database, uploads and environment configuration to protected storage. Keep any SQLite sidecar files with the database. Keep credentials private.
2. Restore the files to their original paths on an isolated copy. Report records contain absolute file paths. Moving only the upload directory leaves those references stale.
3. Start the copy, verify the health endpoint and sign in with a known test account. Compare counts and open a sample record before relying on the backup.

If a legacy key is exposed, replace its value while preserving its owner name and restart. Revoke an exposed Gemini key through the provider and update each configured copy.

## 14. Verification and demonstration plan

### Reproduce the software checks

Run the commands from the repository root after installing dependencies. The frontend unit tests use Node’s built-in test runner for session handling and hospital search. They do not open a real browser.

```bash
backend/venv/bin/python -m pytest -q
backend/venv/bin/python -m pip check
(cd frontend && npm test && npm run build)
(cd frontend && npm audit)
```

| Check | Observed result and scope |
| --- | --- |
| Backend suite | 36 tests passed. The tests use temporary databases, synthetic inputs and mocked model calls. Cases include account isolation, session expiry, parser failures, report rollback and medicine rules. |
| Frontend unit suite | 6 tests passed. Coverage includes session expiry, distance, malformed coordinates, ranking and duplicates, list size and provider errors. |
| Production build | Vite completed the frontend build. The output directory is `frontend/dist`. The build alone does not start FastAPI or provide the development proxy. |
| Browser walkthrough | A temporary account opened the overview and extracted the expected value from the sample blood report. Figures 1 and 2 show this run. |

### Five-minute classroom demonstration

1. Register a demonstration account and show its empty activity totals. Open Reports, preview the sample CBC and find 10.2 g/dL. Show that a preview leaves History empty.
2. Look up Napa in Medicines. Enter Napa and Ace in the interaction checker and identify why two product names yield one ingredient.
3. Open Hospitals and search for Dhaka, Bangladesh. Explain the difference between the search center and the user’s actual location. This step requires network access.
4. Sign out, sign back in and check the account name. Use a second test account to illustrate separate record ownership if sample analyses have been saved.

The optional `test_models.py` script contacts the provider and may consume quota. It is separate from the automated tests. The test counts measure software behavior. They do not establish medical accuracy, OCR accuracy across a population or hospital coverage.

## 15. Troubleshooting and future work

### Start with the failing layer

| Symptom | What to check |
| --- | --- |
| The page fails to open | Start `./run.sh` from the root. Check the terminal for occupied ports or missing dependencies. Vite requires port 3000 and the backend uses 8000. |
| The UI loads but requests fail | Compare the health endpoint on ports 3000 and 8000. If only 8000 works, inspect the Vite proxy. If both fail, inspect the backend startup log. |
| Medicines returns 404 | Check the backend explorer for `GET /api/medicines`. Restart an older server from the current checkout. A 401 for an unauthenticated request indicates that the route exists. |
| Sign-in fails or history looks empty | Verify the account method and username. Sign in again after a reload or expired session. A new password account has separate history from the legacy owner. |
| Preview is empty | Check whether the PDF has selectable text. For an image, check the English OCR installation and compare both preview stages. Try a clearer synthetic sample. |
| HTTP 409, 413 or 422 | Read the response detail. Check for a duplicate username or file conflict, an oversized request, missing fields, or an unreadable document. |
| HTTP 502 or 503 | A model reply may have failed validation, or a dependency may be unavailable. Check database health, model ID, key and quota separately. The health endpoint does not contact Gemini. |
| Hospital search fails | Try a typed city and country, confirm network access and retry later. A denied position request and a provider outage require different remedies. |

### Priorities before wider use

The project has no clinical evaluation, comprehensive medicine database or verified facility availability. A useful next experiment is to compare OCR output with hand-checked synthetic documents and count decimal, unit and spelling errors separately.

For deployment beyond a trusted local machine, plan for registration controls, request throttling, account recovery, encrypted storage, retention policies, versioned migrations and independent review. These items remain future work.
