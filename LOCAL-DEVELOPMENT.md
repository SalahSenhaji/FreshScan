# Running FreshScan on Windows

Run these commands from the repository root in separate PowerShell terminals.

## Use the Azure API (default)

The local FastAPI server should be stopped. No local database is needed.

Dashboard:

```powershell
$python = "$env:LOCALAPPDATA\Python\pythoncore-3.14-64\python.exe"
& $python -m http.server 5500 --bind 127.0.0.1 --directory dashboard
```

Open [the dashboard](http://localhost:5500/index.html?api=azure). Open it through HTTP, not by double-clicking the HTML file. The dashboard's existing demo login is separate from the API login; Flutter uses the API login.

Flutter Web:

```powershell
Set-Location mobile
flutter run -d edge --web-hostname localhost --web-port 5501
```

## Use a local API and PostgreSQL

Start PostgreSQL, with the FreshScan schema and any development data already loaded. Keep your existing `backend/.env`; use `backend/.env.example` as a reference, and set a private `JWT_SECRET_KEY` for local login. Do not copy production credentials. Replace the Python path in these commands if your Python installation is elsewhere.

```powershell
$python = "$env:LOCALAPPDATA\Python\pythoncore-3.14-64\python.exe"
Set-Location backend
& $python -m pip install -r requirements-local.txt
$env:DB_BACKEND = 'postgresql'
& $python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

[Local API docs](http://127.0.0.1:8000/docs) and [database health](http://127.0.0.1:8000/api/health/database).

Start the dashboard as above and open [its local mode](http://localhost:5500/index.html?api=local). The API choice is kept for the current browser tab. Use `?api=azure` to go back.

For Flutter, restart with the local API address:

```powershell
Set-Location mobile
flutter run -d edge --web-hostname localhost --web-port 5501 --dart-define=FRESHSCAN_API_BASE=http://127.0.0.1:8000
```

Use a development employee account to test login and resolving alerts. Resolving an alert changes data on whichever API the app is using.
