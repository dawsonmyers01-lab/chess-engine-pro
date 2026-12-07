# Chess Engine Pro

A manually controlled chess engine interface for analysis and engine-permitted play. Stockfish 19.0.1 (NNUE, WebAssembly) evaluates positions; chess.js 1.4.0 validates the board. No custom search engine and no automatic piece placement.

## Upload to GitHub and run in a browser

1. Unzip this archive. Create a new GitHub repository with default branch `main`.
2. Upload the CONTENTS of `Chess-Engine-Pro/`, not the ZIP and not the enclosing folder. Include the hidden `.github/workflows/pages.yml` and `.gitignore` files. GitHub Desktop is the easiest way to upload the complete folder without losing hidden files: add the extracted folder as a local repository, commit all files, then publish. Alternatively upload the files and folders in GitHub's web uploader, including the workflow, and commit.
3. In repository Settings > Pages, under Build and deployment, choose **GitHub Actions**. Depending on your repository plan and organization policy, Pages may require a public repository.
4. Open Actions > Build, test and deploy chess engine and click Run workflow if the push did not trigger it. The workflow installs the pinned chess.js dependency, downloads verified-size upstream engine assets, runs the tests, and deploys the `dist` directory. The Pages deployment URL is shown in the deployment job and in Settings > Pages.
5. Visit that URL. Do not open `src/index.html` directly; browsers need a web server and the generated vendor assets.

No GitHub account access, API token, or chess platform credentials are used. GitHub Actions needs network access to npm and GitHub releases. The engine binaries are deliberately not stored in the source repository (the full WASM asset is approximately 99 MB). They are included in the published Pages artifact.

## Local use on Windows

Install Node.js 22 or newer from https://nodejs.org/ and double-click `START-WINDOWS.cmd`. The first build needs internet access. The script starts a local server at http://127.0.0.1:8080. For macOS/Linux or terminal use:

```sh
npm install --ignore-scripts
npm run build
npm start
```

Open http://127.0.0.1:8080. Subsequent builds reuse the downloaded assets in `.engine-cache/`. Once built, the app can be served locally without an internet connection. The server binds only to your own computer.

## Controls

- **I play White:** starts at White's first turn. **I play Black:** starts at White's first turn too, and waits for White's move. Select any piece belonging to the side to move, then its destination, or drag it. Black's recommended response appears after analysis.
- The board never makes a move on its own. The recommendation and arrow are locked after Stockfish returns its final `bestmove`, and cleared only after a position change or explicit new analysis. During calculation, only progress metrics are shown.
- Fast startup: Lite NNUE single-threaded (about 1.9 MB). Full NNUE single-threaded (about 99 MB) is the stronger network but takes longer to load, especially the first time. Both work on ordinary static hosts without special cross-origin headers.
- 0.35, 1, 3, 8 and 25-second search presets. These are engine search budgets, excluding initial WASM download/initialization. Choose 1 second for responsiveness, 3–8 seconds and Full for stronger analysis. The engine keeps a worker and transposition table across sequential searches rather than re-downloading each move.
- Default MultiPV=1 gives the engine maximum search focus. Optional three-line mode evaluates alternatives but can reduce depth at equal time.
- Negative evaluation, even an engine forecast of forced mate, does not declare a game lost. The rules library determines actual checkmate, stalemate, insufficient material and draw thresholds. Undo and redo, promotion choices, FEN/PGN imports and PGN export are included.
- No fake fallback moves: if the selected engine cannot start or produces an illegal result, the UI displays an error and the board stays usable. Choose Lite or retry.

## Quality checks

```sh
npm run test:core          # no dependencies or downloads: UCI protocol and lifecycle tests
npm install --ignore-scripts
npm run build
npm test                  # includes chess rules integration and 8,902-node perft
npm run test:stockfish     # runs actual shipped Lite Stockfish through Node
npx playwright install chromium
npm run test:browser       # verifies real browser, worker and manual move flow
```

The CI workflow runs all of these before deployment. The source package was built in an environment without outbound DNS; the no-dependency tests and syntax checks can be performed there, but the network-dependent engine/rules/browser deployment must be verified by the build workflow. A successful deployment means the build and automated engine smoke tests passed, not that the app is guaranteed bug-free or will win every game.

## Source layout

- `src/index.html`, `src/style.css`: responsive interface.
- `src/js/app.js`: manual board, history, settings, score and move display.
- `src/js/engine.js`: persistent UCI worker with startup handshake, timeouts, cancellation and strict final-result gating.
- `src/js/game.js`: rules adapter, position history, SAN variation and game-ending logic.
- `src/js/uci.js`: UCI parser and score conversion.
- `scripts/build.mjs`, `scripts/serve.mjs`: reproducible deployment and local server.
- `tests/`: deterministic unit tests, rules integration and actual engine checks.
- `.github/workflows/pages.yml`: build, test and publish workflow.

Stockfish cannot solve every chess position or guarantee victory. It calculates a finite search using a neural evaluation. Use only where engine assistance is permitted. Stockfish and chess.js license/source details appear in `THIRD_PARTY_NOTICES.txt`.
