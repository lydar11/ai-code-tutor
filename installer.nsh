# Custom NSIS installer script
# This runs during installation to set up Ollama automatically

!macro customInstall
  # Check if Ollama is already installed
  nsExec::ExecToStack 'where ollama'
  Pop $0
  
  ${If} $0 != 0
    # Ollama not found - download and install it
    DetailPrint "Downloading Ollama..."
    NSISdl::download "https://ollama.com/download/OllamaSetup.exe" "$TEMP\OllamaSetup.exe"
    Pop $0
    ${If} $0 == "success"
      DetailPrint "Installing Ollama..."
      ExecWait '"$TEMP\OllamaSetup.exe" /S' $0
      DetailPrint "Ollama installed!"
    ${Else}
      MessageBox MB_OK "Could not download Ollama automatically. Please install it from ollama.com after setup."
    ${EndIf}
  ${Else}
    DetailPrint "Ollama already installed - skipping"
  ${EndIf}
!macroend

!macro customUnInstall
!macroend
