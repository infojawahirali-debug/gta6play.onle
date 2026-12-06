# GTA6Play — Browser Experience

An independent browser-based presentation inspired by Grand Theft Auto VI. The current published website includes a cinematic loading scene, a setup-style interface, artwork and pre-produced intro/opening video sequences.

## Current technical scope

The browser loads the site's own image, font and video assets. The current repository does **not** contain a GTA VI WebAssembly game-engine module or game-data package, so this release should not be described as a playable GTA VI WASM port or a cloud-gaming service. WebAssembly and cloud gaming are different technologies: WebAssembly runs compiled code in the visitor's browser, while cloud gaming streams a remote session.

## Website

- Pages project: https://gta6play-onl.pages.dev/
- Repository: https://github.com/developwithAhsan/gta6play.onl
- Production branch: `main`
- Language versions: English, Urdu, Arabic, Russian, Japanese, Korean, French, German, Italian, Turkish, Indonesian, Bengali, Hindi, Simplified Chinese, Spanish and Brazilian Portuguese.

## Credits and trademarks

Maintained by Muhammad Ahsan. Grand Theft Auto, GTA, related names, logos, characters and other game materials are the property of their respective owners. This independent fan project is not affiliated with, sponsored by or endorsed by Rockstar Games or Take-Two Interactive.

## Note for future WASM integration

Only update the site's gameplay claims after the actual WebAssembly runtime, required game data, browser controls and end-to-end gameplay flow have been connected and tested in this repository.

## License

No open-source license is granted unless a separate `LICENSE` file states otherwise. Third-party assets remain subject to their owners' rights and applicable permissions.
