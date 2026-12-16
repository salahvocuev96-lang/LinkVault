@echo off
cd /d "%~dp0"
if not exist "node_modules\next\package.json" (
 call npm ci
 if errorlevel 1 goto failed
)
if not exist ".next\BUILD_ID" (
 call npm run build
 if errorlevel 1 goto failed
)
echo LinkVault - http://localhost:3210
call npm start
if errorlevel 1 goto failed
exit /b 0
:failed
echo Unable to start LinkVault. Check Node.js or port 3210.
pause
exit /b 1
