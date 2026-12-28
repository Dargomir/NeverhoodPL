@echo off
cd /d "%~dp0"
where py.exe >nul 2>nul
if %errorlevel%==0 (
  py -3 "%~dp0update_neverhood.py"
  if errorlevel 1 python "%~dp0update_neverhood.py"
) else (
  python "%~dp0update_neverhood.py"
)
if /I not "%~1"=="/nopause" pause
