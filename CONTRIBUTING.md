# Contributing

Bug reports, ideas and pull requests are welcome.

## Bugs and ideas

Open an [issue](https://github.com/isaaholic/ioon-rn/issues). For a bug, add:

- a small piece of code that shows it
- what happened, and what you expected
- the versions of the package, React Native and Expo
- the platform: iOS, Android or web, and the keyboard app on Android

For a new prop or a change in behavior, please open an issue before you write
the code.

## Working on the code

The package is in [`dynamicInput`](./dynamicInput). Use Node 22.13 or newer in 22.x,
or 24.3 or newer in 24.x.

```bash
git clone https://github.com/isaaholic/ioon-rn.git
cd ioon-rn/dynamicInput
npm install
```

| Command | |
| --- | --- |
| `npm test` | Runs the tests |
| `npm run typecheck` | Checks the types |
| `npm run build` | Builds the package into `lib` |

The example app uses the code in `src`, so an edit shows up at once:

```bash
cd example
npm install
npm start
```

## Pull requests

- Keep each pull request to one change.
- Add a test when you fix a bug or add a feature.
- Make sure `npm test` and `npm run typecheck` pass.
- Update [the readme](./dynamicInput/readme.md) when a prop changes.
- Leave the version number as it is. It changes with each release.

Your contribution is published under the [MIT license](./dynamicInput/LICENSE).

Everyone who takes part follows the [Code of Conduct](./CODE_OF_CONDUCT.md).
