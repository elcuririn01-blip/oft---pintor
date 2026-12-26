@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
 echo Instale o Node.js para abrir a previa local.
 pause
 exit /b 1
)
echo Quiz: http://127.0.0.1:4186/
echo Oferta: http://127.0.0.1:4186/?previa=oferta
echo Instalar: http://127.0.0.1:4186/app/
echo Mantenha esta janela aberta durante a previa. Para parar, pressione Ctrl+C.
start "" "http://127.0.0.1:4186/"
node previa.cjs