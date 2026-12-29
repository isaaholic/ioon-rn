# React Native Tag Input

[`ioon-rn-dynamicinput`](https://www.npmjs.com/package/ioon-rn-dynamicinput) is
a tag input (chip input) component for React Native and Expo. Type to add tags
and tap ✕ to remove them, like the tags field in YouTube Studio.

![Adding and removing tags in React Native](https://raw.githubusercontent.com/isaaholic/ioon-rn/main/dynamicInput/docs/demo.gif)

[Try it in your browser with Expo Snack](https://snack.expo.dev/?name=React%20Native%20Tag%20Input&dependencies=ioon-rn-dynamicinput&platform=web&supportedPlatforms=ios,android,web&files=%7B%22App.tsx%22%3A%7B%22type%22%3A%22CODE%22%2C%22url%22%3A%22https%3A%2F%2Fraw.githubusercontent.com%2Fisaaholic%2Fioon-rn%2Fmain%2FdynamicInput%2Fexample%2FApp.tsx%22%7D%7D)

```bash
npm i ioon-rn-dynamicinput
```

```tsx
import { useState } from 'react';
import DynamicInput from 'ioon-rn-dynamicinput';

export default function App() {
  const [tags, setTags] = useState<string[]>([]);

  return (
    <DynamicInput value={tags} onChange={setTags} placeholder="Add a tag" />
  );
}
```

## Features

- Add tags with Enter or a comma, or paste a whole list
- Remove tags with the ✕ button or with Backspace
- Suggestions (autocomplete) while the user types
- One scrolling line of tags, or wrapping lines
- Limits, validation (for example an email input) and your own chip component
- Fade and slide animation
- Light and dark theme
- iOS, Android and web
- Expo Go and the New Architecture
- TypeScript, no dependencies, no native code

[Read the full documentation](./dynamicInput#readme) for all props, more examples
and the example app.

## Coming from another tag input?

The best-known tag inputs for React Native have not had a release in years:
`react-native-tag-input` since 2018, `react-native-tags-input` since 2020 and
`react-native-tags` since 2021. This one is maintained and works with React
Native 0.73 and newer.

## About ioon

ioon is a UI kit for React Native. The tag input is part of it.

Bug reports and pull requests are welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

[MIT](./LICENSE)
