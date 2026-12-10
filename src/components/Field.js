import React, { useRef } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { COLORS } from '../theme/colors';

export default function Field({ label, clearDefaultOnFocus = false, fallbackValue = '', ...props }) {
  const clearedSuggestedValue = useRef(false);
  const originalOnFocus = props.onFocus;
  const originalOnBlur = props.onBlur;

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        onFocus={event => {
          if (clearDefaultOnFocus && String(props.value ?? '') === String(fallbackValue)) {
            clearedSuggestedValue.current = true;
            props.onChangeText?.('');
          }
          originalOnFocus?.(event);
        }}
        onBlur={event => {
          if (clearedSuggestedValue.current && !String(props.value ?? '').trim()) {
            props.onChangeText?.(fallbackValue);
          }
          clearedSuggestedValue.current = false;
          originalOnBlur?.(event);
        }}
        style={[styles.input, props.multiline && styles.multiline]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: 14 },
  label: { fontSize: 11, fontWeight: '800', color: '#51465B', marginBottom: 7 },
  input: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: 12,
    padding: 12,
    fontSize: 13,
    color: COLORS.text,
  },
  multiline: { height: 90, textAlignVertical: 'top' },
});
