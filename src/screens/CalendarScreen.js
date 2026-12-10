import React, { useMemo, useState } from 'react';
import { ScrollView, Text, View, TouchableOpacity, StyleSheet } from 'react-native';
import Header from '../components/Header';
import { getCalendarEvents, DATE_TYPE_LABELS, DATE_TYPES } from '../domain/dateEntry';
import { PURPLE, SOFT } from '../theme/colors';

const TYPE_COLORS = {
  [DATE_TYPES.VALIDITY]: '#D95C68',
  [DATE_TYPES.WARRANTY]: '#5487C7',
  [DATE_TYPES.REPLENISHMENT]: '#D18A36',
  [DATE_TYPES.APPOINTMENT]: '#269B82',
  [DATE_TYPES.CUSTOM]: '#8B65B5',
};

function isoDate(year, month, day) {
  return year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
}

function formatDate(value) {
  const [year, month, day] = String(value || '').split('-').map(Number);
  if (!year || !month || !day) return value || '';
  return new Date(year, month - 1, day).toLocaleDateString('pt-BR');
}

export default function CalendarScreen({ items, month, onMonthChange, onAdd, onOpenItem, onToggleDate }) {
  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date();
    return isoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
  });
  const y = month.getFullYear(), m = month.getMonth(), first = new Date(y, m, 1).getDay(), count = new Date(y, m + 1, 0).getDate();
  const rangeStart = isoDate(y, m + 1, 1);
  const rangeEnd = isoDate(y, m + 1, count);
  const events = useMemo(() => getCalendarEvents(items, rangeStart, rangeEnd), [items, rangeStart, rangeEnd]);
  const eventsByDate = useMemo(() => {
    const grouped = {};
    events.forEach(event => {
      if (!grouped[event.entry.date]) grouped[event.entry.date] = [];
      grouped[event.entry.date].push(event);
    });
    return grouped;
  }, [events]);
  const cells = [...Array(first).fill(null), ...Array(count).fill(0).map((_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const selectedEvents = eventsByDate[selectedDate] || [];
  const changeMonth = nextMonth => {
    onMonthChange(nextMonth);
    setSelectedDate(isoDate(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 1));
  };
  const monthEvents = events.filter(event => event.entry.date.startsWith(isoDate(y, m + 1, 1).slice(0, 7)));

  return <ScrollView contentContainerStyle={s.content}>
    <Header title="Calendário" sub="Acompanhe todas as datas do ALL." onAdd={onAdd}/>
    <View style={s.monthHead}>
      <TouchableOpacity onPress={() => changeMonth(new Date(y, m - 1, 1))}><Text style={s.monthArrow}>‹</Text></TouchableOpacity>
      <Text style={s.monthTitle}>{month.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</Text>
      <TouchableOpacity onPress={() => changeMonth(new Date(y, m + 1, 1))}><Text style={s.monthArrow}>›</Text></TouchableOpacity>
    </View>
    <View style={s.calendarGrid}>
      {['D','S','T','Q','Q','S','S'].map((d,i)=><Text key={i} style={s.weekDay}>{d}</Text>)}
      {cells.map((day,index) => {
        if (!day) return <View key={'blank-'+index} style={s.dayCell}/>;
        const key = isoDate(y,m+1,day), dayEvents = eventsByDate[key] || [], active = selectedDate === key;
        return <TouchableOpacity key={key} style={s.dayCell} onPress={() => setSelectedDate(key)}>
          <View style={[s.dayBubble, dayEvents.length > 0 && s.dayMarked, active && s.daySelected]}>
            <Text style={[s.dayText, dayEvents.length > 0 && s.dayTextMarked, active && s.dayTextSelected]}>{day}</Text>
          </View>
          <View style={s.dots}>{dayEvents.slice(0,3).map((event,i)=><View key={event.item.id+'-'+event.entry.id+'-'+event.occurrenceDate+'-'+i} style={[s.dot,{backgroundColor:TYPE_COLORS[event.entry.type] || PURPLE}]}/>)}</View>
        </TouchableOpacity>;
      })}
    </View>
    <View style={s.legend}>
      {Object.values(DATE_TYPES).map(type=><View key={type} style={s.legendItem}><View style={[s.legendDot,{backgroundColor:TYPE_COLORS[type]}]}/><Text style={s.legendText}>{DATE_TYPE_LABELS[type]}</Text></View>)}
    </View>
    <Text style={s.sectionTitle}>Eventos de {formatDate(selectedDate)}</Text>
    {selectedEvents.length ? selectedEvents.map((event) => {
      const { item, entry, occurrenceDate } = event;
      const recurring = Boolean(entry.recurrence?.frequency);
      const completed = Boolean(event.completed);
      const muted = completed && !recurring;
      return <View key={item.id+'-'+entry.id} style={[s.eventCard, muted && s.eventCompleted]}>
        <View style={[s.eventStripe,{backgroundColor:TYPE_COLORS[entry.type] || PURPLE}]}/>
        <TouchableOpacity style={s.eventMain} onPress={()=>onOpenItem(item)}>
          <Text style={[s.eventType,{color:TYPE_COLORS[entry.type] || PURPLE}]}>{DATE_TYPE_LABELS[entry.type] || entry.label || 'Data'}</Text>
          <Text style={[s.eventName,muted&&s.mutedText]}>{item.name}</Text>
          <Text style={s.eventMeta}>{item.category || 'Geral'}{recurring ? ' · Recorrente' : ''}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[s.completeButton,completed&&s.reopenButton]} onPress={()=>onToggleDate(item.id,entry.id,occurrenceDate,!completed)}>
          <Text style={[s.completeText,completed&&s.reopenText]}>{completed ? 'Reabrir' : 'Concluir'}</Text>
        </TouchableOpacity>
      </View>;
    }) : <Text style={s.emptyText}>Nenhum evento nesta data. Selecione outro dia ou adicione uma data a um item.</Text>}
    <Text style={s.sectionTitle}>Datas neste mês ({monthEvents.length})</Text>
    {monthEvents.filter(event=>event.occurrenceDate!==selectedDate).slice(0,8).map(({item,entry,occurrenceDate})=><TouchableOpacity key={item.id+'-'+entry.id+'-'+occurrenceDate} style={s.monthEvent} onPress={()=>setSelectedDate(occurrenceDate)}>
      <Text style={s.monthEventDate}>{formatDate(occurrenceDate)}</Text>
      <View style={[s.legendDot,{backgroundColor:TYPE_COLORS[entry.type] || PURPLE}]}/>
      <Text style={s.monthEventName}>{item.name}</Text>
    </TouchableOpacity>)}
  </ScrollView>;
}

const s = StyleSheet.create({
  content:{padding:20,paddingBottom:28},
  monthHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:10,backgroundColor:'white',borderRadius:14},
  monthArrow:{fontSize:27,color:PURPLE,paddingHorizontal:10},
  monthTitle:{fontSize:14,fontWeight:'800',color:'#251B2D',textTransform:'capitalize'},
  calendarGrid:{backgroundColor:'white',borderRadius:16,padding:10,marginTop:10,flexDirection:'row',flexWrap:'wrap'},
  weekDay:{width:'14.2857%',textAlign:'center',fontSize:10,color:'#9A8FA2',paddingVertical:9},
  dayCell:{width:'14.2857%',height:51,alignItems:'center',justifyContent:'flex-start',paddingTop:3},
  dayBubble:{width:30,height:30,alignItems:'center',justifyContent:'center',borderRadius:15},
  dayMarked:{backgroundColor:SOFT},
  daySelected:{backgroundColor:PURPLE},
  dayText:{fontSize:11,color:'#51465B'},
  dayTextMarked:{color:PURPLE,fontWeight:'900'},
  dayTextSelected:{color:'white'},
  dots:{height:7,flexDirection:'row',gap:2,marginTop:1},
  dot:{width:4,height:4,borderRadius:2},
  legend:{flexDirection:'row',flexWrap:'wrap',gap:10,marginTop:12,paddingHorizontal:3},
  legendItem:{flexDirection:'row',alignItems:'center',gap:5},
  legendDot:{width:8,height:8,borderRadius:4},
  legendText:{fontSize:9,color:'#716879'},
  sectionTitle:{fontSize:16,fontWeight:'800',color:'#251B2D',marginTop:18,marginBottom:10},
  eventCard:{flexDirection:'row',alignItems:'center',backgroundColor:'white',borderRadius:14,marginBottom:8,overflow:'hidden',borderWidth:1,borderColor:'#F0EAF4'},
  eventCompleted:{opacity:0.52},
  eventStripe:{width:4,alignSelf:'stretch'},
  eventMain:{flex:1,padding:12},
  eventType:{fontSize:9,fontWeight:'900',textTransform:'uppercase',letterSpacing:0.5},
  eventName:{fontSize:13,fontWeight:'800',color:'#251B2D',marginTop:3},
  mutedText:{textDecorationLine:'line-through'},
  eventMeta:{fontSize:10,color:'#716879',marginTop:3},
  completeButton:{paddingHorizontal:10,paddingVertical:8,marginRight:9,borderRadius:9,backgroundColor:SOFT},
  completeText:{fontSize:10,fontWeight:'800',color:PURPLE},
  reopenButton:{backgroundColor:'#F3F0F5'},
  reopenText:{color:'#716879'},
  emptyText:{fontSize:11,color:'#716879',textAlign:'center',lineHeight:17,padding:18,backgroundColor:'white',borderRadius:14},
  monthEvent:{flexDirection:'row',alignItems:'center',gap:9,backgroundColor:'white',padding:11,borderRadius:11,marginBottom:6},
  monthEventDate:{fontSize:10,color:'#716879',width:74},
  monthEventName:{fontSize:11,color:'#51465B',fontWeight:'700',flex:1},
});
