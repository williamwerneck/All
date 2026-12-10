import React, { useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ScrollView, View, Text, TouchableOpacity, TextInput, StyleSheet, Image, Modal, Switch } from 'react-native';
import { PURPLE, DEEP, LILAC, SOFT } from '../theme/colors';
import { getItemDateEntries, DATE_TYPE_LABELS } from '../domain/dateEntry';
import { formatDateForInput, parseDateInput } from '../domain/dateFormat';
import OrganizationSwitcher from '../components/OrganizationSwitcher';

const isoToday = () => { const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const dateLabel = value => formatDateForInput(value);
const HOME_LAYOUT_KEY='@all/home-layout/v1';
const DEFAULT_SECTIONS=['summary','stock','upcoming','recent','alerts','shortcuts'];
const SECTIONS = [
  {id:'summary',label:'Resumo de vencimentos'},
  {id:'stock',label:'Resumo do estoque'},
  {id:'upcoming',label:'Próximos vencimentos'},
  {id:'recent',label:'Adicionados recentemente'},
  {id:'alerts',label:'Alertas prioritários'},
  {id:'shortcuts',label:'Atalhos rápidos'},
];

export default function HomeScreen({ items, organizations, activeOrganization, onSelectOrganization, onAdd, onOpenItem, onNavigate, onGlobalSearch }) {
  const [query,setQuery]=useState('');
  const [customize,setCustomize]=useState(false);
  const [visible,setVisible]=useState(DEFAULT_SECTIONS);
  const [layoutLoaded,setLayoutLoaded]=useState(false);
  useEffect(()=>{AsyncStorage.getItem(HOME_LAYOUT_KEY).then(raw=>{if(raw){const saved=JSON.parse(raw);if(Array.isArray(saved))setVisible(saved.filter(id=>SECTIONS.some(section=>section.id===id)));}}).catch(()=>{}).finally(()=>setLayoutLoaded(true));},[]);
  useEffect(()=>{if(layoutLoaded)AsyncStorage.setItem(HOME_LAYOUT_KEY,JSON.stringify(visible)).catch(()=>{});},[visible,layoutLoaded]);

  const today=isoToday();
  const horizon=useMemo(()=>{const d=new Date();d.setDate(d.getDate()+7);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');},[]);
  // Normalize every date before comparison: legacy records may still contain DD/MM/YYYY.
  const entries=useMemo(()=>items.flatMap(item=>getItemDateEntries(item).map(entry=>({
    item,
    entry,
    dateISO: parseDateInput(entry.date),
  })).filter(row=>row.dateISO)),[items]);
  const pending=entries.filter(({entry,dateISO})=>!entry.completed && !(entry.completedDates||[]).map(parseDateInput).includes(dateISO));
  const overdue=pending.filter(({dateISO})=>dateISO<today);
  const dueSoon=pending.filter(({dateISO})=>dateISO>=today && dateISO<=horizon);
  const upToDate=pending.filter(({dateISO})=>dateISO>horizon);
  const recent=useMemo(()=>items.slice().sort((a,b)=>{const ta=Number(String(a.id||'').split('-')[0])||0,tb=Number(String(b.id||'').split('-')[0])||0;return tb-ta;}).slice(0,4),[items]);
  const upcomingItems=useMemo(()=>items.filter(item=>getItemDateEntries(item).some(entry=>{const date=parseDateInput(entry.date);return date&&date>=today;})).sort((a,b)=>{const next=item=>getItemDateEntries(item).map(entry=>parseDateInput(entry.date)).filter(date=>date&&date>=today).sort()[0]||'9999-99-99';return next(a).localeCompare(next(b));}),[items,today]);
  const lowStock=items.filter(item=>item.minimumQuantity!==undefined && Number(item.quantity||0)<=Number(item.minimumQuantity));
  const priority=[...overdue,...dueSoon].slice(0,4);
  const greeting=(()=>{const h=new Date().getHours();return h<12?'Bom dia':h<18?'Boa tarde':'Boa noite';})();
  const toggleSection=id=>setVisible(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);
  const submitSearch=()=>{onGlobalSearch(query.trim());};
  const section=id=>visible.includes(id);
  const itemRow=(item,sub)=> <TouchableOpacity key={item.id} style={s.itemRow} onPress={()=>onOpenItem(item)} activeOpacity={0.78}>
    <View style={s.thumb}>{item.image?<Image source={{uri:item.image}} style={s.thumbImage}/>:<Text style={s.thumbGlyph}>▣</Text>}</View>
    <View style={{flex:1}}><Text style={s.itemName} numberOfLines={1}>{item.name}</Text><Text style={s.itemMeta}>{sub||item.category||'Geral'}</Text></View><Text style={s.chevron}>›</Text>
  </TouchableOpacity>;

  return <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <View style={s.hero}>
      <View style={s.heroTop}><View style={s.brandBlock}><Text style={s.brand}>ALL</Text><Text style={s.brandSlogan}>Organize sua vida</Text><Text style={s.greeting}>{greeting}</Text></View>
        <TouchableOpacity style={s.settings} onPress={()=>onNavigate('Mais')} accessibilityRole="button" accessibilityLabel="Configurações"><Text style={s.settingsGlyph}>⚙</Text></TouchableOpacity>
      </View>
      <OrganizationSwitcher compact organizations={organizations || []} activeOrganization={activeOrganization} onSelect={onSelectOrganization}/>
      <View style={s.searchBox}><Text style={s.searchIcon}>⌕</Text><TextInput value={query} onChangeText={setQuery} onSubmitEditing={submitSearch} returnKeyType="search" placeholder="Buscar em todos os campos dos itens" placeholderTextColor="#A99BB5" style={s.searchInput}/><TouchableOpacity onPress={submitSearch}><Text style={s.searchAction}>Buscar</Text></TouchableOpacity></View>
      <View style={s.heroBottom}><View><Text style={s.heroEyebrow}>SEU ESPAÇO, EM ORDEM</Text><Text style={s.heroCount}>{items.length}</Text><Text style={s.heroCountLabel}>{items.length===1?'item organizado':'itens organizados'}</Text></View>
        <TouchableOpacity style={s.addButton} onPress={onAdd} activeOpacity={0.82}><Text style={s.addPlus}>＋</Text><Text style={s.addLabel}>Novo item</Text></TouchableOpacity>
      </View>
    </View>

    {section('summary')?<View style={s.summaryWrap}><View style={s.summaryHeading}><Text style={s.sectionTitle}>Resumo de vencimentos</Text><Text style={s.summaryCaption}>Acompanhe o que precisa da sua atenção</Text></View>
      <View style={s.summaryGrid}>
        <View style={[s.summaryCard,s.overdueCard]}><View style={[s.statusIcon,{backgroundColor:'#FCE2E5'}]}><Text style={{color:'#C93648'}}>!</Text></View><Text style={[s.summaryNumber,{color:'#B92F42'}]}>{overdue.length}</Text><Text style={s.summaryLabel}>Vencidos</Text></View>
        <View style={[s.summaryCard,s.soonCard]}><View style={[s.statusIcon,{backgroundColor:'#FCECCF'}]}><Text style={{color:'#B97813'}}>◷</Text></View><Text style={[s.summaryNumber,{color:'#A9670C'}]}>{dueSoon.length}</Text><Text style={s.summaryLabel}>Vencem em 7 dias</Text></View>
        <View style={[s.summaryCard,s.goodCard]}><View style={[s.statusIcon,{backgroundColor:'#DDF2E5'}]}><Text style={{color:'#23834A'}}>✓</Text></View><Text style={[s.summaryNumber,{color:'#237A45'}]}>{upToDate.length}</Text><Text style={s.summaryLabel}>Em dia</Text></View>
      </View>
    </View>:null}

    {section('alerts')&&priority.length>0?<View style={s.section}><View style={s.sectionHeading}><Text style={s.sectionTitle}>Alertas prioritários</Text><TouchableOpacity onPress={()=>onNavigate('Calendário')}><Text style={s.seeAll}>Ver calendário</Text></TouchableOpacity></View>{priority.map((event,i)=><TouchableOpacity key={event.item.id+event.entry.id+i} style={s.alertRow} onPress={()=>onOpenItem(event.item)}><View style={[s.alertDot,{backgroundColor:event.dateISO<today?'#D94B58':'#D18A36'}]}/><View style={{flex:1}}><Text style={s.itemName}>{event.item.name}</Text><Text style={s.itemMeta}>{event.dateISO<today?'Data vencida':'Vence em breve'} · {DATE_TYPE_LABELS[event.entry.type]||'Data'}</Text></View><Text style={s.alertDate}>{dateLabel(event.dateISO)}</Text></TouchableOpacity>)}</View>:null}
    {section('stock')&&lowStock.length>0?<TouchableOpacity style={s.stockCard} onPress={()=>onNavigate('Itens')}><View style={s.stockIcon}><Text style={{color:'#A9670C',fontSize:19}}>▤</Text></View><View style={{flex:1}}><Text style={s.cardEyebrow}>ESTOQUE EM ATENÇÃO</Text><Text style={s.stockTitle}>{lowStock.length} {lowStock.length===1?'item precisa':'itens precisam'} de reposição</Text></View><Text style={s.chevron}>›</Text></TouchableOpacity>:null}
    {section('upcoming')&&upcomingItems.length>0?<View style={s.section}><View style={s.sectionHeading}><Text style={s.sectionTitle}>Próximos vencimentos</Text><TouchableOpacity onPress={()=>onNavigate('Calendário')}><Text style={s.seeAll}>Ver calendário</Text></TouchableOpacity></View>{upcomingItems.slice(0,4).map(item=>itemRow(item,(()=>{const e=getItemDateEntries(item).map(x=>({...x,dateISO:parseDateInput(x.date)})).filter(x=>x.dateISO&&x.dateISO>=today).sort((a,b)=>a.dateISO.localeCompare(b.dateISO))[0];return e?(DATE_TYPE_LABELS[e.type]||'Data')+' · '+dateLabel(e.dateISO):item.category;})()))}</View>:null}
    {section('recent')&&recent.length>0?<View style={s.section}><View style={s.sectionHeading}><Text style={s.sectionTitle}>Adicionados recentemente</Text><TouchableOpacity onPress={()=>onNavigate('Itens')}><Text style={s.seeAll}>Ver todos</Text></TouchableOpacity></View>{recent.map(item=>itemRow(item,item.category||'Geral'))}</View>:null}
    {section('shortcuts')?<View style={s.section}><View style={s.sectionHeading}><Text style={s.sectionTitle}>Acesso rápido</Text><TouchableOpacity onPress={()=>setCustomize(true)}><Text style={s.seeAll}>Personalizar</Text></TouchableOpacity></View><View style={s.shortcuts}>
      {[['Itens','▤','Seus registros'],['Calendário','▦','Datas e eventos'],['Relatórios','▥','Visão geral'],['Mais','•••','Outros recursos']].map(([name,glyph,desc])=><TouchableOpacity key={name} style={s.shortcut} onPress={()=>onNavigate(name)} activeOpacity={0.78}><View style={s.shortcutIcon}><Text style={s.shortcutGlyph}>{glyph}</Text></View><Text style={s.shortcutLabel}>{name}</Text><Text style={s.shortcutDesc}>{desc}</Text></TouchableOpacity>)}
    </View></View>:null}
    <Modal visible={customize} transparent animationType="fade" onRequestClose={()=>setCustomize(false)}><View style={s.modalBackdrop}><View style={s.modalCard}><Text style={s.modalTitle}>Personalizar início</Text><Text style={s.modalSub}>Escolha quais blocos deseja exibir na Home.</Text>{SECTIONS.map(row=><View key={row.id} style={s.switchRow}><Text style={s.switchLabel}>{row.label}</Text><Switch value={visible.includes(row.id)} onValueChange={()=>toggleSection(row.id)} trackColor={{true:PURPLE,false:'#D9D2DE'}} thumbColor="#FFFFFF"/></View>)}<TouchableOpacity style={s.doneButton} onPress={()=>setCustomize(false)}><Text style={s.doneText}>Concluir</Text></TouchableOpacity></View></View></Modal>
  </ScrollView>;
}

const s=StyleSheet.create({
 screen:{flex:1,backgroundColor:'#F7F4FA'},
 content:{paddingBottom:30},
 hero:{backgroundColor:DEEP,paddingHorizontal:20,paddingTop:22,paddingBottom:24,borderBottomLeftRadius:28,borderBottomRightRadius:28},
 heroTop:{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start',marginBottom:20},
 brandBlock:{flex:1},
 brand:{fontSize:42,fontWeight:'900',letterSpacing:7,color:'#FFFFFF'},
 brandSlogan:{fontSize:15,fontWeight:'700',letterSpacing:0.6,color:'#F0DDFB',marginTop:2},
 greeting:{fontSize:12,fontWeight:'700',color:'#E9D8F7',marginTop:10},
 
 settings:{width:42,height:42,borderRadius:21,backgroundColor:'rgba(255,255,255,0.16)',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'rgba(255,255,255,0.24)'},
 settingsGlyph:{fontSize:20,color:'#FFFFFF'},
 searchBox:{height:48,backgroundColor:'#FFFFFF',borderRadius:15,flexDirection:'row',alignItems:'center',paddingHorizontal:13,marginBottom:21},
 searchIcon:{fontSize:23,color:LILAC,marginRight:8},searchInput:{flex:1,fontSize:12,color:'#251B2D',paddingVertical:0},searchAction:{fontSize:11,color:PURPLE,fontWeight:'900',paddingLeft:8},
 heroBottom:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
 heroEyebrow:{fontSize:9,letterSpacing:1.5,fontWeight:'900',color:'#DCC2F1'},
 heroCount:{fontSize:34,fontWeight:'900',color:'#FFFFFF',marginTop:2},heroCountLabel:{fontSize:12,color:'#F2E8FA'},
 addButton:{backgroundColor:'#DCC0F2',borderRadius:14,minWidth:120,minHeight:44,paddingHorizontal:13,paddingVertical:9,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:5,borderWidth:1,borderColor:'#EAD8F8',shadowColor:'#2D064A',shadowOpacity:0.16,shadowRadius:6,shadowOffset:{width:0,height:3},elevation:3},
 addPlus:{fontSize:20,color:DEEP,fontWeight:'800'},addLabel:{fontSize:11,color:DEEP,fontWeight:'900'},
 summaryWrap:{paddingHorizontal:18,paddingTop:20},
 summaryHeading:{marginBottom:11},sectionTitle:{fontSize:15,fontWeight:'900',color:'#251B2D'},summaryCaption:{fontSize:10,color:'#8A8091',marginTop:3},
 summaryGrid:{flexDirection:'row',gap:9},
 summaryCard:{flex:1,minHeight:116,borderRadius:17,padding:11,borderWidth:1,alignItems:'flex-start'},
 overdueCard:{backgroundColor:'#FFF7F7',borderColor:'#F7E0E3'},soonCard:{backgroundColor:'#FFFAF1',borderColor:'#F4E8CF'},goodCard:{backgroundColor:'#F4FBF6',borderColor:'#DDEFE2'},
 statusIcon:{width:27,height:27,borderRadius:9,alignItems:'center',justifyContent:'center',marginBottom:7},statusIconText:{fontSize:15,fontWeight:'900'},
 summaryNumber:{fontSize:25,fontWeight:'900'},summaryLabel:{fontSize:10,color:'#655B6C',fontWeight:'800',marginTop:2},
 section:{marginTop:21,paddingHorizontal:18},sectionHeading:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:10},seeAll:{fontSize:10,color:PURPLE,fontWeight:'900'},
 itemRow:{flexDirection:'row',alignItems:'center',backgroundColor:'#FFFFFF',borderRadius:16,padding:11,marginBottom:8,borderWidth:1,borderColor:'#EEE8F2',shadowColor:'#29143A',shadowOpacity:0.035,shadowRadius:8,shadowOffset:{width:0,height:3},elevation:1},
 thumb:{width:45,height:45,borderRadius:13,backgroundColor:SOFT,alignItems:'center',justifyContent:'center',overflow:'hidden',marginRight:11},thumbImage:{width:45,height:45},thumbGlyph:{fontSize:19,color:PURPLE},
 itemName:{fontSize:12,fontWeight:'900',color:'#251B2D'},itemMeta:{fontSize:10,color:'#83798C',marginTop:4},chevron:{fontSize:22,color:'#B9AFC1',paddingHorizontal:5},
 alertRow:{flexDirection:'row',alignItems:'center',backgroundColor:'#FFFFFF',padding:12,borderRadius:14,marginBottom:8,borderWidth:1,borderColor:'#EEE8F2'},
 alertDot:{width:9,height:9,borderRadius:5,marginRight:10},alertDate:{fontSize:10,color:'#716879',fontWeight:'800'},
 stockCard:{marginHorizontal:18,marginTop:18,backgroundColor:'#FFFAF1',borderRadius:16,borderWidth:1,borderColor:'#F4E8CF',padding:14,flexDirection:'row',alignItems:'center',gap:11},
 stockIcon:{width:40,height:40,borderRadius:13,backgroundColor:'#F8EACB',alignItems:'center',justifyContent:'center'},cardEyebrow:{fontSize:8,letterSpacing:1,color:'#A9670C',fontWeight:'900'},stockTitle:{fontSize:12,fontWeight:'900',color:'#49351A',marginTop:5},
 shortcuts:{flexDirection:'row',gap:8},shortcut:{flex:1,backgroundColor:'#FFFFFF',borderRadius:15,paddingVertical:13,paddingHorizontal:5,alignItems:'center',borderWidth:1,borderColor:'#EEE8F2'},shortcutIcon:{width:36,height:36,borderRadius:12,backgroundColor:'#F3E9FA',alignItems:'center',justifyContent:'center'},shortcutGlyph:{fontSize:19,color:PURPLE},shortcutLabel:{fontSize:10,color:'#35283D',fontWeight:'900',marginTop:8},shortcutDesc:{fontSize:8,color:'#8A8091',marginTop:3,textAlign:'center'},
 modalBackdrop:{flex:1,justifyContent:'center',padding:20,backgroundColor:'rgba(30,18,38,0.42)'},modalCard:{backgroundColor:'#FFFFFF',borderRadius:22,padding:19},modalTitle:{fontSize:18,fontWeight:'900',color:'#251B2D'},modalSub:{fontSize:11,color:'#82788A',marginTop:5,marginBottom:12},switchRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingVertical:8,borderBottomWidth:1,borderBottomColor:'#F2EDF5'},switchLabel:{fontSize:12,color:'#51465B',fontWeight:'700',flex:1},doneButton:{backgroundColor:PURPLE,padding:13,borderRadius:13,alignItems:'center',marginTop:15},doneText:{color:'#FFFFFF',fontSize:12,fontWeight:'900'}
});
