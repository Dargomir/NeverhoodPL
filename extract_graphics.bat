@echo off
cd /d "%~dp0"
set /p IMAGE=Podaj pelna sciezke do pliku Neverhood.nrg: 
python extract_graphics.py "%IMAGE%" extracted
python rebuild_review_data.py
pause

