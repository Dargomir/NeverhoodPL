@echo off
cd /d "%~dp0"
call "%~dp0update_neverhood.bat" /nopause
where py.exe >nul 2>nul
if %errorlevel%==0 (
  py -3 "%~dp0review_server.py"
  if errorlevel 1 python "%~dp0review_server.py"
) else (
  python "%~dp0review_server.py"
)
if errorlevel 1 pause
