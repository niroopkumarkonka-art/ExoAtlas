@echo off
start "ExoAtlas Backend" cmd /k "%~dp0start_backend.bat"
start "ExoAtlas Frontend" cmd /k "%~dp0start_frontend.bat"
echo Open http://localhost:5173 in your browser.
