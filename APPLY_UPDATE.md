# Apply CHAAL update to the existing repository

This archive is an **overlay** for https://github.com/rayvishal024/chaal. It contains new/replacement application files, not the original Vite scaffolding and game engine that are already in the repo.

From the existing CHAAL checkout, on branch `main`:

```sh
# Check your branch and uncommitted changes first
 git status --short
 git branch --show-current

# Extract the update over the repository root.
# Replace ~/Downloads with the actual location of this ZIP.
 unzip -o ~/Downloads/CHAAL-app-update.zip -d .

# Check the app locally with Node 24, then commit and push.
 nvm use
 pnpm install --frozen-lockfile
 pnpm lint
 pnpm build
 git add .
 git commit -m "feat: build offline Call Break scorekeeper and APK workflow"
 git push origin main
```

If you have uncommitted local changes, commit or stash them before extracting the archive so your work is not accidentally overwritten.

After the push, open [GitHub Actions](https://github.com/rayvishal024/chaal/actions) and download the Android debug APK from the successful **Build CHAAL Android APK** run's artifacts.

Note: This is a test/debug APK intended for direct installation, not a signed production release for Google Play.
