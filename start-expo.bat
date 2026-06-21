@echo off
title EasyCar - Expo Dev Server
cd /d "%~dp0"
echo.
echo ========================================
echo   EasyCar - Starting Expo Dev Server
echo ========================================
echo.
echo Clearing cache and starting Metro...
echo.
npx expo start -c
pause
