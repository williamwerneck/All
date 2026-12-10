import React, { useMemo, useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { PURPLE, SOFT } from '../theme/colors';

export default function SuggestionField({
  label,
  value,
  onChangeText,
  suggestions = [],
  placeholder,
  clearDefaultOnFocus = false,
  fallbackValue = '',
  ...inputProps
}) {
  const [focused, setFocused] = useState(false);
  const clearedSuggestedValue = useRef(false);
  const filteredSuggestions = useMemo(() => {
    const query = String(value || '').trim().toLocaleLowerCase('pt-BR');
    const unique = [...new Set(suggestions.filter(item => typeof item === 'string' && item.trim()))];
    return unique
      .filter(item => !query || item.toLocaleLowerCase('pt-BR').includes(query))
      .slice(0, 7);
  }, [suggestions, value]);

  const chooseSuggestion = suggestion => {
    clearedSuggestedValue.current = false;
    onChangeText(suggestion);
    setFocused(false);
  };

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...inputProps}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        onFocus={() => {
          setFocused(true);
          if (clearDefaultOnFocus && String(value ?? '') === String(fallbackValue)) {
            clearedSuggestedValue.current = true;
            onChangeText('');
          }
        }}
        onBlur={() => {
          setFocused(false);
          if (clearedSuggestedValue.current && !String(value ?? '').trim()) {
            onChangeText(fallbackValue);
          }
          clearedSuggestedValue.current = false;
        }}
        style={styles.input}
      />
      {focused && filteredSuggestions.length > 0 ? (
        <View style={styles.suggestions}>
          <Text style={styles.suggestionsTitle}>Sugestões</Text>
          {filteredSuggestions.map((suggestion, index) => (
            <TouchableOpacity
              key={suggestion}
              style={[styles.suggestion, index === filteredSuggestions.length - 1 && styles.lastSuggestion]}
              onPressIn={() => chooseSuggestion(suggestion)}
              accessibilityRole="button"
              accessibilityLabel={'Selecionar ' + suggestion}
            >
              <Text style={styles.suggestionText}>{suggestion}</Text>
              <Text style={styles.suggestionAction}>Usar</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: 14 },
  label: { fontSize: 11, fontWeight: '800', color: '#51465B', marginBottom: 7 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8DFEF',
    borderRadius: 12,
    padding: 12,
    fontSize: 13,
    color: '#251B2D',
  },
  suggestions: {
    marginTop: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8DFEF',
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingTop: 9,
    elevation: 3,
  },
  suggestionsTitle: { fontSize: 9, fontWeight: '900', color: '#8A7A94', letterSpacing: 0.8, marginBottom: 4 },
  suggestion: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F1ECF4',
  },
  lastSuggestion: { borderBottomWidth: 0 },
  suggestionText: { fontSize: 12, color: '#35283D', fontWeight: '700' },
  suggestionAction: { fontSize: 10, color: PURPLE, fontWeight: '900' },
});
