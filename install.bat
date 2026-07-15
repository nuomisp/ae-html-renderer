@echo off
title LiveCraft HTML Renderer Installer
echo ==============================================
echo   LiveCraft HTML-to-Video AE Extension Installer
echo ==============================================
echo.

:: 1. Enable CEP Debug Mode (Merge Registry)
echo [1/3] Enabling Adobe CEP Debug Mode...
regedit.exe /s "%~dp0enable_cep_debug.reg"
if %errorlevel% neq 0 (
    echo [WARNING] Failed to automatically merge registry. Please double-click 'enable_cep_debug.reg' manually.
) else (
    echo [SUCCESS] CEP Debug Mode enabled!
)
echo.

:: 2. Create Adobe CEP extensions folder if it doesn't exist
echo [2/3] Preparing Adobe extensions directory...
set "EXTENSION_DIR=%APPDATA%\Adobe\CEP\extensions\ae_html_renderer"
if not exist "%APPDATA%\Adobe\CEP\extensions" (
    mkdir "%APPDATA%\Adobe\CEP\extensions"
)
if exist "%EXTENSION_DIR%" (
    echo [INFO] Removing previous installation...
    rmdir /s /q "%EXTENSION_DIR%"
)
mkdir "%EXTENSION_DIR%"
echo.

:: 3. Copy files to Adobe extensions folder
echo [3/3] Copying files to: %EXTENSION_DIR%
xcopy "%~dp0*" "%EXTENSION_DIR%\" /s /e /y
if %errorlevel% neq 0 (
    echo [ERROR] Copying failed! Please close After Effects and run this installer again.
) else (
    echo [SUCCESS] Files copied successfully!
)
echo.

echo ==============================================
echo   INSTALLATION COMPLETED!
echo   Please restart After Effects and open via:
echo   Window (窗口) -^> Extensions (扩展) -^> LiveCraft HTML Renderer
echo ==============================================
pause
