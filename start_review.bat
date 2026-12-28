@echo off
cd /d "%~dp0"
call "%~dp0update_neverhood.bat" /nopause
py -3 -c "import sys" >nul 2>nul
if errorlevel 1 goto python_fallback
py -3 "%~dp0review_server.py"
goto done
:python_fallback
python "%~dp0review_server.py"
:done
if errorlevel 1 pause
