@echo off
setlocal EnableExtensions EnableDelayedExpansion
set "attempt=%~1"
set "proposal=%~2"
if not defined attempt goto usage
if not defined proposal goto usage
echo(!attempt!| findstr /R /X "[0-9a-f-]*" >nul || goto usage
echo(!proposal!| findstr /R /X "[0-9a-f]*" >nul || goto usage
set "t3=%T3CODE_CLI_PATH%"
if not defined t3 set "t3=%USERPROFILE%\.t3\bin\t3.cmd"
if not exist "!t3!" (
  echo T3 Code's command line was not found. Open T3 Code once, then try again. 1>&2
  exit /b 127
)
call "!t3!" workflow start orchestra-save --key "save-!attempt!" --input "{\"attempt\":\"!attempt!\",\"proposal\":\"!proposal!\"}"
exit /b %ERRORLEVEL%
:usage
echo Usage: start-save.cmd ATTEMPT PROPOSAL 1>&2
exit /b 64
