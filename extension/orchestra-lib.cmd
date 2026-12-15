@echo off
setlocal
set "ORCHESTRA_LIB_STARTER=%~dp0lib\full-team.v2.json"
node "%~dp0bin\orchestra-lib.cjs" %*
