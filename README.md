# AI Code Tutor

A free, cross-platform desktop app that helps you understand and improve code. It explains issues in plain language and can suggest a corrected version. AI runs locally through [Ollama](https://ollama.com); no API key or subscription is required.

## What it does

1. Paste code into the editor or load an example.
2. Select a section or analyze the full editor.
3. Choose an installed Ollama model and ask for an explanation.
4. Review the issues, lesson and proposed correction.
5. Apply or copy the suggested code, then optionally save the session.

AI-generated fixes should always be reviewed and tested before use.

## Requirements

- Windows, macOS or Linux
- Node.js 18 or newer (for running from source)
- [Ollama](https://ollama.com) installed and running
- An Ollama model, for example `llama3.2`

Install the model once:

```bash
ollama pull llama3.2
```

If Ollama is not already running, start it with:

```bash
ollama serve
```

## Run from source

```bash
git clone https://github.com/lydar11/ai-code-tutor.git
cd ai-code-tutor
npm install
npm start
```

## Run tests

```bash
npm test
```

The test suite uses Node's built-in test runner and does not require a third-party test framework.

## Build installers

Run the relevant build on the operating system you are targeting:

```bash
npm run build:win
npm run build:mac
npm run build:linux
```

Build output is written to `dist/`. macOS packaging should be performed on macOS; Windows packaging should be validated on Windows (or a properly configured Windows build host). Cross-platform packaging and code signing have not yet been verified in CI.

## Models

The model selector lists models installed in Ollama. To add one, use `ollama pull MODEL_NAME`, then refresh the model status in the app.

## Privacy

Code is sent to the Ollama service listening on `127.0.0.1:11434` on the same computer. The application does not require an OpenAI API key. Saved sessions are stored in the user's Documents folder under `AI Code Tutor/Saved Chats`.

## Project layout

```text
src/
  bootstrap.js   Security and reliability overrides for IPC handlers
  main.js        Original Electron application process
  preload.js     Restricted renderer IPC bridge
  index.html     Main application UI
  setup.html     First-run setup UI
  safe-paths.js  Saved-chat path and external-URL validation
assets/          Application icons
test/            Node built-in tests
```

## Development status

AI Code Tutor is an independent Lemon Studios project under active development. The repository's current test coverage is small; packaged installers and the full Ollama workflow still need end-to-end testing on Windows, macOS and Linux.
