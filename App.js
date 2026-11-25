import React, { useEffect, useMemo, useState } from 'react';
import {
  SafeAreaView, View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, Modal, Platform, KeyboardAvoidingView, Image
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';

const PURPLE = '#820AD1', DEEP = '#6A00B8', LILAC = '#B56BE8', SOFT = '#F5EDFA';
const KEY = '@all/items/v1';
const todayISO = () => new Date().toISOString().slice(0,10);
const blank = () => ({ id: String(Date.now()), name:'', category:'Geral', quantity:'1', unit:'unidade', location:'', date:'', notes:'', image:null });

export default function App() {
  const [items,setItems] = useState([]);
  const [ready,setReady] = useState(false);
  const [tab,setTab] = useState('Início');
  const [modal,setModal] = useState(false);
  const [draft,setDraft] = useState(blank());
  const [search,setSearch] = useState('');
  const [month,setMonth] = useState(new Date());

  useEffect(() => { (async()=>{ try { const raw=await AsyncStorage.getItem(KEY); if(raw) setItems(JSON.parse(raw)); } catch(e){} setReady(true); })(); },[]);
  useEffect(() => { if(ready) AsyncStorage.setItem(KEY,JSON.stringify(items)).catch(()=>{}); },[items,ready]);

  const upcoming = useMemo(() => items.filter(x=>x.date).sort((a,b)=>a.date.localeCompare(b.date)),[items]);
  const filtered = useMemo(() => items.filter(x=>(x.name+' '+x.category+' '+x.location).toLowerCase().includes(search.toLowerCase())),[items,search]);
  const openNew = () => { setDraft(blank()); setModal(true); };
  const openEdit = item => { setDraft({...item}); setModal(true); };
  const save = () => {
    if(!draft.name.trim()) return Alert.alert('Nome obrigatório','Informe o nome do item.');
    if(draft.date && !/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) return Alert.alert('Data inválida','Use o formato AAAA-MM-DD.');
    setItems(old => old.some(x=>x.id===draft.id) ? old.map(x=>x.id===draft.id?draft:x) : [draft,...old]);
    setModal(false);
  };
  const remove = id => Alert.alert('Excluir item?','Esta ação não poderá ser desfeita.',[
    {text:'Cancelar',style:'cancel'},{text:'Excluir',style:'destructive',onPress:()=>setItems(old=>old.filter(x=>x.id!==id))}
  ]);
  const pickImage = async camera => {
    const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if(!perm.granted) return Alert.alert('Permissão necessária','Autorize o acesso nas configurações do aparelho.');
    const result = camera
      ? await ImagePicker.launchCameraAsync({mediaTypes:['images'],quality:0.75})
      : await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],quality:0.75});
    if(!result.canceled) setDraft(d=>({...d,image:result.assets[0].uri}));
  };

  const Header = ({title,sub}) => <View style={s.header}><View><Text style={s.brand}>ALL</Text><Text style={s.heading}>{title}</Text>{!!sub&&<Text style={s.sub}>{sub}</Text>}</View><TouchableOpacity style={s.addCircle} onPress={openNew}><Text style={s.addPlus}>＋</Text></TouchableOpacity></View>;
  const ItemCard = ({item}) => <TouchableOpacity style={s.itemCard} onPress={()=>openEdit(item)} onLongPress={()=>remove(item.id)}>
    <View style={s.itemThumb}>{item.image?<Image source={{uri:item.image}} style={s.thumbImg}/>:<Text style={s.thumbIcon}>▣</Text>}</View>
    <View style={{flex:1}}><Text style={s.itemName}>{item.name}</Text><Text style={s.itemMeta}>{item.category} · {item.quantity||'1'} {item.unit||'unidade'}</Text>{item.date?<Text style={s.itemDate}>◷ {item.date}</Text>:null}</View>
    <Text style={s.chevron}>›</Text>
  </TouchableOpacity>;

  const Home = () => <ScrollView contentContainerStyle={s.content}>
    <Header title="Tudo organizado." sub="Nada importante fica para trás."/>
    <View style={s.hero}><Text style={s.heroLabel}>SEU ALL, EM UM SÓ LUGAR</Text><Text style={s.heroNumber}>{items.length}</Text><Text style={s.heroText}>itens organizados</Text><TouchableOpacity style={s.heroButton} onPress={openNew}><Text style={s.heroButtonText}>＋  Adicionar item</Text></TouchableOpacity></View>
    <Text style={s.sectionTitle}>Próximos compromissos</Text>
    {upcoming.slice(0,4).length ? upcoming.slice(0,4).map(i=><ItemCard key={i.id} item={i}/>) : <View style={s.empty}><Text style={s.emptyIcon}>◷</Text><Text style={s.emptyTitle}>Sua agenda está livre</Text><Text style={s.emptyText}>Cadastre uma validade, garantia ou prazo para vê-lo aqui.</Text></View>}
    <Text style={s.sectionTitle}>Acesso rápido</Text><View style={s.quickRow}>{['Itens','Calendário','Pastas'].map(t=><TouchableOpacity key={t} style={s.quick} onPress={()=>setTab(t)}><Text style={s.quickIcon}>{t==='Itens'?'▤':t==='Calendário'?'▦':'▰'}</Text><Text style={s.quickText}>{t}</Text></TouchableOpacity>)}</View>
  </ScrollView>;

  const Items = () => <ScrollView contentContainerStyle={s.content}><Header title="Meus itens" sub="Tudo o que você precisa acompanhar."/><TextInput style={s.search} placeholder="Buscar itens..." value={search} onChangeText={setSearch}/>{filtered.length?filtered.map(i=><ItemCard key={i.id} item={i}/>):<View style={s.empty}><Text style={s.emptyTitle}>Nenhum item encontrado</Text><Text style={s.emptyText}>Adicione seu primeiro registro ao ALL.</Text></View>}</ScrollView>;

  const Folders = () => {
    const groups = [...new Set(items.map(i=>i.category||'Geral'))];
    return <ScrollView contentContainerStyle={s.content}><Header title="Minhas pastas" sub="Organize do seu jeito."/>
      {groups.length?groups.map(g=><TouchableOpacity key={g} style={s.folder} onPress={()=>{setSearch(g);setTab('Itens')}}><Text style={s.folderIcon}>▰</Text><View style={{flex:1}}><Text style={s.itemName}>{g}</Text><Text style={s.itemMeta}>{items.filter(i=>i.category===g).length} itens</Text></View><Text style={s.chevron}>›</Text></TouchableOpacity>):<View style={s.empty}><Text style={s.emptyTitle}>Comece criando seus registros</Text><Text style={s.emptyText}>As categorias aparecerão aqui automaticamente.</Text></View>}
    </ScrollView>;
  };

  const Calendar = () => {
    const y=month.getFullYear(), m=month.getMonth(), first=new Date(y,m,1).getDay(), count=new Date(y,m+1,0).getDate();
    const dates = new Set(items.map(i=>i.date).filter(Boolean));
    const cells=[...Array(first).fill(null),...Array(count).fill(0).map((_,i)=>i+1)];
    while(cells.length%7) cells.push(null);
    return <ScrollView contentContainerStyle={s.content}><Header title="Calendário" sub="Datas de todas as áreas do ALL."/>
      <View style={s.monthHead}><TouchableOpacity onPress={()=>setMonth(new Date(y,m-1,1))}><Text style={s.monthArrow}>‹</Text></TouchableOpacity><Text style={s.monthTitle}>{month.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</Text><TouchableOpacity onPress={()=>setMonth(new Date(y,m+1,1))}><Text style={s.monthArrow}>›</Text></TouchableOpacity></View>
      <View style={s.calendarGrid}>{['D','S','T','Q','Q','S','S'].map((d,i)=><Text key={i} style={s.weekDay}>{d}</Text>)}{cells.map((d,i)=><View key={i} style={s.dayCell}>{d?<View style={[s.dayBubble,dates.has(`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`)&&s.dayMarked]}><Text style={[s.dayText,dates.has(`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`)&&s.dayTextMarked]}>{d}</Text></View>:null}</View>)}</View>
      <Text style={s.sectionTitle}>Próximas datas</Text>{upcoming.length?upcoming.map(i=><ItemCard key={i.id} item={i}/>):<Text style={s.emptyText}>As datas cadastradas nos seus itens aparecerão aqui.</Text>}
    </ScrollView>;
  };

  const screens = {'Início':Home,'Itens':Items,'Calendário':Calendar,'Pastas':Folders};
  const Screen=screens[tab]||Home;

  return <SafeAreaView style={s.safe}><StatusBar style="dark"/><Screen/>
    <View style={s.nav}>{[['Início','⌂'],['Itens','▤'],['Calendário','▦'],['Pastas','▰']].map(([t,ic])=><TouchableOpacity key={t} style={s.navBtn} onPress={()=>{setTab(t);setSearch('')}}><Text style={[s.navIcon,tab===t&&s.navActive]}>{ic}</Text><Text style={[s.navLabel,tab===t&&s.navActive]}>{t}</Text></TouchableOpacity>)}</View>
    <Modal visible={modal} animationType="slide" onRequestClose={()=>setModal(false)}>
      <SafeAreaView style={s.modalSafe}><KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1}}>
        <ScrollView contentContainerStyle={s.formContent}><View style={s.formHeader}><TouchableOpacity onPress={()=>setModal(false)}><Text style={s.cancel}>Cancelar</Text></TouchableOpacity><Text style={s.formTitle}>{items.some(x=>x.id===draft.id)?'Editar item':'Novo item'}</Text><TouchableOpacity onPress={save}><Text style={s.save}>Salvar</Text></TouchableOpacity></View>
          {draft.image?<Image source={{uri:draft.image}} style={s.preview}/>:null}
          <View style={s.imageActions}><TouchableOpacity style={s.imageBtn} onPress={()=>pickImage(false)}><Text style={s.imageBtnText}>Escolher foto</Text></TouchableOpacity><TouchableOpacity style={s.imageBtn} onPress={()=>pickImage(true)}><Text style={s.imageBtnText}>Tirar foto</Text></TouchableOpacity></View>
          <Field label="Nome do item *" value={draft.name} onChangeText={v=>setDraft(d=>({...d,name:v}))} placeholder="Ex.: Iogurte natural"/>
          <Field label="Categoria" value={draft.category} onChangeText={v=>setDraft(d=>({...d,category:v}))} placeholder="Ex.: Alimentos, Equipamentos"/>
          <View style={s.twoCols}><View style={{flex:1}}><Field label="Quantidade" value={draft.quantity} onChangeText={v=>setDraft(d=>({...d,quantity:v}))} placeholder="1" keyboardType="decimal-pad"/></View><View style={{flex:1}}><Field label="Unidade" value={draft.unit} onChangeText={v=>setDraft(d=>({...d,unit:v}))} placeholder="unidade"/></View></View>
          <Field label="Localização física" value={draft.location} onChangeText={v=>setDraft(d=>({...d,location:v}))} placeholder="Ex.: Armário da cozinha"/>
          <Field label="Data (AAAA-MM-DD)" value={draft.date} onChangeText={v=>setDraft(d=>({...d,date:v}))} placeholder="2026-12-31"/>
          <Field label="Observações" value={draft.notes} onChangeText={v=>setDraft(d=>({...d,notes:v}))} placeholder="Informações adicionais..." multiline/>
          {items.some(x=>x.id===draft.id)&&<TouchableOpacity style={s.deleteBtn} onPress={()=>{setModal(false);remove(draft.id)}}><Text style={s.deleteText}>Excluir item</Text></TouchableOpacity>}
        </ScrollView>
      </KeyboardAvoidingView></SafeAreaView>
    </Modal>
  </SafeAreaView>;
}

function Field({label,...props}) { return <View style={s.field}><Text style={s.fieldLabel}>{label}</Text><TextInput {...props} style={[s.input,props.multiline&&{height:90,textAlignVertical:'top'}]}/></View> }

const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:'#FBF8FD'},content:{padding:20,paddingBottom:28},header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:20},brand:{fontSize:13,fontWeight:'900',letterSpacing:3,color:PURPLE,marginBottom:7},heading:{fontSize:25,fontWeight:'800',color:'#251B2D'},sub:{fontSize:12,color:'#716879',marginTop:5},addCircle:{width:42,height:42,borderRadius:21,backgroundColor:PURPLE,alignItems:'center',justifyContent:'center'},addPlus:{color:'white',fontSize:26,marginTop:-3},
 hero:{backgroundColor:PURPLE,borderRadius:22,padding:20,marginBottom:25},heroLabel:{fontSize:9,color:'#EAD6F8',letterSpacing:1.4,fontWeight:'700'},heroNumber:{fontSize:43,color:'white',fontWeight:'800',marginTop:7},heroText:{fontSize:13,color:'#F1E4FA'},heroButton:{alignSelf:'flex-start',backgroundColor:'white',paddingHorizontal:15,paddingVertical:10,borderRadius:13,marginTop:18},heroButtonText:{color:PURPLE,fontWeight:'800',fontSize:12},
 sectionTitle:{fontSize:16,fontWeight:'800',color:'#251B2D',marginTop:12,marginBottom:12},itemCard:{flexDirection:'row',alignItems:'center',backgroundColor:'white',borderRadius:16,padding:12,marginBottom:9,borderWidth:1,borderColor:'#F0EAF4'},itemThumb:{width:43,height:43,borderRadius:12,backgroundColor:SOFT,alignItems:'center',justifyContent:'center',marginRight:12,overflow:'hidden'},thumbImg:{width:43,height:43},thumbIcon:{fontSize:20,color:PURPLE},itemName:{fontSize:13,fontWeight:'800',color:'#251B2D'},itemMeta:{fontSize:10,color:'#716879',marginTop:4},itemDate:{fontSize:10,color:PURPLE,marginTop:4,fontWeight:'700'},chevron:{fontSize:25,color:'#B9AFC1',paddingHorizontal:5},
 empty:{alignItems:'center',padding:24,backgroundColor:'white',borderRadius:16,borderWidth:1,borderColor:'#F0EAF4'},emptyIcon:{fontSize:25,color:LILAC,marginBottom:7},emptyTitle:{fontWeight:'800',color:'#251B2D',fontSize:13},emptyText:{color:'#716879',fontSize:11,textAlign:'center',marginTop:6,lineHeight:16},
 quickRow:{flexDirection:'row',gap:10},quick:{flex:1,backgroundColor:'white',borderRadius:15,padding:14,alignItems:'center'},quickIcon:{fontSize:22,color:PURPLE},quickText:{fontSize:11,color:'#51465B',fontWeight:'700',marginTop:7},
 nav:{height:65,backgroundColor:'white',borderTopWidth:1,borderTopColor:'#EEE7F2',flexDirection:'row',justifyContent:'space-around',alignItems:'center'},navBtn:{alignItems:'center',flex:1},navIcon:{fontSize:20,color:'#A89EAF'},navLabel:{fontSize:9,color:'#A89EAF',marginTop:3},navActive:{color:PURPLE,fontWeight:'800'},
 search:{backgroundColor:'white',borderRadius:13,padding:13,marginBottom:14,fontSize:13,borderWidth:1,borderColor:'#EEE7F2'},folder:{flexDirection:'row',alignItems:'center',backgroundColor:'white',padding:15,borderRadius:15,marginBottom:10},folderIcon:{fontSize:22,color:PURPLE,marginRight:13},
 monthHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:10,backgroundColor:'white',borderRadius:14},monthArrow:{fontSize:27,color:PURPLE,paddingHorizontal:10},monthTitle:{fontSize:14,fontWeight:'800',color:'#251B2D',textTransform:'capitalize'},calendarGrid:{backgroundColor:'white',borderRadius:16,padding:10,marginTop:10,flexDirection:'row',flexWrap:'wrap'},weekDay:{width:'14.2857%',textAlign:'center',fontSize:10,color:'#9A8FA2',paddingVertical:9},dayCell:{width:'14.2857%',height:43,alignItems:'center',justifyContent:'center'},dayBubble:{width:30,height:30,alignItems:'center',justifyContent:'center',borderRadius:15},dayMarked:{backgroundColor:SOFT},dayText:{fontSize:11,color:'#51465B'},dayTextMarked:{color:PURPLE,fontWeight:'900'},
 modalSafe:{flex:1,backgroundColor:'#FBF8FD'},formContent:{padding:20,paddingBottom:45},formHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:25},cancel:{fontSize:12,color:'#716879'},formTitle:{fontSize:16,fontWeight:'800',color:'#251B2D'},save:{fontSize:13,color:PURPLE,fontWeight:'900'},field:{marginBottom:14},fieldLabel:{fontSize:11,fontWeight:'800',color:'#51465B',marginBottom:7},input:{backgroundColor:'white',borderWidth:1,borderColor:'#E8DFEF',borderRadius:12,padding:12,fontSize:13,color:'#251B2D'},twoCols:{flexDirection:'row',gap:10},imageActions:{flexDirection:'row',gap:10,marginBottom:17},imageBtn:{flex:1,backgroundColor:SOFT,padding:12,borderRadius:12,alignItems:'center'},imageBtnText:{color:PURPLE,fontSize:11,fontWeight:'800'},preview:{width:100,height:100,borderRadius:15,marginBottom:12},deleteBtn:{padding:14,alignItems:'center',marginTop:10},deleteText:{color:'#D94B58',fontWeight:'800'}
});
