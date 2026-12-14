@echo off
setlocal EnableExtensions EnableDelayedExpansion
set "ticket=%~1"
if not defined ticket goto usage
echo(!ticket!| findstr /R /X "[A-Za-z0-9][A-Za-z0-9-]*" >nul || goto usage
set "t3=%T3CODE_CLI_PATH%"
if not defined t3 set "t3=%USERPROFILE%\.t3\bin\t3.cmd"
if not exist "!t3!" (
  echo T3 Code's command line was not found. Open T3 Code once, then try again. 1>&2
  exit /b 127
)
call "!t3!" workflow start orchestra-full-team --key "!ticket!" --input "{\"ticket\":\"!ticket!\"}"
exit /b %ERRORLEVEL%
:usage
echo Usage: start.cmd TICKET 1>&2
echo TICKET uses letters, digits and hyphens. The request file is data\requests\TICKET.json under the Orchestra folder. 1>&2
exit /b 64
