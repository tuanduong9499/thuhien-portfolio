@echo off
rem In cv.html ra 3 file PDF trong assets\cv. Chay lai moi khi sua noi dung.
setlocal
cd /d "%~dp0"
set "BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%BROWSER%" set "BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not exist "%BROWSER%" set "BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%BROWSER%" (
  echo Khong tim thay Edge hoac Chrome.
  if not "%~1"=="/q" pause
  exit /b 1
)
if not exist assets\cv mkdir assets\cv
set "WORK=%TEMP%\xuat-cv"
if not exist "%WORK%" mkdir "%WORK%"
set FAILED=0
for %%L in (vi en ru) do call :export %%L
if "%FAILED%"=="0" (echo Xong. CV nam trong assets\cv) else (echo CO LOI: xem thong bao o tren.)
if not "%~1"=="/q" pause
exit /b %FAILED%

:export
set "NAME=CV-Phan-Thi-Thu-Hien-%1.pdf"
if exist "%WORK%\%NAME%" del "%WORK%\%NAME%"
echo Dang tao %NAME% ...
start "" /wait "%BROWSER%" --headless --disable-gpu --no-first-run --user-data-dir="%WORK%\browser" --virtual-time-budget=15000 --no-pdf-header-footer --print-to-pdf="%WORK%\%NAME%" "file:///%CD:\=/%/cv.html?lang=%1"
if not exist "%WORK%\%NAME%" (
  echo Khong tao duoc %NAME%
  set FAILED=1
  exit /b
)
move /y "%WORK%\%NAME%" "assets\cv\%NAME%" >nul
if errorlevel 1 (
  echo Khong ghi duoc %NAME%. Hay dong file PDF dang mo roi chay lai.
  set FAILED=1
)
exit /b
