import React from 'react';
import { ScrollView, View, Text, StyleSheet } from 'react-native';
import Header from '../components/Header';
import { PURPLE, SOFT } from '../theme/colors';

export default function ReportsScreen() {
  return <ScrollView contentContainerStyle={s.content}>
    <Header title="Relatórios" sub="Acompanhe informações e tendências da sua organização."/>
    <View style={s.hero}><Text style={s.heroIcon}>▥</Text><Text style={s.title}>Relatórios e estatísticas</Text><Text style={s.copy}>Este módulo está sendo integrado. As análises aprovadas serão calculadas localmente com os dados do ALL.</Text></View>
    {['Comparação entre períodos','Produtos com maior consumo','Categorias com maiores despesas','Evolução do estoque','Itens com maior frequência de vencimento','Tendências e variações relevantes'].map((label,i)=><View key={label} style={s.row}><View style={s.number}><Text style={s.numberText}>{i+1}</Text></View><Text style={s.label}>{label}</Text></View>)}
  </ScrollView>;
}
const s=StyleSheet.create({content:{padding:20,paddingBottom:35,backgroundColor:'#FBF8FD',flexGrow:1},hero:{backgroundColor:SOFT,borderRadius:18,padding:20,marginTop:8,marginBottom:17},heroIcon:{fontSize:25,color:PURPLE},title:{fontSize:17,fontWeight:'900',color:'#251B2D',marginTop:9},copy:{fontSize:11,color:'#716879',lineHeight:17,marginTop:6},row:{backgroundColor:'#FFFFFF',borderRadius:13,padding:13,flexDirection:'row',alignItems:'center',marginBottom:8,borderWidth:1,borderColor:'#F0EAF4'},number:{width:27,height:27,borderRadius:9,backgroundColor:SOFT,alignItems:'center',justifyContent:'center',marginRight:11},numberText:{fontSize:11,fontWeight:'900',color:PURPLE},label:{fontSize:12,fontWeight:'700',color:'#51465B'}});
