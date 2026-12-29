Unicode true
RequestExecutionLevel user
Name "Revroom"
OutFile "../outputs/Revroom-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\Revroom"
SetCompressor /SOLID lzma
!include "MUI2.nsh"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Revroom"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TEXT "Revroom runs offline in its own Microsoft Edge window. Setup installs it for your Windows account and creates shortcuts on the desktop and Start menu."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_FUNCTION LaunchRevroom
!define MUI_FINISHPAGE_RUN_TEXT "Open Revroom"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Section
  StrCpy $0 "$PROGRAMFILES32\Microsoft\Edge\Application\msedge.exe"
  IfFileExists "$0" found
  StrCpy $0 "$PROGRAMFILES64\Microsoft\Edge\Application\msedge.exe"
  IfFileExists "$0" found
  StrCpy $0 "$LOCALAPPDATA\Microsoft\Edge\Application\msedge.exe"
  IfFileExists "$0" found
  MessageBox MB_ICONSTOP "Install Microsoft Edge first, then run Revroom Setup again." /SD IDOK
  Abort
found:
  ; Convert spaces, Unicode and reserved characters using the Windows URL API.
  System::Call 'shlwapi::UrlCreateFromPathW(w "$INSTDIR\Revroom.html", w .r1, *i ${NSIS_MAX_STRLEN}, i 0) i.r3'
  StrCmp $3 0 +2
    Abort "Could not convert the installation path to a file URL."
  ClearErrors
  SetOutPath "$INSTDIR"
  File "../outputs/Revroom.html"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  StrCpy $2 '--app="$1"'
  CreateShortcut "$SMPROGRAMS\Revroom.lnk" "$0" '$2'
  IfErrors 0 +2
    Abort "Could not install Revroom or create its Start menu shortcut."
  CreateShortcut "$DESKTOP\Revroom.lnk" "$0" '$2'
  WriteRegStr HKCU "${KEY}" "DisplayName" "Revroom"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  Delete "$SMPROGRAMS\Revroom.lnk"
  Delete "$DESKTOP\Revroom.lnk"
  Delete "$INSTDIR\Revroom.html"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${KEY}"
SectionEnd

Function LaunchRevroom
  ExecShell "open" "$SMPROGRAMS\Revroom.lnk"
FunctionEnd
