@echo off
rem Abre el kiosko en pantalla completa (modo kiosko). Para salir: Alt+F4.
rem Funciona desde la USB sin instalar nada. Requiere Microsoft Edge o Google Chrome.
set "F=%~dp0index.html"
set "U=file:///%F:\=/%"
set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if exist "%EDGE%" (
  start "" "%EDGE%" --kiosk "%U%" --edge-kiosk-type=fullscreen --no-first-run --user-data-dir="%TEMP%\kiosko-tecate-edge"
  exit /b
)
if exist "%CHROME%" (
  start "" "%CHROME%" --kiosk "%U%" --no-first-run --user-data-dir="%TEMP%\kiosko-tecate-chrome"
  exit /b
)
start "" "%F%"
