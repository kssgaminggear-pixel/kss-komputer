@echo off
rem Saklar satu langkah: CS web memakai 9router saja (agy tidak dipakai). Berlaku pada pesan berikutnya, tanpa restart.
if not exist "%USERPROFILE%\.kss-web-agy" mkdir "%USERPROFILE%\.kss-web-agy"
> "%USERPROFILE%\.kss-web-agy\mode.txt" echo 9router
echo [OK] CS web sekarang memakai 9router saja. Kembali: PAKAI-ANTIGRAVITY.bat
