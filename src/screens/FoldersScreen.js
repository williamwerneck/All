import React from 'react';
import { ScrollView, Text, TouchableOpacity, View, StyleSheet } from 'react-native';
import Header from '../components/Header';
import { PURPLE } from '../theme/colors';

export default function FoldersScreen({ items, onAdd, onSelectCategory }) {
  const groups = [...new Set(items.map(i=>i.category||'Geral'))];
  return <ScrollView contentContainerStyle={s.content}><Header title="Minhas pastas" sub="Organize do seu jeito." onAdd={onAdd}/>
    {groups.length?groups.map(g=><TouchableOpacity key={g} style={s.folder} onPress={()=>onSelectCategory(g)}><Text style={s.folderIcon}>▰</Text><View style={{flex:1}}><Text style={s.itemName}>{g}</Text><Text style={s.itemMeta}>{items.filter(i=>(i.category||'Geral')===g).length} itens</Text></View><Text style={s.chevron}>›</Text></TouchableOpacity>):<View style={s.empty}><Text style={s.emptyTitle}>Comece criando seus registros</Text><Text style={s.emptyText}>As categorias aparecerão aqui automaticamente.</Text></View>}
  </ScrollView>;
}

const s=StyleSheet.create({
 content:{padding:20,paddingBottom:28},folder:{flexDirection:'row',alignItems:'center',backgroundColor:'white',padding:15,borderRadius:15,marginBottom:10},folderIcon:{fontSize:22,color:PURPLE,marginRight:13},itemName:{fontSize:13,fontWeight:'800',color:'#251B2D'},itemMeta:{fontSize:10,color:'#8D8295',marginTop:4},chevron:{fontSize:24,color:'#A89EAF'},
 empty:{alignItems:'center',padding:24,backgroundColor:'white',borderRadius:16,borderWidth:1,borderColor:'#F0EAF4'},emptyTitle:{fontWeight:'800',color:'#251B2D',fontSize:13},emptyText:{color:'#716879',fontSize:11,textAlign:'center',marginTop:6,lineHeight:16}
});