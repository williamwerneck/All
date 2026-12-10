import React from 'react';
import { ScrollView, Text, View, TouchableOpacity, StyleSheet } from 'react-native';
import Header from '../components/Header';
import ItemCard from '../components/ItemCard';
import { PURPLE, SOFT } from '../theme/colors';
import { getItemDateValues } from '../domain/dateEntry';

export default function CalendarScreen({ items, upcoming, month, onMonthChange, onAdd, onOpenItem, onRemove }) {
  const y=month.getFullYear(), m=month.getMonth(), first=new Date(y,m,1).getDay(), count=new Date(y,m+1,0).getDate();
  const dates = new Set(items.flatMap(getItemDateValues));
  const cells=[...Array(first).fill(null),...Array(count).fill(0).map((_,i)=>i+1)];
  while(cells.length%7) cells.push(null);
  return <ScrollView contentContainerStyle={s.content}><Header title="Calendário" sub="Datas de todas as áreas do ALL." onAdd={onAdd}/>
    <View style={s.monthHead}><TouchableOpacity onPress={()=>onMonthChange(new Date(y,m-1,1))}><Text style={s.monthArrow}>‹</Text></TouchableOpacity><Text style={s.monthTitle}>{month.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</Text><TouchableOpacity onPress={()=>onMonthChange(new Date(y,m+1,1))}><Text style={s.monthArrow}>›</Text></TouchableOpacity></View>
    <View style={s.calendarGrid}>{['D','S','T','Q','Q','S','S'].map((d,i)=><Text key={i} style={s.weekDay}>{d}</Text>)}{cells.map((d,i)=><View key={i} style={s.dayCell}>{d?<View style={[s.dayBubble,dates.has(`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`)&&s.dayMarked]}><Text style={[s.dayText,dates.has(`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`)&&s.dayTextMarked]}>{d}</Text></View>:null}</View>)}</View>
    <Text style={s.sectionTitle}>Próximas datas</Text>{upcoming.length?upcoming.map(i=><ItemCard key={i.id} item={i} onPress={()=>onOpenItem(i)} onLongPress={()=>onRemove(i.id)}/>):<Text style={s.emptyText}>As datas cadastradas nos seus itens aparecerão aqui.</Text>}
  </ScrollView>;
}

const s=StyleSheet.create({
 content:{padding:20,paddingBottom:28},monthHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:10,backgroundColor:'white',borderRadius:14},monthArrow:{fontSize:27,color:PURPLE,paddingHorizontal:10},monthTitle:{fontSize:14,fontWeight:'800',color:'#251B2D',textTransform:'capitalize'},calendarGrid:{backgroundColor:'white',borderRadius:16,padding:10,marginTop:10,flexDirection:'row',flexWrap:'wrap'},weekDay:{width:'14.2857%',textAlign:'center',fontSize:10,color:'#9A8FA2',paddingVertical:9},dayCell:{width:'14.2857%',height:43,alignItems:'center',justifyContent:'center'},dayBubble:{width:30,height:30,alignItems:'center',justifyContent:'center',borderRadius:15},dayMarked:{backgroundColor:SOFT},dayText:{fontSize:11,color:'#51465B'},dayTextMarked:{color:PURPLE,fontWeight:'900'},sectionTitle:{fontSize:16,fontWeight:'800',color:'#251B2D',marginTop:12,marginBottom:12},emptyText:{color:'#716879',fontSize:11,textAlign:'center',marginTop:6,lineHeight:16}
});