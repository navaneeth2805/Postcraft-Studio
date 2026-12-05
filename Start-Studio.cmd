@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Install Node.js 24 LTS, then open this launcher again.
 pause
 exit /b 1
)
node --env-file-if-exists=.env server.mjs
if errorlevel 1 pause
