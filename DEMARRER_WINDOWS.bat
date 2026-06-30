@echo off
setlocal
cd /d "%~dp0"

echo.
echo ==========================================
echo  Ruben's SARL - Demarrage du projet
echo ==========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js n'est pas installe.
  echo Installe Node.js 22 ou plus, puis relance ce fichier.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo npm n'est pas disponible.
  echo Reinstalle Node.js, puis relance ce fichier.
  pause
  exit /b 1
)

if not exist ".env" (
  if exist ".env.example" (
    copy ".env.example" ".env" >nul
    echo Fichier .env cree depuis .env.example.
  )
)

echo Verification des dependances...
call npm.cmd install
if errorlevel 1 (
  echo Installation impossible.
  pause
  exit /b 1
)

if exist "node_modules\.vite" (
  rmdir /s /q "node_modules\.vite"
)

echo.
echo Demarrage sur http://127.0.0.1:8080
echo Compte admin initial : admin@rubens.com / Admin@12345
echo.
call npm.cmd run dev
echo.
echo Le serveur s'est arrete.
pause
