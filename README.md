# Domorallax

Uncomplicated parallax with Domodule. See [example](example/index.html) for more information.

## Development

Use Node.js 24 and npm. Run `npm ci`, then `npx playwright install --only-shell chromium`
(add `--with-deps` on Linux if browser libraries are missing).

- `npm start` builds and serves the example at `/example/`.
- `npm run dev` watches the source and rebuilds the standalone script.
- `npm run lint` checks the source, tests and configuration.
- `npm test` builds and runs the Chromium tests.

## Browser usage

`npm run build` produces `dist/domorallax.js` for classic script tags.
It discovers elements marked with `data-module="Domorallax"` automatically.
Call `window.Domorallax()` after adding more elements. Each wrapper needs a
child element for the moving layer.

With a browser bundler, use `import discover from 'domorallax'` and call
`discover()` after adding elements. The module entry uses the application's
installed Domodule and Domassist packages. Both entry points require a DOM.
