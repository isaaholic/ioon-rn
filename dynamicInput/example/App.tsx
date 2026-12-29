import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import DynamicInput from 'ioon-rn-dynamicinput';

function Example({ title, children }: { title: string; children: ReactNode }) {
  const dark = useColorScheme() === 'dark';
  return (
    <View style={styles.example}>
      <Text style={[styles.title, { color: dark ? '#FFF' : '#111' }]}>
        {title}
      </Text>
      {children}
    </View>
  );
}

const CITIES = [
  'Bakı',
  'Barcelona',
  'Berlin',
  'İstanbul',
  'London',
  'New York',
  'Şəki',
  'São Paulo',
  'Tokyo',
];

export default function App() {
  const dark = useColorScheme() === 'dark';
  const [fruit, setFruit] = useState(['alma', 'armud', 'nar']);
  const [topics, setTopics] = useState(['react', 'react native', 'expo']);
  const [emails, setEmails] = useState<string[]>([]);
  const [cities, setCities] = useState(['Tokyo']);
  const [message, setMessage] = useState('');
  const [colors, setColors] = useState(['tomato', 'teal']);

  return (
    <ScrollView
      style={{ backgroundColor: dark ? '#111' : '#FFF' }}
      contentContainerStyle={styles.page}
      keyboardShouldPersistTaps="handled"
    >
      <Example title="One line">
        <DynamicInput
          value={fruit}
          onChange={setFruit}
          placeholder="Add fruit"
        />
      </Example>

      <Example title="Wrap, at most 8">
        <DynamicInput
          layout="wrap"
          maxItems={8}
          value={topics}
          onChange={setTopics}
          placeholder="Add topic"
          style={styles.rounded}
        />
      </Example>

      <Example title="Suggestions, at most 4">
        <DynamicInput
          layout="wrap"
          maxItems={4}
          value={cities}
          onChange={(next) => {
            setCities(next);
            setMessage('');
          }}
          onReject={(city, reason) =>
            setMessage(
              reason === 'full'
                ? 'You can add 4 cities'
                : `${city} is already there`
            )
          }
          suggestions={CITIES}
          placeholder="Add city, for example ba"
          autoCorrect={false}
          style={styles.rounded}
        />
        {message !== '' && <Text style={styles.message}>{message}</Text>}
      </Example>

      <Example title="Emails only (paste a list)">
        <DynamicInput
          layout="wrap"
          value={emails}
          onChange={setEmails}
          validate={(tag) => /^\S+@\S+\.\S+$/.test(tag)}
          placeholder="name@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.rounded}
          chipStyle={styles.emailChip}
          chipTextStyle={styles.emailText}
          closeIconColor="#FFF"
        />
      </Example>

      <Example title="Own chip">
        <DynamicInput
          value={colors}
          onChange={setColors}
          placeholder="Add color"
          autoCapitalize="none"
          renderItem={({ tag, remove }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove ${tag}`}
              onPress={remove}
              style={[styles.color, { backgroundColor: tag }]}
            >
              <Text style={styles.colorText}>{tag}</Text>
            </Pressable>
          )}
        />
      </Example>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    gap: 28,
    padding: 20,
    paddingTop: Platform.OS === 'web' ? 20 : 80,
  },
  example: { gap: 8 },
  title: { fontSize: 16, fontWeight: '600' },
  rounded: { borderRadius: 14 },
  message: { color: '#D0342C' },
  emailChip: { backgroundColor: '#2F5FD0', borderRadius: 18 },
  emailText: { color: '#FFF' },
  color: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18 },
  colorText: { color: '#FFF', fontWeight: '600' },
});
