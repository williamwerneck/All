import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { PURPLE } from '../theme/colors';

export default function Header({ title, sub, onAdd }) {
  return (
    <View style={styles.header}>
      <View>
        <Text style={styles.brand}>ALL</Text>
        <Text style={styles.heading}>{title}</Text>
        {!!sub && <Text style={styles.sub}>{sub}</Text>}
      </View>
      <TouchableOpacity style={styles.addCircle} onPress={onAdd}>
        <Text style={styles.addPlus}>＋</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  brand: { fontSize: 13, fontWeight: '900', letterSpacing: 3, color: PURPLE, marginBottom: 7 },
  heading: { fontSize: 25, fontWeight: '800', color: '#251B2D' },
  sub: { fontSize: 12, color: '#716879', marginTop: 5 },
  addCircle: { width: 42, height: 42, borderRadius: 21, backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center' },
  addPlus: { color: 'white', fontSize: 26, marginTop: -3 },
});
