import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { PURPLE, SOFT } from '../theme/colors';
import { getItemDateEntries, getPrimaryItemDate, DATE_TYPE_LABELS } from '../domain/dateEntry';

export default function ItemCard({ item, onPress, onLongPress }) {
  const displayDate = getPrimaryItemDate(item);
  const primaryEntry = getItemDateEntries(item)[0];
  const displayType = primaryEntry ? DATE_TYPE_LABELS[primaryEntry.type] || primaryEntry.label : '';
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} onLongPress={onLongPress}>
      <View style={styles.thumb}>
        {item.image
          ? <Image source={{ uri: item.image }} style={styles.thumbImage} />
          : <Text style={styles.thumbIcon}>▣</Text>}
      </View>
      <View style={styles.details}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.meta}>{item.category} · {item.quantity || '1'} {item.unit || 'unidade'}</Text>
        {displayDate ? <Text style={styles.date}>◷ {displayType ? displayType + ' · ' : ''}{displayDate}</Text> : null}
      </View>
      <Text style={styles.chevron}>›</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', borderRadius: 16, padding: 12, marginBottom: 9, borderWidth: 1, borderColor: '#F0EAF4' },
  thumb: { width: 43, height: 43, borderRadius: 12, backgroundColor: SOFT, alignItems: 'center', justifyContent: 'center', marginRight: 12, overflow: 'hidden' },
  thumbImage: { width: 43, height: 43 },
  thumbIcon: { fontSize: 20, color: PURPLE },
  details: { flex: 1 },
  name: { fontSize: 13, fontWeight: '800', color: '#251B2D' },
  meta: { fontSize: 10, color: '#716879', marginTop: 4 },
  date: { fontSize: 10, color: PURPLE, marginTop: 4, fontWeight: '700' },
  chevron: { fontSize: 25, color: '#B9AFC1', paddingHorizontal: 5 },
});
