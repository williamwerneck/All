import React from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Header from '../components/Header';
import { PURPLE, SOFT } from '../theme/colors';

export default function MoreScreen({ onNavigate }) {
 return <ScrollView contentContainerStyle={s.content}><Header title="Mais" sub="Outras áreas do ALL."/>
 <TouchableOpacity style={s.row} onPress={()=>onNavigate('Pastas')}><View style={s.icon}><Text style={s.glyph}>▰</Text></View><View style={{flex:1}}><Text style={s.title}>Pastas</Text><Text style={s.sub}>Organize itens em pastas e subpastas.</Text></View><Text style={s.arrow}>›</Text></TouchableOpacity>
 <View style={s.note}><Text style={s.noteTitle}>Outras configurações</Text><Text style={s.noteText}>As opções de conta, plano, preferências e ajuda serão conectadas nesta área nas próximas etapas.</Text></View>
 </ScrollView>;
}
const s=StyleSheet.create({content:{padding:20,paddingBottom:35,backgroundColor:'#FBF8FD',flexGrow:1},row:{backgroundColor:'#FFFFFF',borderRadius:15,padding:13,flexDirection:'row',alignItems:'center',marginBottom:9,borderWidth:1,borderColor:'#F0EAF4'},icon:{width:42,height:42,borderRadius:13,backgroundColor:SOFT,alignItems:'center',justifyContent:'center',marginRight:12},glyph:{fontSize:20,color:PURPLE},title:{fontSize:13,fontWeight:'900',color:'#251B2D'},sub:{fontSize:10,color:'#82788A',marginTop:4},arrow:{fontSize:23,color:'#B9AFC1'},note:{padding:16,backgroundColor:SOFT,borderRadius:15,marginTop:10},noteTitle:{fontSize:12,fontWeight:'900',color:'#51465B'},noteText:{fontSize:10,color:'#716879',lineHeight:16,marginTop:5}});
