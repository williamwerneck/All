import React from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet, Switch } from 'react-native';
import Header from '../components/Header';
import { PURPLE, SOFT } from '../theme/colors';

export default function MoreScreen({ onNavigate, reminderSoundEnabled = true, onReminderSoundChange }) {
 return <ScrollView contentContainerStyle={s.content}><Header title="Mais" sub="Outras áreas do ALL."/>
 <TouchableOpacity style={s.row} onPress={()=>onNavigate('Pastas')}><View style={s.icon}><Text style={s.glyph}>▰</Text></View><View style={{flex:1}}><Text style={s.title}>Pastas</Text><Text style={s.sub}>Organize itens em pastas e subpastas.</Text></View><Text style={s.arrow}>›</Text></TouchableOpacity>
 <View style={s.settingsCard}><Text style={s.settingsHeading}>Preferências</Text><View style={s.soundRow}><View style={{flex:1}}><Text style={s.title}>Som dos lembretes</Text><Text style={s.sub}>Tocar um alerta sonoro quando um lembrete chegar.</Text></View><Switch value={reminderSoundEnabled} onValueChange={onReminderSoundChange} trackColor={{false:'#D9D2DE',true:'#B99AD7'}} thumbColor={reminderSoundEnabled?PURPLE:'#FFFFFF'}/></View></View>
 <View style={s.note}><Text style={s.noteTitle}>Outras configurações</Text><Text style={s.noteText}>Mais opções de conta, plano e ajuda serão adicionadas nesta área.</Text></View>
 </ScrollView>;
}
const s=StyleSheet.create({content:{padding:20,paddingBottom:35,backgroundColor:'#FBF8FD',flexGrow:1},row:{backgroundColor:'#FFFFFF',borderRadius:15,padding:13,flexDirection:'row',alignItems:'center',marginBottom:9,borderWidth:1,borderColor:'#F0EAF4'},icon:{width:42,height:42,borderRadius:13,backgroundColor:SOFT,alignItems:'center',justifyContent:'center',marginRight:12},glyph:{fontSize:20,color:PURPLE},title:{fontSize:13,fontWeight:'900',color:'#251B2D'},sub:{fontSize:10,color:'#82788A',marginTop:4},arrow:{fontSize:23,color:'#B9AFC1'},settingsCard:{backgroundColor:'#FFFFFF',borderRadius:15,padding:15,marginTop:8,borderWidth:1,borderColor:'#F0EAF4'},settingsHeading:{fontSize:12,fontWeight:'900',color:'#51465B',marginBottom:12},soundRow:{flexDirection:'row',alignItems:'center',gap:12},note:{padding:16,backgroundColor:SOFT,borderRadius:15,marginTop:10},noteTitle:{fontSize:12,fontWeight:'900',color:'#51465B'},noteText:{fontSize:10,color:'#716879',lineHeight:16,marginTop:5}});
