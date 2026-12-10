import React from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Header from '../components/Header';
import ItemCard from '../components/ItemCard';
import { PURPLE, LILAC } from '../theme/colors';

export default function HomeScreen({ items, upcoming, onAdd, onOpenItem, onRemove, onNavigate }) {
  return <ScrollView contentContainerStyle={s.content}>
    <Header title="Tudo organizado." sub="Nada importante fica para trás." onAdd={onAdd}/>
    <View style={s.hero}><Text style={s.heroLabel}>SEU ALL, EM UM SÓ LUGAR</Text><Text style={s.heroNumber}>{items.length}</Text><Text style={s.heroText}>itens organizados</Text><TouchableOpacity style={s.heroButton} onPress={onAdd}><Text style={s.heroButtonText}>＋  Adicionar item</Text></TouchableOpacity></View>
    <Text style={s.sectionTitle}>Próximos compromissos</Text>
    {upcoming.slice(0,4).length ? upcoming.slice(0,4).map(i=><ItemCard key={i.id} item={i} onPress={()=>onOpenItem(i)} onLongPress={()=>onRemove(i.id)}/>) : <View style={s.empty}><Text style={s.emptyIcon}>◷</Text><Text style={s.emptyTitle}>Sua agenda está livre</Text><Text style={s.emptyText}>Cadastre uma validade, garantia ou prazo para vê-lo aqui.</Text></View>}
    <Text style={s.sectionTitle}>Acesso rápido</Text><View style={s.quickRow}>{['Itens','Calendário','Pastas'].map(t=><TouchableOpacity key={t} style={s.quick} onPress={()=>onNavigate(t)}><Text style={s.quickIcon}>{t==='Itens'?'▤':t==='Calendário'?'▦':'▰'}</Text><Text style={s.quickText}>{t}</Text></TouchableOpacity>)}</View>
  </ScrollView>;
}

const s=StyleSheet.create({
 content:{padding:20,paddingBottom:28},
 hero:{backgroundColor:PURPLE,borderRadius:22,padding:20,marginBottom:25},heroLabel:{fontSize:9,color:'#EAD6F8',letterSpacing:1.4,fontWeight:'700'},heroNumber:{fontSize:43,color:'white',fontWeight:'800',marginTop:7},heroText:{fontSize:13,color:'#F1E4FA'},heroButton:{alignSelf:'flex-start',backgroundColor:'white',paddingHorizontal:15,paddingVertical:10,borderRadius:13,marginTop:18},heroButtonText:{color:PURPLE,fontWeight:'800',fontSize:12},
 sectionTitle:{fontSize:16,fontWeight:'800',color:'#251B2D',marginTop:12,marginBottom:12},
 empty:{alignItems:'center',padding:24,backgroundColor:'white',borderRadius:16,borderWidth:1,borderColor:'#F0EAF4'},emptyIcon:{fontSize:25,color:LILAC,marginBottom:7},emptyTitle:{fontWeight:'800',color:'#251B2D',fontSize:13},emptyText:{color:'#716879',fontSize:11,textAlign:'center',marginTop:6,lineHeight:16},
 quickRow:{flexDirection:'row',gap:10},quick:{flex:1,backgroundColor:'white',borderRadius:15,padding:14,alignItems:'center'},quickIcon:{fontSize:22,color:PURPLE},quickText:{fontSize:11,color:'#51465B',fontWeight:'700',marginTop:7}
});