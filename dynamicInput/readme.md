# React Native Tag Input

`ioon-rn-dynamicinput` is a tag input (chip input) component for React Native
and Expo. Type to add tags and tap ✕ to remove them, like the tags field in
YouTube Studio.

![Adding and removing tags in React Native](https://raw.githubusercontent.com/isaaholic/ioon-rn/main/dynamicInput/docs/demo.gif)

[Try it in your browser with Expo Snack](https://snack.expo.dev/?name=React%20Native%20Tag%20Input&dependencies=ioon-rn-dynamicinput&platform=web&supportedPlatforms=ios,android,web&files=%7B%22App.tsx%22%3A%7B%22type%22%3A%22CODE%22%2C%22url%22%3A%22https%3A%2F%2Fraw.githubusercontent.com%2Fisaaholic%2Fioon-rn%2Fmain%2FdynamicInput%2Fexample%2FApp.tsx%22%7D%7D)

- **Add tags** with Enter or a comma. Pasting `a, b, c` adds three.
- **Remove tags** with the ✕ button, or with Backspace in the empty input.
- **Suggestions** (autocomplete) while the user types.
- One scrolling line of tags, or wrapping lines.
- Your own colors, or your own chip component.
- Tags fade in and out, and the others slide into place.
- Follows the light or dark theme of the system.
- No dependencies and no native code. Works in Expo Go and with the New
  Architecture, and on the web with `react-native-web`.
- Written in TypeScript.

## Installation

```bash
npm i ioon-rn-dynamicinput
```

Needs React 18 and React Native 0.73 or newer.

## Usage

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

### Only accept some tags, such as emails

A refused tag stays in the input, so the user can correct it.

```tsx
<DynamicInput
  value={emails}
  onChange={setEmails}
  maxItems={5}
  validate={(tag) => /^\S+@\S+\.\S+$/.test(tag)}
  keyboardType="email-address"
  autoCapitalize="none"
/>
```

### Your own chip

```tsx
<DynamicInput
  value={tags}
  onChange={setTags}
  renderItem={({ tag, remove }) => (
    <Pressable onPress={remove}>
      <Text>{tag}</Text>
    </Pressable>
  )}
/>
```

### Suggestions (autocomplete)

![Chip input with suggestions in React Native](https://raw.githubusercontent.com/isaaholic/ioon-rn/main/dynamicInput/docs/suggestions.gif)

```tsx
<DynamicInput
  value={tags}
  onChange={setTags}
  suggestions={['expo', 'ios', 'android', 'react native']}
/>
```

While the user types, the suggestions that contain the text show in a row below
the input, ten at most. A tap adds one. Capital letters and accents do not
matter: `sao` finds `São Paulo`. Enter still adds the text as it was typed.

The row comes right after the input in the same parent, so put the input in a
`View` if that parent is a row.

In a `ScrollView`, set `keyboardShouldPersistTaps="handled"`. Otherwise the first
tap on a suggestion only closes the keyboard.

To search on a server, load the list in `onChangeText`:

```tsx
<DynamicInput
  value={tags}
  onChange={setTags}
  onChangeText={(text) => searchTags(text).then(setFound)}
  suggestions={found}
/>
```

Only results that contain the typed text are shown.

### Say why a tag was refused

![Messages for a duplicate tag and for too many tags in React Native](https://raw.githubusercontent.com/isaaholic/ioon-rn/main/dynamicInput/docs/on-reject.gif)

```tsx
<DynamicInput
  value={tags}
  onChange={(next) => {
    setTags(next);
    setMessage('');
  }}
  maxItems={3}
  onReject={(tag, reason) => {
    if (reason === 'full') setMessage('You can add 3 tags');
    if (reason === 'duplicate') setMessage(`${tag} is already there`);
  }}
/>
```

`reason` is `'duplicate'`, `'full'` (there are `maxItems` tags) or `'invalid'`
(`validate` returned `false`).

## Props

`value` and `onChange` are required.

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `value` | `string[]` | | The tags |
| `onChange` | `(tags: string[]) => void` | | Called with the complete new list |
| `layout` | `'scroll' \| 'wrap'` | `'scroll'` | One scrolling line, or wrapping lines |
| `separators` | `string[]` | `[',']` | Text that ends a tag. Pass `[]` to allow commas in tags |
| `allowDuplicates` | `boolean` | `false` | |
| `maxItems` | `number` | | The most tags the user can add |
| `validate` | `(tag, tags) => boolean` | | Return `false` to refuse a tag |
| `onReject` | `(tag, reason) => void` | | Called for each tag that is not added |
| `suggestions` | `string[]` | | Tags to offer while the user types |
| `animated` | `boolean` | `true` | See [Animation](#animation) |
| `renderItem` | `({ tag, index, remove }) => ReactElement` | | Draws a tag in place of the default chip |
| `style` | `StyleProp<ViewStyle>` | | Container |
| `chipStyle` | `StyleProp<ViewStyle>` | | Chip |
| `chipTextStyle` | `StyleProp<TextStyle>` | | Text of a chip |
| `suggestionStyle` | `StyleProp<ViewStyle>` | | Suggestion |
| `suggestionTextStyle` | `StyleProp<TextStyle>` | | Text of a suggestion |
| `inputStyle` | `StyleProp<TextStyle>` | | Text input |
| `closeIconColor` | `ColorValue` | theme | |
| `closeIconSize` | `number` | `12` | |
| `removeLabel` | `(tag) => string` | `Remove <tag>` | What a screen reader says for the remove button |

Other [`TextInput` props](https://reactnative.dev/docs/textinput#props), such as
`placeholder`, `placeholderTextColor`, `keyboardType`, `onChangeText` and
`onBlur`, go to the text input. `editable={false}` also hides the remove buttons.

The keyboard stays open after a tag is added. Enter in the empty input closes it.

### Animation

`onChange` is called at once. Only the picture of a removed tag stays for
another 150 ms.

There is no animation with `animated={false}`, with "Reduce Motion" turned on in
the system, or for chips drawn by `renderItem`.

In Jest, use `jest.useFakeTimers()`. Otherwise React warns about updates outside
`act`.

### Ref

```tsx
const ref = useRef<DynamicInputRef>(null);
```

`focus()`, `blur()`, `isFocused()`, and `clear()`, which clears the text being
typed and keeps the tags.

### Dark theme in Expo

Expo apps stay light unless `app.json` has `"userInterfaceStyle": "automatic"`.

## Moving from 1.x

| 1.x | 2.0 |
| --- | --- |
| `data` | `value` |
| `set` | `onChange`, which gets the new list and not an updater function |
| `itemColor` | `chipStyle={{ backgroundColor }}` |
| `roundedItem` | `chipStyle={{ borderRadius }}` |
| `btnColor` | `closeIconColor` |
| `btnHeight` | `closeIconSize` |
| `textStyle` | `chipTextStyle` and `inputStyle` |
| `placeholderStyle={{ color }}` | `placeholderTextColor` |

Also different in 2.0:

- Duplicates are dropped. Pass `allowDuplicates` to keep them.
- A comma ends a tag. Pass `separators={[]}` to allow commas in tags.
- The colors follow the system theme. 1.x was always dark.

## Example app

```bash
cd example
npm install
npm start
```

## Author

[@isaaholic](https://github.com/isaaholic)

## License

[MIT](./LICENSE)
