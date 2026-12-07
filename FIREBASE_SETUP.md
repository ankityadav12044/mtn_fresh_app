# Firebase Notification Setup Guide

## Overview

```
Firebase Console (1 Project)
        │
        ├── Service Account JSON  →  Admin Dashboard Upload  →  DB save  →  Notifications ✅
        └── google-services.json →  Admin Dashboard Upload  →  DB save  →  APK Build ✅
                                                                    ↑
                                                     EAS Build pe automatically fetch hota hai
```

---

## Step 1 — Firebase Console Setup

### 1.1 Project Open Karo
```
https://console.firebase.google.com
→ Project: mtn-fresh-48b67
```

### 1.2 Sab Android Apps Register Karo
```
Project Settings → General → Your Apps → Add App → Android icon

Add karo (ek ek karke):
  com.mtnfresh.app
  com.vegmarket.app
  com.fruitmandi.app
  com.devstaging.app
```

### 1.3 google-services.json Download Karo
```
Project Settings → General → Your Apps
→ "google-services.json" download button dabao
```
> Sab 4 packages register hone ke baad hi download karo

### 1.4 Service Account JSON Download Karo
```
Project Settings → Service Accounts tab
→ "Generate new private key" button dabao
→ JSON file download hogi  (ye tumhara firebase_credentials hai)
```

---

## Step 2 — Admin Dashboard Pe Upload Karo

```
https://fresh.mtechnova.in/dashboard/
→ Sidebar: Push Notification
→ "Firebase Configuration" section
```

**Upload karo:**
| File | Field |
|------|-------|
| Service Account JSON (Step 1.4) | Service Account JSON *(required)* |
| google-services.json (Step 1.3) | google-services.json *(optional, APK build ke liye)* |

> ⚠️ Dono files ek hi Firebase project (`mtn-fresh-48b67`) ki honi chahiye — warna error aayega

**"Save Firebase Configuration" dabao** → Success message aayega.

---

## Step 3 — Verify (Test Karo)

Browser mein kholo:
```
https://fresh.mtechnova.in/dashboard/api/app/test_fcm.php?secret=mtnfresh_test_2026
```

Expected output:
```json
{
  "overall": "✅ ALL CHECKS PASSED",
  "checks": {
    "credentials_source": { "status": "OK", "source": "database" },
    "project_id":         { "status": "OK", "value": "mtn-fresh-48b67" },
    "oauth2_token":       { "status": "OK" }
  }
}
```

**Actual notification test** (user ka FCM token chahiye):
```
...test_fcm.php?secret=mtnfresh_test_2026&token=USER_FCM_TOKEN_HERE
```

FCM token kahan milega:
```sql
SELECT device_id FROM user WHERE device_id IS NOT NULL LIMIT 1;
```

---

## Step 4 — APK Build Karo

> ✅ **google-services.json ab automatically fetch hota hai build ke time pe** — manually copy karne ki zaroorat nahi.

### 4.1 EXPO_PUBLIC_API_URL Set Karo

EAS build se pehle environment variable set karo. 2 tarike hain:

**Option A — eas.json mein (per-build profile):**
```json
"production": {
  "env": {
    "EXPO_PUBLIC_API_URL": "https://fresh.mtechnova.in/dashboard/api/"
  }
}
```

**Option B — EAS Secrets (Recommended for multi-client):**
```bash
eas secret:create --scope project --name EXPO_PUBLIC_API_URL \
  --value "https://fresh.mtechnova.in/dashboard/api/"
```

### 4.2 Client Switch Karo
```bash
# Root folder mein
npm run client:mtnfresh
```

### 4.3 APK Build Karo
```bash
cd apps/mobile-app

# EAS Cloud Build (Recommended)
npm run build:apk

# Local Build
npm run build:apk:local
```

**Build ke time kya hoga (automatically):**
```
1. EAS → prebuildCommand chalata hai
2. scripts/fetch-google-services.js runs
3. EXPO_PUBLIC_API_URL se API call → DB se google-services.json fetch
4. android/app/google-services.json save hoti hai
5. expo prebuild → native files generate
6. Gradle build → APK ready ✅
```

---

## Multi-Client Workflow

Naya client ke liye:
```
1. Firebase Console → com.newclient.app add karo
2. google-services.json download karo (sab packages ke saath)
3. Admin Upload → Push Notification → Firebase Configuration
4. npm run client:newclient
5. EXPO_PUBLIC_API_URL set karo (us client ka API URL)
6. APK build karo
```

---

## Troubleshooting

| Error | Fix |
|-------|-----|
| `credentials_source: FAIL` | Admin Dashboard → Push Notification → Upload Service Account JSON |
| `oauth2_token: FAIL` | Firebase Console se fresh Service Account JSON download karo |
| `MISMATCH ⚠️` | Dono files same Firebase project (`mtn-fresh-48b67`) ki honi chahiye |
| Notification nahi aayi | Expo Go use mat karo — standalone APK pe test karo |
| `device_id` empty | User login karo → token auto-register hoga |
| `fetch-google-services: EXPO_PUBLIC_API_URL not set` | eas.json `env` ya EAS Secrets mein set karo |
| `fetch-google-services: HTTP 404` | API URL sahi hai? index.php accessible hai? |
| `fetch-google-services: not valid JSON` | Admin se google-services.json upload hua? |

---

## Important Files

| File | Location | Kya Karta Hai |
|------|----------|---------------|
| `firebase_credentials.json` | `server/dashboard/api/app/` | Backend notifications (file fallback) |
| `google-services.json` | `apps/mobile-app/android/app/` | APK build ke waqt Firebase SDK configure karta hai |
| `fetch-google-services.js` | `apps/mobile-app/scripts/` | Build time pe DB se google-services.json fetch karta hai |
| `fcm_service.php` | `server/dashboard/api/app/` | Notifications bhejta hai (DB se credentials padhta hai) |
| `test_fcm.php` | `server/dashboard/api/app/` | Diagnostic tool |

> **Note:** `firebase_credentials.json` aur `google-services.json` dono `.gitignore` mein hain — git pe push mat karo.
