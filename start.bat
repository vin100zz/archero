@echo off
rem Lance Meche en local : installe les dependances au premier lancement,
rem demarre le serveur de dev et ouvre le jeu dans le navigateur.
rem Fermer cette fenetre (ou Ctrl+C) arrete le serveur.
setlocal
cd /d "%~dp0"
title Meche

set PORT=5180
set URL=http://localhost:%PORT%

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js est introuvable. Installe-le depuis https://nodejs.org puis relance start.bat.
  pause
  exit /b 1
)

rem Serveur deja lance : on ouvre simplement le jeu.
netstat -ano | findstr /r /c:":%PORT% .*LISTENING" >nul
if not errorlevel 1 (
  echo Le jeu tourne deja sur %URL%
  start "" %URL%
  exit /b 0
)

if not exist node_modules (
  echo Installation des dependances, une seule fois...
  call npm install
  if errorlevel 1 (
    echo L'installation a echoue.
    pause
    exit /b 1
  )
)

echo Lancement de Meche sur %URL%
echo Depuis un telephone sur le meme Wi-Fi : utilise l'adresse "Network" ci-dessous.
call npm run dev -- --open
pause
