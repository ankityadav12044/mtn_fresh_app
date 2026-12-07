# 🌿 MTN Fresh — Enterprise Quick-Commerce & Multi-Client SaaS Platform

> **Scalable Multi-Tenant Quick-Commerce Platform** powering Farm-Fresh Delivery ecosystems. Includes an **Expo React Native Mobile App**, a **React 19 + Vite Customer Web Store**, and a dedicated **PHP/MySQL Admin Dashboard, Orders & POS Engine**.

---

## 🏗️ Monorepo Architecture Overview

```text
MTN_fresh/
├── clients/                 # 🏢 Multi-Client Master Branding & Configs
│   ├── vegmarket/           # VEG Market config, logo, icon, adaptive-icon
│   ├── mtnfresh/            # MTN Fresh config, logo, icon, adaptive-icon
│   └── fruitmandi/          # Fruit Mandi config, logo, icon, adaptive-icon
│
├── apps/
│   ├── mobile-app/          # 📱 Mobile App (Expo SDK 58 + React Native)
│   └── web-store/           # 🛒 Customer Web Storefront (React 19 + Vite + TypeScript)
│
├── server/
│   ├── dashboard/           # 📊 Admin Management Portal, POS & Invoicing (HTML/CSS/JS)
│   │   └── api/             # ⚡ Core REST APIs (new_api.php, driverapi.php, fcm)
│   └── config/              # ⚙️ Database bootstrap & dynamic .env loader (db.php)
│
├── database/
│   └── mtn-fresh.sql        # 🗄️ Master Database Schema & Initial Catalog
│
├── scripts/
│   ├── set-client.js        # ⚡ Unified One-Command Multi-Client Switcher
│   └── freshctl             # 🚀 VPS Deployment & Multi-Tenant Management CLI
│
├── package.json             # Root script orchestrator
└── README.md                # 📖 Platform Documentation
```

---

## ⚡ Client Switching (One Command For Everything)

Switch the **Mobile App**, **Web Store**, and **Admin Dashboard** simultaneously to any client with a single command from the root directory:

```bash
# Switch entire platform to VEG Market:
npm run client:vegmarket

# Switch entire platform to MTN Fresh:
npm run client:mtnfresh

# Switch to any custom client:
npm run client:use <client_slug>
```

### What this command automatically does:
1. 📱 **Mobile App (`apps/mobile-app`)**:
   - Updates `app.json` (App Name, Android Package, URL Scheme).
   - Generates `.env` (`EXPO_PUBLIC_APP_NAME`, `EXPO_PUBLIC_API_URL`, etc.).
   - Swaps branding assets in `assets/images/` (`logo.png`, `icon.png`, `adaptive-icon.png`).
   - Automatically registers package in `google-services.json`.

2. 🛒 **Web Store (`apps/web-store`)**:
   - Copies client logo to `public/images/logo.png`.
   - Generates `.env` (`VITE_APP_NAME`, `VITE_API_BASE_URL`, `VITE_DASHBOARD_BASE_URL`).
   - Updates page `<title>` in `index.html`.

3. 📊 **Admin Dashboard (`server/dashboard`)**:
   - Copies client logo to `assets/images/logo.png`.
   - Updates `server/config/.env` target database (`DB_NAME=fresh_<client_slug>`).
   - Updates dashboard `<title>` on the Sign In page.

---

## 🧪 How to Run & Demo Test (Client-Wise)

### 1. 📱 Testing Mobile App (Expo Go)
```bash
# 1. Activate your target client (e.g. VEG Market)
npm run client:vegmarket

# 2. Start Expo server
cd apps/mobile-app
npm install
npx expo start
```
- Open the **Expo Go** app on your Android or iOS device.
- Scan the terminal QR code.
- The app will run live with the selected client's branding, logos, categories, and products!

---

### 2. 🛒 Testing Web Store (Customer Website Demo)
```bash
# 1. Activate your target client (e.g. VEG Market)
npm run client:vegmarket

# 2. Start the web storefront
cd apps/web-store
npm install
npm run dev
```
- Open **`http://localhost:5173`** in your browser.
- The website will display the active client's logo, colors, and live products directly from the API.
- To test another client (e.g. MTN Fresh), run `npm run client:mtnfresh` in the root and reload the browser!

---

### 3. 📊 Testing Admin Dashboard (Portal & POS)

#### Option A: Direct Live Cloud Demo (Instant — No setup required)
You can directly test the live demo dashboards running on the VPS:
- 🟢 **VEG Market Admin:** [https://vegmarket.fresh.mtechnova.in/dashboard/](https://vegmarket.fresh.mtechnova.in/dashboard/)
- 🌿 **MTN Fresh Admin:** [https://fresh.mtechnova.in/dashboard/](https://fresh.mtechnova.in/dashboard/)
- **Default Credentials:** Username: `admin` &nbsp;|&nbsp; Password: `admin123@`

#### Option B: Local Code Testing (When modifying HTML/CSS/JS/APIs)
```bash
# 1. Activate your target client (e.g. VEG Market)
npm run client:vegmarket

# 2. Run local PHP development server
cd server
php -S localhost:8000
```
- Open **`http://localhost:8000/dashboard/index.html`** in your browser.
- Login with `admin` / `admin123@`.
- Test local changes, order management, POS billing, and product catalog updates.

---

## ➕ How to Add a New Client in 60 Seconds

1. Create a new folder inside `clients/`:
   ```bash
   mkdir -p clients/apnamart/assets
   ```
2. Add `clients/apnamart/client.json`:
   ```json
   {
     "slug": "apnamart",
     "name": "Apna Mart",
     "package": "com.apnamart.app",
     "domain": "apnamart.fresh.mtechnova.in",
     "apiUrl": "https://apnamart.fresh.mtechnova.in/dashboard/api/app/new_api.php",
     "dashboardUrl": "https://apnamart.fresh.mtechnova.in/dashboard/",
     "phone": "919262709660",
     "email": "support@apnamart.fresh.mtechnova.in"
   }
   ```
3. Place `logo.png`, `icon.png`, and `adaptive-icon.png` inside `clients/apnamart/assets/`.
4. Switch to the new client:
   ```bash
   npm run client:use apnamart
   ```
*Done! All 3 apps are now configured for the new client.*

---

## 📦 Building Production APKs

To build a standalone production release APK for Android:

```bash
cd apps/mobile-app

# 1. Ensure target client is set
npm run client:vegmarket

# 2. Build local release APK (Requires Android SDK on Mac/Linux)
npm run build:apk:local
# Output APK will be in: apps/mobile-app/android/app/build/outputs/apk/release/app-release.apk

# 3. Or build via Expo Cloud EAS:
npx eas build -p android --profile preview
```

---

## 👥 Git Collaboration & Workflow Rules

To ensure production stability, follow these guidelines:

1. **Never commit directly to `master`**:
   Always create a new feature branch for your task:
   ```bash
   git checkout -b feature/<your-task-name>
   ```
2. **Commit your changes**:
   ```bash
   git add .
   git commit -m "feat: describe your feature or fix"
   ```
3. **Push and Open a Pull Request (PR)**:
   ```bash
   git push origin feature/<your-task-name>
   ```
   Open a PR on GitHub. Once reviewed, it will be merged into `master`.

---

## 🚀 VPS Deployment (Selective & Global Updates)

Once code is merged into `master`, you can deploy to VPS clients right from your local terminal with one command:

### 1. Update a Specific / Selected Client Only
If you only want to push code to a single client without touching others:
```bash
# Update VEG Market only:
npm run deploy:vps -- vegmarket

# Update MTN Fresh only:
npm run deploy:vps -- mtnfresh

# Update Dev Staging only:
npm run deploy:vps -- dev
```

### 2. Update ALL Clients at Once
To deploy the latest code to all registered clients across the platform:
```bash
npm run deploy:vps
# or
npm run deploy:vps -- all
```

### 3. Direct VPS CLI (via SSH or aaPanel Terminal)
```bash
freshctl list                        # View all clients and status
freshctl update-code <slug>          # Update selected client
freshctl update-code all             # Update all clients
```

---

## 🔒 Security & Best Practices
- Every client instance operates with an **isolated MySQL database**, **independent user**, and **separate password**.
- Uploads folders have PHP execution strictly disabled via Nginx rules.
- Environment variables (`.env`) are placed outside public document roots and kept out of Git.
- All domains are auto-secured using Let's Encrypt Wildcard ECC SSL (`*.fresh.mtechnova.in`).

<!-- Webhook Auto-Deploy Verified -->
