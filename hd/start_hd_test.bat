@echo off
cd /d "%~dp0"
where py.exe >nul 2>nul
if %errorlevel%==0 (
  py -3 "%~dp0launch_hd.py" %*
) else (
  python "%~dp0launch_hd.py" %*
)
if errorlevel 1 pause
