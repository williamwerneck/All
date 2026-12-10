import React, { useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ScrollView, View, Text, TouchableOpacity, TextInput, StyleSheet, Image, Modal, Switch } from 'react-native';
import { PURPLE, LILAC, SOFT } from '../theme/colors';
import { getItemDateEntries, DATE_TYPE_LABELS } from '../domain/dateEntry';
import { formatDateForInput } from '../domain/dateFormat';

const isoToday = () => { const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const dateLabel = value => formatDateForInput(value);
const HOME_LAYOUT_KEY='@all/home-layout/v1';
const DEFAULT_SECTIONS=['summary','upcoming','recent','alerts','shortcuts','stock'];
const SECTIONS = [
  {id:'summary',label:'Resumo de vencimentos'},
  {id:'stock',label:'Resumo do estoque'},
  {id:'upcoming',label:'Próximos vencimentos'},
  {id:'recent',label:'Adicionados recentemente'},
  {id:'alerts',label:'Alertas prioritários'},
  {id:'shortcuts',label:'Atalhos rápidos'},
];

export default function HomeScreen({ items, onAdd, onOpenItem, onNavigate, onGlobalSearch }) {
  const [query,setQuery]=useState('');
  const [customize,setCustomize]=useState(false);
  const [visible,setVisible]=useState(DEFAULT_SECTIONS);
  const [layoutLoaded,setLayoutLoaded]=useState(false);
  useEffect(()=>{AsyncStorage.getItem(HOME_LAYOUT_KEY).then(raw=>{if(raw){const saved=JSON.parse(raw);if(Array.isArray(saved))setVisible(saved.filter(id=>SECTIONS.some(section=>section.id===id)));}}).catch(()=>{}).finally(()=>setLayoutLoaded(true));},[]);
  useEffect(()=>{if(layoutLoaded)AsyncStorage.setItem(HOME_LAYOUT_KEY,JSON.stringify(visible)).catch(()=>{});},[visible,layoutLoaded]);
  const today=isoToday();
  const entries=useMemo(()=>items.flatMap(item=>getItemDateEntries(item).filter(entry=>entry.date).map(entry=>({item,entry}))),[items]);
  const pending=entries.filter(({entry})=>!entry.completed && !(entry.completedDates||[]).includes(entry.date));
  const overdue=pending.filter(({entry})=>entry.date<today);
  const dueSoon=pending.filter(({entry})=>entry.date>=today && entry.date<=(()=>{const d=new Date();d.setDate(d.getDate()+7);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');})());
  const recent=useMemo(()=>items.slice().sort((a,b)=>{const ta=Number(String(a.id||'').split('-')[0])||0,tb=Number(String(b.id||'').split('-')[0])||0;return tb-ta;}).slice(0,4),[items]);
  const upcomingItems=useMemo(()=>items.filter(item=>getItemDateEntries(item).some(entry=>entry.date>=today)).sort((a,b)=>{const next=item=>getItemDateEntries(item).map(entry=>entry.date).filter(date=>date>=today).sort()[0]||'9999-99-99';return next(a).localeCompare(next(b));}),[items,today]);
  const lowStock=items.filter(item=>item.minimumQuantity!==undefined && Number(item.quantity||0)<=Number(item.minimumQuantity));
  const priority=[...overdue,...dueSoon].slice(0,4);
  const greeting=(()=>{const h=new Date().getHours();return h<12?'Bom dia':h<18?'Boa tarde':'Boa noite';})();
  const toggleSection=id=>setVisible(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);
  const submitSearch=()=>{onGlobalSearch(query.trim());};
  const section=(id)=>visible.includes(id);
  const openEntry=({item})=>onOpenItem(item);
  const itemRow=(item,sub)=> <TouchableOpacity key={item.id} style={s.itemRow} onPress={()=>onOpenItem(item)}>
    <View style={s.thumb}>{item.image?<Image source={{uri:item.image}} style={s.thumbImage}/>:<Text style={s.thumbGlyph}>▣</Text>}</View>
    <View style={{flex:1}}><Text style={s.itemName} numberOfLines={1}>{item.name}</Text><Text style={s.itemMeta}>{sub||item.category||'Geral'}</Text></View><Text style={s.chevron}>›</Text>
  </TouchableOpacity>;
  return <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <View style={s.topline}><View><Text style={s.brand}>ALL</Text><Text style={s.greeting}>{greeting}!</Text><Text style={s.subtitle}>Tudo organizado. Nada importante fica para trás.</Text></View><TouchableOpacity style={s.profile} onPress={()=>onNavigate('Mais')}><Text style={s.profileGlyph}>⚙</Text></TouchableOpacity></View>
    <View style={s.searchBox}><Text style={s.searchIcon}>⌕</Text><TextInput value={query} onChangeText={setQuery} onSubmitEditing={submitSearch} returnKeyType="search" placeholder="Buscar em todos os campos dos itens" placeholderTextColor="#9A8FA2" style={s.searchInput}/><TouchableOpacity onPress={submitSearch}><Text style={s.searchAction}>Buscar</Text></TouchableOpacity></View>
    <View style={s.titleRow}><View><Text style={s.pageTitle}>Seu espaço, em ordem.</Text><Text style={s.pageSub}>{items.length} {items.length===1?'item organizado':'itens organizados'}</Text></View><TouchableOpacity style={s.addButton} onPress={onAdd}><Text style={s.addPlus}>＋</Text></TouchableOpacity></View>
    {section('summary')&&(overdue.length>0||dueSoon.length>0)?<View style={s.summaryGrid}>
      {overdue.length>0?<View style={[s.summaryCard,s.overdueCard]}><Text style={s.summaryNumber}>{overdue.length}</Text><Text style={s.summaryLabel}>Vencidos</Text></View>:null}
      {dueSoon.length>0?<View style={[s.summaryCard,s.soonCard]}><Text style={s.summaryNumber}>{dueSoon.length}</Text><Text style={s.summaryLabel}>Vencem em 7 dias</Text></View>:null}
    </View>:null}
    {section('stock')&&lowStock.length>0?<TouchableOpacity style={s.stockCard} onPress={()=>onNavigate('Itens')}><View><Text style={s.cardEyebrow}>ESTOQUE EM ATENÇÃO</Text><Text style={s.stockTitle}>{lowStock.length} {lowStock.length===1?'item precisa':'itens precisam'} de reposição</Text></View><Text style={s.chevron}>›</Text></TouchableOpacity>:null}
    {section('alerts')&&priority.length>0?<View style={s.section}><Text style={s.sectionTitle}>Alertas prioritários</Text>{priority.map((event,i)=><TouchableOpacity key={event.item.id+event.entry.id+i} style={s.alertRow} onPress={()=>openEntry(event)}><View style={[s.alertDot,{backgroundColor:event.entry.date<today?'#D94B58':'#D18A36'}]}/><View style={{flex:1}}><Text style={s.itemName}>{event.item.name}</Text><Text style={s.itemMeta}>{event.entry.date<today?'Data vencida':'Vence em breve'} · {DATE_TYPE_LABELS[event.entry.type]||'Data'}</Text></View><Text style={s.alertDate}>{dateLabel(event.entry.date)}</Text></TouchableOpacity>)}</View>:null}
    {section('upcoming')&&upcomingItems.length>0?<View style={s.section}><View style={s.sectionHeading}><Text style={s.sectionTitle}>Próximos vencimentos</Text><TouchableOpacity onPress={()=>onNavigate('Calendário')}><Text style={s.seeAll}>Ver calendário</Text></TouchableOpacity></View>{upcomingItems.slice(0,4).map(item=>itemRow(item,(()=>{const e=getItemDateEntries(item).find(x=>x.date);return e?(DATE_TYPE_LABELS[e.type]||'Data')+' · '+dateLabel(e.date):item.category;})()))}</View>:null}
    {section('recent')&&recent.length>0?<View style={s.section}><View style={s.sectionHeading}><Text style={s.sectionTitle}>Adicionados recentemente</Text><TouchableOpacity onPress={()=>onNavigate('Itens')}><Text style={s.seeAll}>Ver todos</Text></TouchableOpacity></View>{recent.map(item=>itemRow(item,item.category||'Geral'))}</View>:null}
    {section('shortcuts')?<View style={s.section}><View style={s.sectionHeading}><Text style={s.sectionTitle}>Acesso rápido</Text><TouchableOpacity onPress={()=>setCustomize(true)}><Text style={s.seeAll}>Personalizar</Text></TouchableOpacity></View><View style={s.shortcuts}>
      {[['Itens','▤'],['Calendário','▦'],['Relatórios','▥'],['Mais','•••']].map(([name,glyph])=><TouchableOpacity key={name} style={s.shortcut} onPress={()=>onNavigate(name)}><Text style={s.shortcutGlyph}>{glyph}</Text><Text style={s.shortcutLabel}>{name}</Text></TouchableOpacity>)}
    </View></View>:null}
    <Modal visible={customize} transparent animationType="fade" onRequestClose={()=>setCustomize(false)}><View style={s.modalBackdrop}><View style={s.modalCard}><Text style={s.modalTitle}>Personalizar início</Text><Text style={s.modalSub}>Escolha quais blocos deseja exibir na Home.</Text>{SECTIONS.map(row=><View key={row.id} style={s.switchRow}><Text style={s.switchLabel}>{row.label}</Text><Switch value={visible.includes(row.id)} onValueChange={()=>toggleSection(row.id)} trackColor={{true:PURPLE,false:'#D9D2DE'}} thumbColor="#FFFFFF"/></View>)}<TouchableOpacity style={s.doneButton} onPress={()=>setCustomize(false)}><Text style={s.doneText}>Concluir</Text></TouchableOpacity></View></View></Modal>
  </ScrollView>;
}

const s=StyleSheet.create({
 content:{paddingHorizontal:20,paddingTop:12,paddingBottom:38,backgroundColor:'#FBF8FD'},
 topline:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:15},brand:{fontSize:13,fontWeight:'900',letterSpacing:3,color:PURPLE},greeting:{fontSize:25,fontWeight:'900',color:'#251B2D',marginTop:5},subtitle:{fontSize:11,color:'#82788A',marginTop:4},profile:{width:42,height:42,borderRadius:21,backgroundColor:'#F0E5F8',alignItems:'center',justifyContent:'center'},profileGlyph:{fontSize:20,color:PURPLE},
 orgPill:{backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#EEE7F2',borderRadius:14,paddingHorizontal:13,paddingVertical:10,marginBottom:12},orgDot:{position:'absolute',left:13,top:15,width:7,height:7,borderRadius:4,backgroundColor:PURPLE},orgLabel:{fontSize:8,letterSpacing:1,fontWeight:'800',color:'#9A8FA2',marginLeft:14},orgName:{fontSize:12,fontWeight:'800',color:'#251B2D',marginLeft:14,marginTop:3},orgChevron:{position:'absolute',right:14,top:16,color:PURPLE,fontSize:18},
 searchBox:{height:47,backgroundColor:'#FFFFFF',borderRadius:14,borderWidth:1,borderColor:'#EEE7F2',flexDirection:'row',alignItems:'center',paddingHorizontal:12,marginBottom:20},searchIcon:{fontSize:22,color:LILAC,marginRight:8},searchInput:{flex:1,fontSize:12,color:'#251B2D',paddingVertical:0},searchAction:{fontSize:11,color:PURPLE,fontWeight:'800',paddingLeft:8},
 titleRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:14},pageTitle:{fontSize:19,fontWeight:'900',color:'#251B2D'},pageSub:{fontSize:11,color:'#82788A',marginTop:4},addButton:{width:46,height:46,borderRadius:23,backgroundColor:PURPLE,alignItems:'center',justifyContent:'center',elevation:3},addPlus:{fontSize:28,color:'#FFFFFF',marginTop:-3},
 summaryGrid:{flexDirection:'row',gap:10,marginBottom:13},summaryCard:{flex:1,borderRadius:16,padding:15},overdueCard:{backgroundColor:'#FCEDEF'},soonCard:{backgroundColor:'#FFF4E5'},summaryNumber:{fontSize:27,fontWeight:'900',color:'#251B2D'},summaryLabel:{fontSize:11,color:'#62566A',fontWeight:'700',marginTop:3},
 stockCard:{backgroundColor:'#FFFFFF',borderRadius:15,borderWidth:1,borderColor:'#EEE7F2',padding:15,marginBottom:12,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},cardEyebrow:{fontSize:8,letterSpacing:1,color:'#D18A36',fontWeight:'900'},stockTitle:{fontSize:13,fontWeight:'800',color:'#251B2D',marginTop:5},
 section:{marginTop:14},sectionHeading:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:9},sectionTitle:{fontSize:15,fontWeight:'900',color:'#251B2D',marginBottom:9},seeAll:{fontSize:10,color:PURPLE,fontWeight:'800'},itemRow:{flexDirection:'row',alignItems:'center',backgroundColor:'#FFFFFF',borderRadius:14,padding:10,marginBottom:8,borderWidth:1,borderColor:'#F0EAF4'},thumb:{width:42,height:42,borderRadius:12,backgroundColor:SOFT,alignItems:'center',justifyContent:'center',overflow:'hidden',marginRight:11},thumbImage:{width:42,height:42},thumbGlyph:{fontSize:19,color:PURPLE},itemName:{fontSize:12,fontWeight:'800',color:'#251B2D'},itemMeta:{fontSize:10,color:'#82788A',marginTop:3},chevron:{fontSize:22,color:'#B9AFC1',paddingHorizontal:5},
 alertRow:{flexDirection:'row',alignItems:'center',backgroundColor:'#FFFFFF',padding:12,borderRadius:13,marginBottom:7,borderWidth:1,borderColor:'#F0EAF4'},alertDot:{width:8,height:8,borderRadius:4,marginRight:10},alertDate:{fontSize:10,color:'#716879',fontWeight:'700'},shortcuts:{flexDirection:'row',gap:9},shortcut:{flex:1,backgroundColor:'#FFFFFF',borderRadius:14,paddingVertical:15,alignItems:'center',borderWidth:1,borderColor:'#F0EAF4'},shortcutGlyph:{fontSize:20,color:PURPLE},shortcutLabel:{fontSize:10,color:'#51465B',fontWeight:'800',marginTop:7},
 modalBackdrop:{flex:1,justifyContent:'center',padding:20,backgroundColor:'rgba(30,18,38,0.38)'},modalCard:{backgroundColor:'#FFFFFF',borderRadius:20,padding:19},modalTitle:{fontSize:18,fontWeight:'900',color:'#251B2D'},modalSub:{fontSize:11,color:'#82788A',marginTop:5,marginBottom:12},switchRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingVertical:7,borderBottomWidth:1,borderBottomColor:'#F2EDF5'},switchLabel:{fontSize:12,color:'#51465B',fontWeight:'700',flex:1},doneButton:{backgroundColor:PURPLE,padding:13,borderRadius:12,alignItems:'center',marginTop:15},doneText:{color:'#FFFFFF',fontSize:12,fontWeight:'900'}
});