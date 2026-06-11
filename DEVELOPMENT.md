# Development

Open this folder as its own VS Code workspace when developing or packaging the extension.

Useful commands:

- `pnpm run compile`
- `pnpm run lint`
- `pnpm run package`
- `F5` from this project folder to launch an extension development host

## Packaging

This project can be packaged locally without publishing to the marketplace.

Build a VSIX from this folder:

```bash
pnpm install
pnpm run package
```

That creates a `.vsix` file in this folder, for example `forwarded-url-resolver-0.0.1.vsix`.

## Install Without Marketplace

You can install the generated VSIX directly in VS Code.

From the command palette:

- run `Extensions: Install from VSIX...`
- select the generated `.vsix`

From the command line:

```bash
code --install-extension forwarded-url-resolver-0.0.1.vsix
```

If you are in a Remote SSH or Dev Container window, install the VSIX from that remote VS Code window so the extension is installed on the remote side.

## Update Guidelines

When you change the extension and want to reinstall it:

1. Update the `version` field in `package.json`.
2. Run `pnpm run compile` and `pnpm run lint`.
3. Run `pnpm run package`.
4. Reinstall the new `.vsix`.

If you need to reinstall the same version during development, use:

```bash
code --install-extension forwarded-url-resolver-0.0.1.vsix --force
```
