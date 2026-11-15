@echo off
title CryptoPulse Full-Stack Startup
echo ==========================================
echo  CryptoPulse - Angular + Spring Boot
echo ==========================================

if "%DB_PASSWORD%"=="" (
  echo Set DB_PASSWORD before starting CryptoPulse.
  echo The same value is used by PostgreSQL and Spring Boot.
  pause
  exit /b 1
)

echo.
echo [1/3] Starting Docker containers (PostgreSQL, Redis)...
cd /d "%~dp0backend"
docker compose up -d
if errorlevel 1 exit /b 1
echo Waiting for databases to start...
timeout /t 10 /nobreak > nul

echo.
echo [2/3] Starting Spring Boot API Server...
start "CryptoPulse API" cmd /k "cd /d ""%~dp0backend"" && call mvnw.cmd spring-boot:run -DskipTests"
echo Spring Boot API starting on http://localhost:8081

echo.
echo [3/3] Starting Angular Frontend...
cd /d "%~dp0"
start "CryptoPulse Frontend" cmd /k "npm start"
echo Angular dev server on http://localhost:4200

echo.
echo ==========================================
echo Startup commands launched.
echo 1. Backend API: http://localhost:8081
echo 2. Frontend:    http://localhost:4200
echo ==========================================
pause