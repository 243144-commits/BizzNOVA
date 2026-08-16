# 📋 BizzNova - System & Software Requirements

Ye document un sabhi **Tools, Softwares, Dependencies aur API Keys** ki complete list hai jo **BizzNova** project ko kisi bhi naye laptop ya PC (Windows / Mac / Linux) par chalane ke liye zaroori hain.

---

## 💻 1. Minimum System Specifications (Hardware)

| Component | Minimum Requirement | Recommended Requirement |
| :--- | :--- | :--- |
| **OS** | Windows 10/11 (64-bit), macOS 12+, Ubuntu 20.04+ | Windows 11 / macOS (M1/M2/M3) / Ubuntu 22.04+ |
| **RAM** | 4 GB | 8 GB ya 16 GB |
| **Storage** | 2 GB free disk space | 5 GB+ free SSD space |
| **Processor** | Intel Core i3 / AMD Ryzen 3 | Intel Core i5 / AMD Ryzen 5 / Apple Silicon |
| **Internet** | Required for initial npm/pip installs & AI APIs | Stable broadband |

---

## 🛠️ 2. Required Core Softwares (Software Installation List)

Naye laptop me ye 4 software sabse pehle install hone chahiye:

### 1️⃣ Git (Version Control)
* **Purpose**: Code clone karne aur manage karne ke liye.
* **Version**: `2.30+` ya latest
* **Download**: [https://git-scm.com/downloads](https://git-scm.com/downloads)
* **Check command**:
  ```bash
  git --version
  ```

### 2️⃣ Python (Backend Runtime)
* **Purpose**: FastAPI backend server run karne ke liye.
* **Version**: `Python 3.10` se `Python 3.12` (Recommended: **Python 3.11** ya **3.12**)
* **Download**: [https://www.python.org/downloads/](https://www.python.org/downloads/)
* ⚠️ **Important (Windows users)**: Installation ke time **"Add Python to PATH"** checkbox par zaroor tick karein!
* **Check command**:
  ```bash
  python --version
  pip --version
  ```

### 3️⃣ Node.js & npm (Frontend Runtime)
* **Purpose**: React + Vite + TypeScript frontend build aur run karne ke liye.
* **Version**: `Node.js 18.x` ya `20.x LTS` (Recommended: **Node 20 LTS**)
* **Download**: [https://nodejs.org/](https://nodejs.org/)
* **Check command**:
  ```bash
  node -v
  npm -v
  ```

### 4️⃣ Database (PostgreSQL ya SQLite)
* **Option A (Easy / Zero Setup - Default Recommended for Quick Testing)**:
  * **SQLite**: Python ke sath pre-installed aata hai. Koi alag software install karne ki zaroorat nahi hai.
* **Option B (Production / Full Setup)**:
  * **PostgreSQL** (v14, v15, ya v16) + **pgAdmin 4**
  * **Download**: [https://www.postgresql.org/download/](https://www.postgresql.org/download/)

### 5️⃣ Code Editor (Optional but Recommended)
* **VS Code (Visual Studio Code)**
* **Download**: [https://code.visualstudio.com/](https://code.visualstudio.com/)
* **Recommended Extensions**:
  * Python (Microsoft)
  * Pylance
  * Tailwind CSS IntelliSense
  * ES7+ React/Redux/React-Native snippets
  * Prettier - Code formatter

---

## 📦 3. Project Dependencies Summary

### 🐍 Backend Dependencies (`backend/requirements.txt`)
Backend FastAPI server in packages par depend karta hai:

* **Core Web Framework**: `fastapi==0.115.6`, `uvicorn[standard]==0.32.1`
* **Data Validation & Settings**: `pydantic==2.10.3`, `pydantic-settings==2.7.0`, `email-validator==2.2.0`
* **Database & ORM**: `sqlalchemy==2.0.36`, `alembic==1.14.0`, `psycopg2-binary==2.9.10`
* **Auth & Security**: `python-jose[cryptography]==3.3.0`, `passlib[bcrypt]==1.7.4`, `bcrypt==4.0.1`
* **Utilities & HTTP**: `python-multipart==0.0.20`, `python-dotenv==1.0.1`, `httpx==0.28.1`
* **AI & Media Integration**: `google-generativeai==0.3.2`, `openai==1.59.9`, `cloudinary==1.44.1`
* **Testing**: `pytest==8.3.4`, `pytest-asyncio==0.25.0`

### ⚛️ Frontend Dependencies (`frontend/package.json`)
Frontend React application in packages par depend karta hai:

* **UI & Core**: `react==18.3.1`, `react-dom==18.3.1`, `react-router-dom==6.28.0`
* **Styling & Icons**: `tailwindcss==3.4.17`, `lucide-react==0.468.0`, `clsx`, `tailwind-merge`, `class-variance-authority`
* **Animation & Charts**: `framer-motion==11.15.0`, `recharts==2.15.0`
* **State & Data Fetching**: `zustand==5.0.2`, `@tanstack/react-query==5.62.7`, `axios==1.7.9`
* **Notifications**: `react-hot-toast==2.4.1`
* **Build Tooling**: `vite==6.0.5`, `typescript==5.7.2`

---

## 🔑 4. API Keys & Environment Requirements

Project ke features ko chalane ke liye required keys:

### 1. Gemini API Key (AI Features ke liye)
* **Required for**: Startup Idea analysis, Competitor research, AI Mentor suggestions.
* **Get Free Key**: [https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
* *Note: Agar key nahi bhi daalenge, tab bhi deterministic fallback mode me app chalegi.*

### 2. JWT Secret Key (Security ke liye)
* **Required for**: User Login & Auth tokens.
* **Value**: Koi bhi random strong string (e.g. `bizznova_super_secret_key_2026_xYz987!@#`).

### 3. Cloudinary Keys (Optional - File/Pitchdeck Uploads)
* **Website**: [https://cloudinary.com/](https://cloudinary.com/)
* `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

---

## 🌐 5. Ports & Network Access

Make sure aapke system me ye ports free hain:
* **Port 8000**: Backend FastAPI Server (`http://localhost:8000`)
* **Port 5173**: Frontend Vite React Server (`http://localhost:5173`)
* **Port 5432**: PostgreSQL Database (agar PostgreSQL use kar rahe hain)
