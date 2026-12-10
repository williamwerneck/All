import React from 'react';
import { ScrollView, Text, TextInput, View, StyleSheet } from 'react-native';
import Header from '../components/Header';
import ItemCard from '../components/ItemCard';

export default function ItemsScreen({ filteredItems, search, onSearchChange, onAdd, onOpenItem, onRemove }) {
  return <ScrollView contentContainerStyle={s.content}><Header title="Meus itens" sub="Tudo o que você precisa acompanhar." onAdd={onAdd}/><TextInput style={s.search} placeholder="Buscar itens..." value={search} onChangeText={onSearchChange} autoFocus={Boolean(search)}/>{filteredItems.length?filteredItems.map(i=><ItemCard key={i.id} item={i} onPress={()=>onOpenItem(i)} onLongPress={()=>onRemove(i.id)}/>):<View style={s.empty}><Text style={s.emptyTitle}>Nenhum item encontrado</Text><Text style={s.emptyText}>Adicione seu primeiro registro ao ALL.</Text></View>}</ScrollView>;
}

const s=StyleSheet.create({
 content:{padding:20,paddingBottom:28},search:{backgroundColor:'white',borderRadius:13,padding:13,marginBottom:14,fontSize:13,borderWidth:1,borderColor:'#EEE7F2'},
 empty:{alignItems:'center',padding:24,backgroundColor:'white',borderRadius:16,borderWidth:1,borderColor:'#F0EAF4'},emptyTitle:{fontWeight:'800',color:'#251B2D',fontSize:13},emptyText:{color:'#716879',fontSize:11,textAlign:'center',marginTop:6,lineHeight:16}
});