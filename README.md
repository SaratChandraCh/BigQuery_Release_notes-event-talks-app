# ⚡ BigQuery Release Pulse

BigQuery Release Pulse is a premium web application built with a Python Flask backend and a modern vanilla HTML, CSS, and JS frontend. It aggregates, parses, and formats the official Google Cloud BigQuery release notes feed into structured, individual update cards and provides an interactive composer to share specific updates to X (formerly Twitter) conforming to character limit rules.

---

## ✨ Features

*   **📰 Granular Feed Parsing**: Takes the bulk-grouped daily release notes feed and splits them into distinct, structured cards based on update categories (Features, Changes, Issues, Deprecations).
*   **⚡ In-Memory Cache**: Caches feed contents locally in server memory for instant page loading, with a resilient fallback system to serve cached notes if the remote feed source is offline.
*   **🔄 Manual Sync with Spinners**: On-demand sync refresh button featuring interactive CSS spin animations and status badges.
*   **🔍 Live Search & Filtering**: Instant filter of updates by keywords and tags (Features, Changes, Issues, Deprecations) dynamically.
*   **📊 Performance Metrics**: Interactive stats panel aggregating counts of different types of updates.
*   **🐦 Custom X (Twitter) Composer**: 
    *   Generates a formatted draft layout: `BigQuery Release (Date): [Type] Update... #BigQuery #GoogleCloud [URL]`.
    *   Implements Twitter-compliant character length calculations (standardizing all URLs to count as exactly 23 characters).
    *   Flashes visual warning badges if the draft exceeds X's 280-character limit.
    *   Supports quick clipboard copying and direct redirection to the X intent page.
*   **🎨 Premium Glassmorphic UI**: High-fidelity dark mode styling leveraging radial background gradients, fluid hover state animations, customizable scrollbars, and modern typography.

---

## 🛠️ Tech Stack

*   **Backend**: Python, Flask, requests, BeautifulSoup4, ElementTree
*   **Frontend**: Plain HTML5 (Semantic elements), Vanilla CSS3 (Custom variables, radial gradients, animations), JavaScript (ES6+ fetch, local state, DOM manipulations)
*   **Icons**: Lucide Icons CDN
*   **Fonts**: Google Fonts (Outfit & Plus Jakarta Sans)

---

## 📂 Project Structure

```text
bq-releases-notes/
│
├── app.py                # Flask application, caching layers, XML/HTML parsers
├── .gitignore            # Git ignore configurations (venv, __pycache__, logs)
├── README.md             # Project documentation (this file)
│
├── templates/
│   └── index.html        # Front-end structure & modal overlays
│
└── static/
    ├── style.css         # Modern glassmorphic theme styling & transitions
    └── script.js         # AJAX request logic, state handlers, X limits validator
```

---

## 🚀 Quick Start

### Prerequisites
*   Python 3.8 or higher installed on your system.

### 1. Set Up Virtual Environment & Install Dependencies
Navigate to the root directory and run:

```powershell
# Create Python virtual environment
python -m venv venv

# Activate virtual environment
# Windows Powershell:
.\venv\Scripts\Activate.ps1
# Windows CMD:
.\venv\Scripts\activate.bat
# Linux/macOS:
source venv/bin/activate

# Install requirements
pip install flask requests beautifulsoup4
```

### 2. Run the Application
Start the Flask development server:

```powershell
python app.py
```

Open your web browser and navigate to:
👉 **[http://127.0.0.1:5000](http://127.0.0.1:5000)**

---

## 🔒 License
This project is open-source and available under the MIT License.
