@echo off
title EasyCar - Startup Manager
color 0A

echo =======================================================
echo          EasyCar Project Setup and Run Script
echo =======================================================
echo.

set ROOT_DIR=%~dp0
set BACKEND_DIR=%ROOT_DIR%easycar-backend
set ML_DIR=%ROOT_DIR%ml-service

echo [1/3] Checking Frontend Dependencies...
cd /d "%ROOT_DIR%"
if not exist "node_modules\" (
    echo Installing frontend modules...
    call npm install
) else (
    echo Frontend modules already installed.
)
echo.

echo [2/3] Checking Backend Dependencies...
cd /d "%BACKEND_DIR%"
if not exist "node_modules\" (
    echo Installing backend modules...
    call npm install
) else (
    echo Backend modules already installed.
)
echo.

echo [3/3] Checking ML-Service Dependencies...
cd /d "%ML_DIR%"
if not exist "venv\" (
    echo Creating Python virtual environment...
    python -m venv venv
    echo Installing ML-Service requirements...
    call venv\Scripts\activate.bat
    pip install -r requirements.txt
    deactivate
) else (
    echo ML-Service virtual environment already exists.
)
echo.

echo =======================================================
echo          Starting Services in New Windows...
echo =======================================================
echo.

echo Starting ML-Service...
cd /d "%ML_DIR%"
start "EasyCar - ML Service" cmd /k "venv\Scripts\activate.bat && python app.py"

echo Starting Backend API...
cd /d "%BACKEND_DIR%"
start "EasyCar - Backend" cmd /k "npm run dev"

echo Starting Frontend (Expo)...
cd /d "%ROOT_DIR%"
start "EasyCar - Expo Frontend" cmd /k "npx expo start -c"

echo.
echo All services have been launched in separate windows!
echo You can close this startup window now.
pause
