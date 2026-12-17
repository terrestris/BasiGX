# BasiGX

[![Build Status](https://github.com/terrestris/BasiGX/actions/workflows/on-push-master.yml/badge.svg)](https://github.com/terrestris/BasiGX/actions/workflows/on-push-master.yml) [![Coverage Status](https://coveralls.io/repos/terrestris/BasiGX/badge.svg?branch=master&service=github)](https://coveralls.io/github/terrestris/BasiGX?branch=master) [![Known Vulnerabilities](https://snyk.io/test/github/terrestris/BasiGX/badge.svg?targetFile=package.json)](https://snyk.io/test/github/terrestris/BasiGX?targetFile=package.json)

…pronounced `ˈbeɪsɪks/`, like the english word `basics`.

BasiGX is an ExtJS package used to create modern GIS-Applications based on ExtJS 6, GeoExt 6 (or later) and OpenLayers 8 (or later).
It consists of multiple components that helps the developer to put together a customized app quickly.

## Development requirements

* Node.js 24 or later (see `.nvmrc`, e.g. `nvm use`)
* npm 11 or later

These requirements only apply to developing BasiGX (linting, tests, releases),
not to applications that use it.

## Documentation

* http://terrestris.github.io/BasiGX/master/docs/
* http://terrestris.github.io/BasiGX/master/docs-w-ext/

## Installation

Assuming you already have setup or freshly created an ExtJS 6 application, you just need to

* Add GeoExt by installing it via npm:
```bash
npm i @geoext/geoext
```

* Add BasiGX by installing it via npm:
```bash
npm i @terrestris/basigx
```

* Add `GeoExt` & `BasiGX` to the classpath in `app.json`.
```json
    "classpath": [
        "app",
        "${toolkit.name}/src",
        "node_modules/@terrestris/basigx/src",
        ...
```

* Add the sass directory of `BasiGX` to the sass -> src configuration in `app.json`.
```json
    "sass": [
        ...
        "src": [
            "sass/src",
            "${toolkit.name}/sass/src",
            "node_modules/@terrestris/basigx/sass/src"
            ...
        ]
        ...
```

## IE

BasiGX does not officially support Internet Explorer. If BasiGX is used in an environment where supporting IE is required,
please make sure to add required polyfills to your project.

Example:

Download a polyfill for `Url()` (e.g. https://www.npmjs.com/package/url-polyfill) and reference it in your `app.json`:

```json
 "js": [
    {
      "path": "./<path>/<to>/<your>/polyfill.min.js"
    },
 ]
```

## Feedback

Feedback is more than welcome. Please open an issue or contact us directly via `info@terrestris.de`

## License

GPL v3
