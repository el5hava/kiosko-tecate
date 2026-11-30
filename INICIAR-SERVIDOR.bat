@echo off
rem Abre el kiosko desde http://localhost para poder INSTALARLO como app (PWA) en esta computadora.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0servidor.ps1"
pause
