@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo  BUSCADOR DE CLIENTES - negocios de PR sin pagina web
echo  ----------------------------------------------------
echo  Rubros: barberia, belleza, comida, taller, dentista
echo.
set /p PUEBLO=Pueblo (Enter = toda la isla):
set /p RUBRO=Rubros separados por coma (Enter = todos):
set ARGS=--max 30 --fotos --abrir
if not "%PUEBLO%"=="" set ARGS=%ARGS% --pueblo "%PUEBLO%"
if not "%RUBRO%"=="" set ARGS=%ARGS% --rubro %RUBRO%
node buscar.mjs %ARGS%
echo.
pause
