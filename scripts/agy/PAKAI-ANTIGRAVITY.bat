@echo off
rem CS web memakai Antigravity (agy) sebagai AI utama; cadangan otomatis ke 9router.
if not exist "%USERPROFILE%\.kss-web-agy" mkdir "%USERPROFILE%\.kss-web-agy"
> "%USERPROFILE%\.kss-web-agy\mode.txt" echo agy
echo [OK] CS web memakai Antigravity (cadangan: 9router).
