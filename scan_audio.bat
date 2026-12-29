@echo off
cd /d "%~dp0"
python scan_audio.py --download %*
pause
