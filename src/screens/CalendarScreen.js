import React, { useMemo, useState } from 'react';
import { ScrollView, Text, View, TouchableOpacity, StyleSheet, Modal, TextInput, Switch, Alert } from 'react-native';
import Header from '../components/Header';
import { getCalendarEvents, DATE_TYPE_LABELS, DATE_TYPES } from '../domain/dateEntry';
import { PURPLE, SOFT } from '../theme/colors';
import { formatDateForInput, parseDateInput, formatDateTyping, formatTimeTyping } from '../domain/dateFormat';

const TYPE_COLORS = {
  [DATE_TYPES.VALIDITY]: '#D95C68', [DATE_TYPES.WARRANTY]: '#5487C7',
  [DATE_TYPES.REPLENISHMENT]: '#D18A36', [DATE_TYPES.APPOINTMENT]: '#269B82',
  [DATE_TYPES.CUSTOM]: '#8B65B5',
};
const VIEWS = [{id:'month',label:'Mês'},{id:'day',label:'Dia'},{id:'week',label:'Semana'},{id:'upcoming',label:'Próximos'}];
const STATUSES = [{id:'all',label:'Todos'},{id:'pending',label:'Pendentes'},{id:'completed',label:'Concluídos'}];
const isoDate = (y,m,d) => y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
const dateFromISO = value => { const [y,m,d]=String(value||'').split('-').map(Number); return new Date(y,m-1,d); };
const shiftDate = (value,amount) => { const d=dateFromISO(value); d.setDate(d.getDate()+amount); return isoDate(d.getFullYear(),d.getMonth()+1,d.getDate()); };
const formatDate = (value,options) => dateFromISO(value).toLocaleDateString('pt-BR',options||{});
const RECURRENCE_LABELS = {daily:'Diária',weekly:'Semanal',monthly:'Mensal',yearly:'Anual'};

function EventCard({event,onOpenEvent,onToggleDate}) {
  const {item,entry,occurrenceDate}=event, recurring=Boolean(entry.recurrence?.frequency);
  const completed=Boolean(event.completed), muted=completed&&!recurring;
  return <View style={[s.eventCard,muted&&s.eventCompleted]}>
    <View style={[s.eventStripe,{backgroundColor:TYPE_COLORS[entry.type]||PURPLE}]}/>
    <TouchableOpacity style={s.eventMain} onPress={()=>onOpenEvent(event)}>
      <Text style={[s.eventType,{color:TYPE_COLORS[entry.type]||PURPLE}]}>{DATE_TYPE_LABELS[entry.type]||entry.label||'Data'}</Text>
      <Text style={[s.eventName,muted&&s.mutedText]}>{item.name}</Text>
      <Text style={s.eventMeta}>{item.category||'Geral'}{recurring?' · Recorrente':''}</Text>
    </TouchableOpacity>
    <TouchableOpacity style={[s.completeButton,completed&&s.reopenButton]} onPress={()=>onToggleDate(item.id,entry.id,occurrenceDate,!completed)}>
      <Text style={[s.completeText,completed&&s.reopenText]}>{completed?'Reabrir':'Concluir'}</Text>
    </TouchableOpacity>
  </View>;
}

export default function CalendarScreen({items,month,onMonthChange,onAdd,onOpenItem,onToggleDate,onCreateReminder}) {
  const [selectedDate,setSelectedDate]=useState(()=>{const n=new Date();return isoDate(n.getFullYear(),n.getMonth()+1,n.getDate());});
  const [view,setView]=useState('month'), [typeFilter,setTypeFilter]=useState('all'), [statusFilter,setStatusFilter]=useState('pending');
  const [detailEvent,setDetailEvent]=useState(null), [quickVisible,setQuickVisible]=useState(false);
  const [quickTitle,setQuickTitle]=useState(''), [quickDate,setQuickDate]=useState(formatDateForInput(selectedDate)), [quickType,setQuickType]=useState(DATE_TYPES.APPOINTMENT);
  const [quickReminder,setQuickReminder]=useState(true), [quickTime,setQuickTime]=useState('09:00'), [quickNotes,setQuickNotes]=useState('');
  const today=isoDate(new Date().getFullYear(),new Date().getMonth()+1,new Date().getDate());
  const y=month.getFullYear(), m=month.getMonth(), monthStart=isoDate(y,m+1,1), monthEnd=isoDate(y,m+1,new Date(y,m+1,0).getDate());
  const weekDate=dateFromISO(selectedDate); weekDate.setDate(weekDate.getDate()-weekDate.getDay());
  const weekStart=isoDate(weekDate.getFullYear(),weekDate.getMonth()+1,weekDate.getDate()), weekEnd=shiftDate(weekStart,6);
  const rangeStart=view==='month'?monthStart:view==='day'?selectedDate:view==='week'?weekStart:today;
  const rangeEnd=view==='month'?monthEnd:view==='day'?selectedDate:view==='week'?weekEnd:shiftDate(today,90);
  const events=useMemo(()=>getCalendarEvents(items,rangeStart,rangeEnd),[items,rangeStart,rangeEnd]);
  const filtered=useMemo(()=>events.filter(e=>(typeFilter==='all'||e.entry.type===typeFilter)&&(statusFilter==='all'||(statusFilter==='pending'?!e.completed:e.completed))),[events,typeFilter,statusFilter]);
  const byDate=useMemo(()=>{const g={};filtered.forEach(e=>(g[e.occurrenceDate]??=[]).push(e));return g;},[filtered]);
  const first=new Date(y,m,1).getDay(), count=new Date(y,m+1,0).getDate();
  const cells=[...Array(first).fill(null),...Array(count).fill(0).map((_,i)=>i+1)]; while(cells.length%7)cells.push(null);
  const selectedEvents=byDate[selectedDate]||[];
  const changeMonth=next=>{onMonthChange(next);setSelectedDate(isoDate(next.getFullYear(),next.getMonth()+1,1));};
  const moveSelection=amount=>{const next=shiftDate(selectedDate,amount);setSelectedDate(next);const d=dateFromISO(next);if(d.getMonth()!==month.getMonth()||d.getFullYear()!==month.getFullYear())onMonthChange(new Date(d.getFullYear(),d.getMonth(),1));};
  const movePeriod=dir=>view==='month'?changeMonth(new Date(y,m+dir,1)):moveSelection(dir*(view==='week'?7:1));
  const periodTitle=view==='month'?month.toLocaleDateString('pt-BR',{month:'long',year:'numeric'}):view==='week'?formatDate(weekStart)+' – '+formatDate(weekEnd):view==='day'?formatDate(selectedDate,{weekday:'long',day:'numeric',month:'long'}):'Próximos 90 dias';
  const openQuickReminder=()=>{setQuickTitle('');setQuickDate(formatDateForInput(selectedDate||today));setQuickType(DATE_TYPES.APPOINTMENT);setQuickReminder(true);setQuickTime('09:00');setQuickNotes('');setQuickVisible(true);};
  const saveQuickReminder=async()=>{const parsedDate=parseDateInput(quickDate);if(!parsedDate){Alert.alert('Data inválida','Informe uma data válida no formato DD/MM/AAAA, por exemplo 31/12/2026.');return;}const saved=await onCreateReminder({title:quickTitle,date:parsedDate,type:quickType,time:quickTime,reminderEnabled:quickReminder,notes:quickNotes});if(saved){setQuickVisible(false);setView('day');setSelectedDate(parsedDate);const d=dateFromISO(parsedDate);if(d.getMonth()!==month.getMonth()||d.getFullYear()!==month.getFullYear())onMonthChange(new Date(d.getFullYear(),d.getMonth(),1));}};
  const openEventDetail=event=>setDetailEvent(event);

  return <>
  <ScrollView contentContainerStyle={s.content}>
    <Header title="Calendário" sub="Sua agenda inteligente em um só lugar." onAdd={onAdd}/>
    <TouchableOpacity style={s.quickAddButton} onPress={openQuickReminder}><Text style={s.quickAddPlus}>＋</Text><View style={{flex:1}}><Text style={s.quickAddTitle}>Criar lembrete</Text><Text style={s.quickAddSub}>Adicione um compromisso direto à agenda</Text></View><Text style={s.quickAddArrow}>›</Text></TouchableOpacity>
    <View style={s.viewTabs}>{VIEWS.map(v=><TouchableOpacity key={v.id} onPress={()=>setView(v.id)} style={[s.viewTab,view===v.id&&s.viewTabActive]}><Text style={[s.viewTabText,view===v.id&&s.viewTabTextActive]}>{v.label}</Text></TouchableOpacity>)}</View>
    <View style={s.periodHead}>
      {view!=='upcoming'?<TouchableOpacity onPress={()=>movePeriod(-1)}><Text style={s.monthArrow}>‹</Text></TouchableOpacity>:<View style={s.arrowSpacer}/>}
      <Text style={s.monthTitle}>{periodTitle}</Text>
      {view!=='upcoming'?<TouchableOpacity onPress={()=>movePeriod(1)}><Text style={s.monthArrow}>›</Text></TouchableOpacity>:<View style={s.arrowSpacer}/>}
    </View>
    {view==='month'?<>
      <View style={s.calendarGrid}>
        {['D','S','T','Q','Q','S','S'].map((d,i)=><Text key={i} style={s.weekDay}>{d}</Text>)}
        {cells.map((day,i)=>{if(!day)return <View key={'blank'+i} style={s.dayCell}/>;const key=isoDate(y,m+1,day),list=byDate[key]||[],active=selectedDate===key;return <TouchableOpacity key={key} style={s.dayCell} onPress={()=>{setSelectedDate(key);setView('day');}}>
          <View style={[s.dayBubble,list.length>0&&s.dayMarked,active&&s.daySelected]}><Text style={[s.dayText,list.length>0&&s.dayTextMarked,active&&s.dayTextSelected]}>{day}</Text></View>
          <View style={s.dots}>{list.slice(0,3).map((e,j)=><View key={e.item.id+e.entry.id+j} style={[s.dot,{backgroundColor:TYPE_COLORS[e.entry.type]||PURPLE}]}/>)}</View>
        </TouchableOpacity>;})}
      </View>
      <View style={s.legend}>{Object.values(DATE_TYPES).map(t=><View key={t} style={s.legendItem}><View style={[s.legendDot,{backgroundColor:TYPE_COLORS[t]}]}/><Text style={s.legendText}>{DATE_TYPE_LABELS[t]}</Text></View>)}</View>
    </>:null}
    {view==='day'?<View style={s.daySummary}><Text style={s.daySummaryNumber}>{selectedEvents.length}</Text><Text style={s.daySummaryText}>{selectedEvents.length===1?'evento nesta data':'eventos nesta data'}</Text><TouchableOpacity onPress={()=>setSelectedDate(today)}><Text style={s.todayLink}>Ir para hoje</Text></TouchableOpacity></View>:null}
    {view==='week'?<View style={s.weekStrip}>{Array.from({length:7},(_,i)=>{const key=shiftDate(weekStart,i),d=dateFromISO(key),active=key===selectedDate;return <TouchableOpacity key={key} style={[s.weekDayCell,active&&s.weekDayCellActive]} onPress={()=>setSelectedDate(key)}><Text style={[s.weekDayLabel,active&&s.weekDayLabelActive]}>{d.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','')}</Text><Text style={[s.weekDayNumber,active&&s.weekDayLabelActive]}>{d.getDate()}</Text><View style={[s.weekDayDot,(byDate[key]||[]).length>0&&s.weekDayDotActive]}/></TouchableOpacity>;})}</View>:null}
    <Text style={s.sectionTitle}>{view==='upcoming'?'Próximos compromissos ('+filtered.length+')':view==='month'?'Eventos de '+formatDate(selectedDate):view==='week'?'Agenda de '+formatDate(selectedDate):'Agenda do dia'}</Text>
    {view==='upcoming'?(filtered.length?filtered.slice(0,50).map(e=><View key={e.item.id+'-'+e.entry.id+'-'+e.occurrenceDate}><Text style={s.upcomingDate}>{formatDate(e.occurrenceDate,{weekday:'long',day:'numeric',month:'long'})}</Text><EventCard event={e} onOpenEvent={openEventDetail} onToggleDate={onToggleDate}/></View>):<Text style={s.emptyText}>Nenhum compromisso encontrado para os filtros selecionados.</Text>)
    :(selectedEvents.length?selectedEvents.map(e=><EventCard key={e.item.id+'-'+e.entry.id+'-'+e.occurrenceDate} event={e} onOpenEvent={openEventDetail} onToggleDate={onToggleDate}/>):<Text style={s.emptyText}>Nenhum evento para os filtros selecionados nesta data.</Text>)}
    <Text style={s.sectionTitle}>Filtros</Text>
    <Text style={s.filterLabel}>Tipo de data</Text>
    <View style={s.filterRow}><TouchableOpacity style={[s.filterChip,typeFilter==='all'&&s.filterChipActive]} onPress={()=>setTypeFilter('all')}><Text style={[s.filterText,typeFilter==='all'&&s.filterTextActive]}>Todos</Text></TouchableOpacity>{Object.values(DATE_TYPES).map(t=><TouchableOpacity key={t} style={[s.filterChip,typeFilter===t&&s.filterChipActive]} onPress={()=>setTypeFilter(t)}><Text style={[s.filterText,typeFilter===t&&s.filterTextActive]}>{DATE_TYPE_LABELS[t]}</Text></TouchableOpacity>)}</View>
    <Text style={s.filterLabel}>Situação</Text>
    <View style={s.filterRow}>{STATUSES.map(v=><TouchableOpacity key={v.id} style={[s.filterChip,statusFilter===v.id&&s.filterChipActive]} onPress={()=>setStatusFilter(v.id)}><Text style={[s.filterText,statusFilter===v.id&&s.filterTextActive]}>{v.label}</Text></TouchableOpacity>)}</View>
    <TouchableOpacity style={s.clearFilters} onPress={()=>{setTypeFilter('all');setStatusFilter('all');}}><Text style={s.clearFiltersText}>Limpar filtros</Text></TouchableOpacity>
  </ScrollView>

  <Modal visible={Boolean(detailEvent)} animationType="slide" transparent onRequestClose={()=>setDetailEvent(null)}>
    <View style={s.modalBackdrop}><View style={s.detailSheet}>
      <View style={s.modalHandle}/>
      <Text style={s.modalEyebrow}>DETALHES DO EVENTO</Text>
      <Text style={s.detailTitle}>{detailEvent?.item.name}</Text>
      <View style={[s.detailTypePill,{backgroundColor:(TYPE_COLORS[detailEvent?.entry.type]||PURPLE)+'18'}]}><View style={[s.legendDot,{backgroundColor:TYPE_COLORS[detailEvent?.entry.type]||PURPLE}]}/><Text style={[s.detailTypeText,{color:TYPE_COLORS[detailEvent?.entry.type]||PURPLE}]}>{DATE_TYPE_LABELS[detailEvent?.entry.type]||detailEvent?.entry.label||'Data'}</Text></View>
      <View style={s.detailRow}><Text style={s.detailLabel}>Data</Text><Text style={s.detailValue}>{detailEvent?formatDate(detailEvent.occurrenceDate):''}</Text></View>
      <View style={s.detailRow}><Text style={s.detailLabel}>Categoria</Text><Text style={s.detailValue}>{detailEvent?.item.category||'Geral'}</Text></View>
      <View style={s.detailRow}><Text style={s.detailLabel}>Repetição</Text><Text style={s.detailValue}>{detailEvent?.entry.recurrence?.frequency?RECURRENCE_LABELS[detailEvent.entry.recurrence.frequency]||'Ativa':'Não se repete'}</Text></View>
      <View style={s.detailRow}><Text style={s.detailLabel}>Notificação</Text><Text style={s.detailValue}>{detailEvent?.entry.reminder?.enabled?'Ativada · '+(detailEvent.entry.reminder.time||'09:00'):'Desativada'}</Text></View>
      {detailEvent?.item.notes?<Text style={s.detailNotes}>{detailEvent.item.notes}</Text>:null}
      <TouchableOpacity style={s.primaryAction} onPress={()=>{const item=detailEvent?.item;setDetailEvent(null);if(item)onOpenItem(item);}}><Text style={s.primaryActionText}>Editar item completo</Text></TouchableOpacity>
      <TouchableOpacity style={s.secondaryAction} onPress={()=>{if(detailEvent){onToggleDate(detailEvent.item.id,detailEvent.entry.id,detailEvent.occurrenceDate,!detailEvent.completed);setDetailEvent(null);}}}><Text style={s.secondaryActionText}>{detailEvent?.completed?'Reabrir ocorrência':'Concluir ocorrência'}</Text></TouchableOpacity>
      <TouchableOpacity style={s.closeAction} onPress={()=>setDetailEvent(null)}><Text style={s.closeActionText}>Fechar</Text></TouchableOpacity>
    </View></View>
  </Modal>

  <Modal visible={quickVisible} animationType="slide" onRequestClose={()=>setQuickVisible(false)}>
    <View style={s.quickModal}>
      <View style={s.quickHeader}><TouchableOpacity onPress={()=>setQuickVisible(false)}><Text style={s.cancelText}>Cancelar</Text></TouchableOpacity><Text style={s.quickModalTitle}>Novo lembrete</Text><TouchableOpacity onPress={saveQuickReminder}><Text style={s.saveText}>Salvar</Text></TouchableOpacity></View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.quickForm}>
        <Text style={s.inputLabel}>Nome do compromisso *</Text><TextInput style={s.textInput} value={quickTitle} onChangeText={setQuickTitle} placeholder="Ex.: Consulta médica" placeholderTextColor="#A89EAF" returnKeyType="done"/>
        <Text style={s.inputLabel}>Data (DD/MM/AAAA)</Text><TextInput style={s.textInput} value={quickDate} onChangeText={value=>setQuickDate(formatDateTyping(value))} placeholder="DD/MM/AAAA" placeholderTextColor="#A89EAF" keyboardType="number-pad" maxLength={10}/>
        <Text style={s.inputLabel}>Tipo</Text><View style={s.typeChoices}>{Object.values(DATE_TYPES).map(t=><TouchableOpacity key={t} style={[s.typeChoice,quickType===t&&s.typeChoiceActive]} onPress={()=>setQuickType(t)}><Text style={[s.typeChoiceText,quickType===t&&s.typeChoiceTextActive]}>{DATE_TYPE_LABELS[t]}</Text></TouchableOpacity>)}</View>
        <View style={s.switchRow}><View style={{flex:1}}><Text style={s.inputLabel}>Notificação no aparelho</Text><Text style={s.helperText}>Receba um aviso no dia do compromisso.</Text></View><Switch value={quickReminder} onValueChange={setQuickReminder} trackColor={{false:'#D8D1DE',true:'#CBB4E0'}} thumbColor={quickReminder?PURPLE:'#F8F6FA'}/></View>
        {quickReminder?<><Text style={s.inputLabel}>Horário do aviso</Text><TextInput style={s.textInput} value={quickTime} onChangeText={value=>setQuickTime(formatTimeTyping(value))} placeholder="HH:MM" placeholderTextColor="#A89E9F" keyboardType="number-pad" maxLength={5}/></>:null}
        <Text style={s.inputLabel}>Observações (opcional)</Text><TextInput style={[s.textInput,s.notesInput]} value={quickNotes} onChangeText={setQuickNotes} placeholder="Detalhes adicionais..." placeholderTextColor="#A89EAF" multiline/>
        <Text style={s.helperText}>O lembrete será salvo na organização atualmente selecionada.</Text>
        <TouchableOpacity style={s.saveReminderButton} onPress={saveQuickReminder}><Text style={s.saveReminderButtonText}>Salvar lembrete</Text></TouchableOpacity>
      </ScrollView>
    </View>
  </Modal>
  </>;
}

const s=StyleSheet.create({
 content:{padding:20,paddingBottom:30},viewTabs:{flexDirection:'row',backgroundColor:'#F0EAF4',borderRadius:13,padding:4,marginBottom:12},viewTab:{flex:1,alignItems:'center',paddingVertical:9,borderRadius:10},viewTabActive:{backgroundColor:'white'},viewTabText:{fontSize:10,color:'#716879',fontWeight:'700'},viewTabTextActive:{color:PURPLE,fontWeight:'900'},
 quickAddButton:{flexDirection:'row',alignItems:'center',backgroundColor:'white',borderWidth:1,borderColor:'#EEE7F2',borderRadius:14,padding:12,marginBottom:13},quickAddPlus:{fontSize:23,color:PURPLE,marginRight:11},quickAddTitle:{fontSize:12,fontWeight:'900',color:'#251B2D'},quickAddSub:{fontSize:10,color:'#716879',marginTop:3},quickAddArrow:{fontSize:23,color:'#A89EAF',paddingHorizontal:5},
 periodHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:10,backgroundColor:'white',borderRadius:14},monthArrow:{fontSize:27,color:PURPLE,paddingHorizontal:10},monthTitle:{fontSize:13,fontWeight:'800',color:'#251B2D',textTransform:'capitalize',textAlign:'center',flex:1},arrowSpacer:{width:27},
 calendarGrid:{backgroundColor:'white',borderRadius:16,padding:10,marginTop:10,flexDirection:'row',flexWrap:'wrap'},weekDay:{width:'14.2857%',textAlign:'center',fontSize:10,color:'#9A8FA2',paddingVertical:9},dayCell:{width:'14.2857%',height:51,alignItems:'center',justifyContent:'flex-start',paddingTop:3},dayBubble:{width:30,height:30,alignItems:'center',justifyContent:'center',borderRadius:15},dayMarked:{backgroundColor:SOFT},daySelected:{backgroundColor:PURPLE},dayText:{fontSize:11,color:'#51465B'},dayTextMarked:{color:PURPLE,fontWeight:'900'},dayTextSelected:{color:'white'},dots:{height:7,flexDirection:'row',gap:2,marginTop:1},dot:{width:4,height:4,borderRadius:2},
 legend:{flexDirection:'row',flexWrap:'wrap',gap:10,marginTop:12,paddingHorizontal:3},legendItem:{flexDirection:'row',alignItems:'center',gap:5},legendDot:{width:8,height:8,borderRadius:4},legendText:{fontSize:9,color:'#716879'},
 daySummary:{flexDirection:'row',alignItems:'center',backgroundColor:'white',borderRadius:14,padding:14,marginTop:10},daySummaryNumber:{fontSize:25,color:PURPLE,fontWeight:'900',marginRight:9},daySummaryText:{flex:1,fontSize:11,color:'#716879'},todayLink:{fontSize:10,color:PURPLE,fontWeight:'800'},weekStrip:{flexDirection:'row',backgroundColor:'white',borderRadius:14,padding:7,marginTop:10},weekDayCell:{flex:1,alignItems:'center',paddingVertical:9,borderRadius:10},weekDayCellActive:{backgroundColor:SOFT},weekDayLabel:{fontSize:9,color:'#716879',textTransform:'capitalize'},weekDayNumber:{fontSize:13,color:'#251B2D',fontWeight:'800',marginTop:5},weekDayLabelActive:{color:PURPLE,fontWeight:'900'},weekDayDot:{width:4,height:4,borderRadius:2,marginTop:5},weekDayDotActive:{backgroundColor:PURPLE},
 sectionTitle:{fontSize:16,fontWeight:'800',color:'#251B2D',marginTop:18,marginBottom:10},eventCard:{flexDirection:'row',alignItems:'center',backgroundColor:'white',borderRadius:14,marginBottom:8,overflow:'hidden',borderWidth:1,borderColor:'#F0EAF4'},eventCompleted:{opacity:0.52},eventStripe:{width:4,alignSelf:'stretch'},eventMain:{flex:1,padding:12},eventType:{fontSize:9,fontWeight:'900',textTransform:'uppercase',letterSpacing:0.5},eventName:{fontSize:13,fontWeight:'800',color:'#251B2D',marginTop:3},mutedText:{textDecorationLine:'line-through'},eventMeta:{fontSize:10,color:'#716879',marginTop:3},completeButton:{paddingHorizontal:10,paddingVertical:8,marginRight:9,borderRadius:9,backgroundColor:SOFT},completeText:{fontSize:10,fontWeight:'800',color:PURPLE},reopenButton:{backgroundColor:'#F3F0F5'},reopenText:{color:'#716879'},emptyText:{fontSize:11,color:'#716879',textAlign:'center',lineHeight:17,padding:18,backgroundColor:'white',borderRadius:14},upcomingDate:{fontSize:11,color:PURPLE,fontWeight:'800',textTransform:'capitalize',marginTop:7,marginBottom:5},
 filterLabel:{fontSize:10,color:'#716879',fontWeight:'800',marginBottom:7,marginTop:5},filterRow:{flexDirection:'row',flexWrap:'wrap',gap:7,marginBottom:10},filterChip:{paddingHorizontal:11,paddingVertical:8,borderRadius:20,backgroundColor:'white',borderWidth:1,borderColor:'#EEE7F2'},filterChipActive:{backgroundColor:SOFT,borderColor:'#D9C6E8'},filterText:{fontSize:10,color:'#716879',fontWeight:'700'},filterTextActive:{color:PURPLE,fontWeight:'900'},clearFilters:{alignSelf:'flex-start',paddingVertical:7},clearFiltersText:{fontSize:10,color:PURPLE,fontWeight:'800'},
 modalBackdrop:{flex:1,backgroundColor:'rgba(31,20,39,0.38)',justifyContent:'flex-end'},detailSheet:{backgroundColor:'#FBF8FD',borderTopLeftRadius:24,borderTopRightRadius:24,padding:22,paddingBottom:30},modalHandle:{width:38,height:4,borderRadius:3,backgroundColor:'#D8CFDF',alignSelf:'center',marginBottom:18},modalEyebrow:{fontSize:9,fontWeight:'900',letterSpacing:1.3,color:'#8B7F93'},detailTitle:{fontSize:22,fontWeight:'900',color:'#251B2D',marginTop:7,marginBottom:12},detailTypePill:{alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:7,borderRadius:20,paddingHorizontal:11,paddingVertical:7,marginBottom:15},detailTypeText:{fontSize:10,fontWeight:'900'},detailRow:{flexDirection:'row',justifyContent:'space-between',paddingVertical:10,borderBottomWidth:1,borderBottomColor:'#EEE7F2'},detailLabel:{fontSize:11,color:'#716879'},detailValue:{fontSize:11,color:'#251B2D',fontWeight:'800'},detailNotes:{fontSize:11,color:'#51465B',lineHeight:17,backgroundColor:'white',borderRadius:12,padding:12,marginTop:12},primaryAction:{backgroundColor:PURPLE,borderRadius:12,padding:14,alignItems:'center',marginTop:18},primaryActionText:{fontSize:12,color:'white',fontWeight:'900'},secondaryAction:{backgroundColor:SOFT,borderRadius:12,padding:13,alignItems:'center',marginTop:9},secondaryActionText:{fontSize:11,color:PURPLE,fontWeight:'900'},closeAction:{alignItems:'center',padding:12,marginTop:2},closeActionText:{fontSize:11,color:'#716879',fontWeight:'700'},
 quickModal:{flex:1,backgroundColor:'#FBF8FD',paddingTop:50},quickHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingHorizontal:20,paddingBottom:17,borderBottomWidth:1,borderBottomColor:'#EEE7F2'},cancelText:{fontSize:12,color:'#716879'},quickModalTitle:{fontSize:15,fontWeight:'900',color:'#251B2D'},saveText:{fontSize:12,color:PURPLE,fontWeight:'900'},quickForm:{padding:20,paddingBottom:45},inputLabel:{fontSize:11,fontWeight:'900',color:'#51465B',marginBottom:7,marginTop:13},textInput:{backgroundColor:'white',borderWidth:1,borderColor:'#E8DFEF',borderRadius:12,padding:13,fontSize:13,color:'#251B2D'},typeChoices:{flexDirection:'row',flexWrap:'wrap',gap:7},typeChoice:{paddingHorizontal:11,paddingVertical:9,borderRadius:10,backgroundColor:'white',borderWidth:1,borderColor:'#E8DFEF'},typeChoiceActive:{backgroundColor:SOFT,borderColor:PURPLE},typeChoiceText:{fontSize:10,color:'#716879',fontWeight:'700'},typeChoiceTextActive:{color:PURPLE,fontWeight:'900'},switchRow:{flexDirection:'row',alignItems:'center',marginTop:16,backgroundColor:'white',borderRadius:12,padding:12},helperText:{fontSize:10,color:'#8B7F93',lineHeight:15},notesInput:{minHeight:82,textAlignVertical:'top'},saveReminderButton:{backgroundColor:PURPLE,borderRadius:13,padding:15,alignItems:'center',marginTop:22},saveReminderButtonText:{fontSize:12,color:'white',fontWeight:'900'}
});
