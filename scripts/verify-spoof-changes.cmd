@echo off
rem Double-click to build the backend and run the checks.
rem Everything is also saved to logs\verify-latest.log, so Claude can read the result: just tell it "done".
setlocal
cd /d "%~dp0.."
if not exist logs mkdir logs
echo Running the checks: backend build, tests, ffmpeg, frontend tests.
echo This takes a few minutes. The backend can stay running.
echo Everything is saved to logs\verify-latest.log
echo.
powershell -NoProfile -File "%~dp0verify-spoof-changes.ps1" %* > "logs\verify-latest.log" 2>&1
set "RESULT=%ERRORLEVEL%"
type "logs\verify-latest.log"
echo.
if "%RESULT%"=="0" (
  echo ALL CHECKS PASSED.
) else (
  echo SOME CHECKS FAILED. Tell Claude "done" and it will read logs\verify-latest.log.
)
echo.
pause
endlocal
