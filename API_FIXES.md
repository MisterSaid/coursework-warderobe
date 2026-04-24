# API Fixes Applied

## Issues Fixed

### 1. Double `/api/` Prefix in API Calls ✅
**Problem**: Frontend was calling `/api/profile/`, `/api/outfits/generate/`, etc., but `VITE_API_BASE_URL=http://localhost:8000/api` already includes `/api`, causing 404 errors at `/api/api/profile/`.

**Files Fixed**:
- `frontend/src/api/profile.js`: 
  - `/api/profile/` → `profile/`
  - `/api/profile/` (PUT) → `profile/`
  - `/api/profile/complete/` → `profile/complete/`

- `frontend/src/api/outfits.js`:
  - `/api/outfits/generate/` → `outfits/generate/`
  - `/api/outfits/save/` → `outfits/save/`
  - `/api/outfits/saved/` → `outfits/saved/`
  - `/api/outfits/{id}/like/` → `outfits/{id}/like/`

- `frontend/src/api/weather.js`:
  - `/api/weather/` → `weather/`

- `frontend/src/api/auth.js`: Already correct (uses relative paths)

### 2. InsecureKeyLengthWarning ✅
**Problem**: `SECRET_KEY=qwertyforcoursework` (19 bytes) below minimum 32 bytes for SHA256.

**Fix**: Updated in `backend/.env`:
```
SECRET_KEY=django-insecure-4k1@9z#x*w2$vq3m6n7p&q8r9s!t@u#v$w%x&y*z+a-b=c+d
```
New length: 64 bytes

## API Endpoints Now Working

| Endpoint | Frontend Call | Backend URL |
|----------|---------------|------------|
| Register | POST `auth/register/` | `/api/auth/register/` ✅ |
| Login | POST `token/` | `/api/token/` ✅ |
| Get Profile | GET `profile/` | `/api/profile/` ✅ |
| Update Profile | PUT `profile/` | `/api/profile/` ✅ |
| Complete Onboarding | POST `profile/complete/` | `/api/profile/complete/` ✅ |
| Generate Outfits | POST `outfits/generate/` | `/api/outfits/generate/` ✅ |
| Save Outfit | POST `outfits/save/` | `/api/outfits/save/` ✅ |
| Get Saved Outfits | GET `outfits/saved/` | `/api/outfits/saved/` ✅ |
| Like Outfit | POST `outfits/{id}/like/` | `/api/outfits/{id}/like/` ✅ |
| Get Weather | GET `weather/` | `/api/weather/` ✅ |

## Verification

- ✅ Django system checks: No issues
- ✅ SECRET_KEY: 64 bytes (meets 32 byte minimum)
- ✅ CORS: Correctly allows `http://localhost:5173`
- ✅ JWT Auth: Configured in REST_FRAMEWORK settings
- ✅ All API paths now properly resolve
