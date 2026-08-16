# 🚀 BizzNova - Complete Step-by-Step Run Guide

Naye laptop ya PC par **BizzNova** project ko zero se lekar full running state me kaise chalana hai, uska step-by-step complete guide neeche diya gaya hai.

---

## 📑 Table of Contents
1. [Prerequisites Quick Check](#-1-prerequisites-quick-check)
2. [Step 1: Project Folder Open Karein](#-step-1-project-folder-open-karein)
3. [Step 2: Backend Setup & Run (FastAPI)](#-step-2-backend-setup--run-fastapi)
4. [Step 3: Frontend Setup & Run (React + Vite)](#-step-3-frontend-setup--run-react--vite)
5. [Step 4: Application Open & Test Karein](#-step-4-application-open--test-karein)
6. [Step 5: Pre-configured Demo Accounts](#-step-5-pre-configured-demo-accounts)
7. [⚠️ Common Errors & Solutions (Troubleshooting)](#️-common-errors--solutions-troubleshooting)

---

## 🔍 1. Prerequisites Quick Check

Sabse pehle terminal (Command Prompt ya PowerShell) open karein aur verify karein:

```bash
python --version   # Python 3.10+ hona chahiye
node -v            # Node.js 18+ ya 20+ hona chahiye
npm -v             # npm version show hoga
git --version      # Git version show hoga
```
*(Agar ye installed nahi hain, to pehle [REQUIREMENTS.md](file:///c:/Users/ASUS/OneDrive/Desktop/BizzNova/REQUIREMENTS.md) dekhein aur install karein).*

---

## 📂 Step 1: Project Folder Open Karein

1. **VS Code** open karein.
2. `File` > `Open Folder...` par click karein aur `BizzNova` root folder select karein.
3. VS Code me Terminal open karein (`Ctrl + ~` ya `Terminal` > `New Terminal`).

---

## 🐍 Step 2: Backend Setup & Run (FastAPI)

Backend ko run karne ke liye hume Python virtual environment banakar dependencies install karni hongi.

### 2.1 Backend directory me enter karein
```bash
cd backend
```

### 2.2 Python Virtual Environment banayein (`venv`)
* **Windows (Command Prompt / PowerShell)**:
  ```bash
  python -m venv venv
  ```
* **macOS / Linux**:
  ```bash
  python3 -m venv venv
  ```

### 2.3 Virtual Environment ko Activate karein
* **Windows (PowerShell)**:
  ```powershell
  .\venv\Scripts\Activate.ps1
  ```
  *(Agar script execution error aaye, to [Troubleshooting section](#️-common-errors--solutions-troubleshooting) dekhein).*
* **Windows (CMD)**:
  ```cmd
  .\venv\Scripts\activate.bat
  ```
* **macOS / Linux**:
  ```bash
  source venv/bin/activate
  ```
*(Activate hone ke baad terminal me `(venv)` likha dikhai dega).*

### 2.4 Dependencies Install karein
```bash
pip install -r requirements.txt
```

### 2.5 Environment File (`.env`) Create & Configure karein
Backend folder ke andar ek nayi file `.env` banayein (ya `.env.example` ko copy karke `.env` rename karein):

* **Windows Command**:
  ```bash
  copy .env.example .env
  ```
* **Mac / Linux Command**:
  ```bash
  cp .env.example .env
  ```

#### `.env` File Settings:
Aap `.env` file ko open karein aur values check karein:

```ini
# --- DATABASE CONFIGURATION ---
# Option 1 (Recommended for Instant / Easy Setup - No PostgreSQL required):
DATABASE_URL=sqlite:///./bizznova.db

# Option 2 (PostgreSQL use karne ke liye):
# DATABASE_URL=postgresql://postgres:password@localhost:5432/bizznova

# --- JWT SECRET KEY ---
JWT_SECRET=bizznova_super_secret_jwt_key_2026_dev_mode
JWT_ALGORITHM=HS256
JWT_EXPIRES_MINUTES=10080

# --- AI PROVIDERS (Optional but Recommended) ---
# Free key from https://aistudio.google.com/app/apikey
GEMINI_API_KEY=your_gemini_api_key_here
OPENAI_API_KEY=

# --- CLOUD STORAGE (Optional) ---
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# --- CORS & APP CONFIG ---
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
APP_ENV=development
APP_DEBUG=True
```

### 2.6 Demo Data Seed karein (Database Populate)
Is command se saare tables ban jayenge aur demo users/startups create ho jayenge:
```bash
python -m app.utils.seed
```
*Output aayega: `Demo data seeded. Login: founder@demo.com / Demo@1234`*

### 2.7 Backend Server Start karein
```bash
uvicorn app.main:app --reload --port 8000
```

🎉 **Backend Live hai:**
* **API Server**: [http://localhost:8000](http://localhost:8000)
* **Interactive Swagger Docs**: [http://localhost:8000/api/docs](http://localhost:8000/api/docs)
* **ReDoc**: [http://localhost:8000/api/redoc](http://localhost:8000/api/redoc)

*(Note: Is terminal window ko chalu rehne dein).*

---

## ⚛️ Step 3: Frontend Setup & Run (React + Vite)

Ab **ek naya terminal window/tab** open karein (`Ctrl + Shift + ~` ya `+` icon in VS Code terminal).

### 3.1 Frontend directory me enter karein
```bash
cd frontend
```

### 3.2 Frontend `.env` File Setup karein
* **Windows Command**:
  ```bash
  copy .env.example .env
  ```
* **Mac / Linux Command**:
  ```bash
  cp .env.example .env
  ```

Frontend `.env` file me ye line honi chahiye:
```ini
VITE_API_BASE_URL=http://localhost:8000
```

### 3.3 Node Dependencies Install karein
```bash
npm install
```

### 3.4 Frontend Development Server Start karein
```bash
npm run dev
```

🎉 **Frontend Live hai:**
* **UI URL**: [http://localhost:5173](http://localhost:5173)

---

## 🌐 Step 4: Application Open & Test Karein

1. Browser me open karein: **[http://localhost:5173](http://localhost:5173)**
2. Aapko BizzNova Login / Dashboard screen dikhegi.
3. Kisi bhi demo account se login karein (details neeche hain) ya naya account register karein!

---

## 👥 Step 5: Pre-configured Demo Accounts

Database seed hone ke baad ye 4 pre-configured accounts available hote hain:

| Role | Email | Password | Access Level |
| :--- | :--- | :--- | :--- |
| 🚀 **Founder** | `founder@demo.com` | `Demo@1234` | Full Founder Dashboard, AI Tools, Roadmap, Tasks, Metrics |
| 🎓 **Mentor** | `mentor@demo.com` | `Demo@1234` | Mentor review, Startup feedback |
| 💰 **Investor** | `investor@demo.com` | `Demo@1234` | Investor Pitch Deck viewer, Startup Discovery |
| 🛡️ **Admin** | `admin@demo.com` | `Demo@1234` | Admin Control Panel, User management |

---

## ⚡ Quick One-Click Shortcut (Windows Users)

Agar aap baar-baar dono servers manually nahi start karna chahte, to aap root folder me ye 2 command use kar sakte hain:

### Terminal 1 (Backend):
```powershell
cd backend; .\venv\Scripts\activate; uvicorn app.main:app --reload --port 8000
```

### Terminal 2 (Frontend):
```powershell
cd frontend; npm run dev
```

---

## ⚠️ Common Errors & Solutions (Troubleshooting)

### ❓ 1. PowerShell Script Execution Error (`running scripts is disabled on this system`)
* **Problem**: `.\venv\Scripts\Activate.ps1` run karne par `PSSecurityException` aata hai.
* **Fix**: PowerShell ko Administrator mode me kholein aur run karein:
  ```powershell
  Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
  ```
  Ya phir CMD use karein: `.\venv\Scripts\activate.bat`.

---

### ❓ 2. `Port 8000` ya `Port 5173` already in use
* **Problem**: `[Errno 10048] error while attempting to bind on address`
* **Fix (Windows)**:
  ```powershell
  # Port 8000 process kill karne ke liye:
  netstat -ano | findstr :8000
  taskkill /PID <PID_NUMBER> /F
  ```
  Ya backend ko doosre port par run karein:
  ```bash
  uvicorn app.main:app --reload --port 8001
  ```
  *(Frontend `.env` me `VITE_API_BASE_URL=http://localhost:8001` update karein).*

---

### ❓ 3. `psycopg2` ya PostgreSQL Installation Error
* **Problem**: Agar PostgreSQL installed nahi hai aur error aata hai.
* **Fix**: `backend/.env` file me SQLite use karein:
  ```ini
  DATABASE_URL=sqlite:///./bizznova.db
  ```
  Isme kisi external database software ki zaroorat nahi padti.

---

### ❓ 4. `npm install` fails ya dependency issues
* **Problem**: Node modules install nahi ho rahe.
* **Fix**:
  ```bash
  cd frontend
  npm cache clean --force
  npm install --legacy-peer-deps
  ```

---

### ❓ 5. AI Features kaam nahi kar rahe
* **Problem**: Startup validation ya AI tools response nahi de rahe.
* **Fix**: `backend/.env` me valid `GEMINI_API_KEY` daalein:
  ```ini
  GEMINI_API_KEY=AIzaSy...your_actual_key
  ```
  *(Free key link: https://aistudio.google.com/app/apikey)*.
