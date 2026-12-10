import React, { useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SafeAreaView, View, Text, TextInput, TouchableOpacity, ScrollView, AppState,
  StyleSheet, Alert, Modal, Platform, KeyboardAvoidingView, Image
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { PURPLE, LILAC, SOFT } from './src/theme/colors';
import { createBlankItem, getUpcomingItems, isValidISODate } from './src/domain/item';
import { createDateEntry, getItemDateEntries, DATE_TYPES, DATE_TYPE_LABELS, RECURRENCE_TYPES, RECURRENCE_LABELS, setDateEntryOccurrenceCompleted } from './src/domain/dateEntry';
import { formatDateForInput, parseDateInput, formatDateTyping } from './src/domain/dateFormat';
import { loadItems, saveItems } from './src/storage/itemStorage';
import Field from './src/components/Field';
import SuggestionField from './src/components/SuggestionField';
import { pickItemImage } from './src/services/imagePicker';
import HomeScreen from './src/screens/HomeScreen';
import ItemsScreen from './src/screens/ItemsScreen';
import FoldersScreen from './src/screens/FoldersScreen';
import CalendarScreen from './src/screens/CalendarScreen';
import ReportsScreen from './src/screens/ReportsScreen';
import MoreScreen from './src/screens/MoreScreen';
import { filterItems, removeItemById, upsertItem } from './src/services/itemService';
import { loadOrganizations, saveOrganizations, loadActiveOrganizationId, saveActiveOrganizationId } from './src/storage/organizationStorage';
import { loadFolders, saveFolders } from './src/storage/folderStorage';
import { createFolder } from './src/domain/folder';
import { addFolder, addItemToFolder, removeItemFromFolder, removeItemFromAllFolders } from './src/services/folderService';
import { createDefaultOrganizations } from './src/domain/organization';
import { getOrganizationItems } from './src/services/organizationService';
import { syncAllItemReminders } from './src/services/reminderService';


export default function App() {
  const [items,setItems] = useState([]);
  const [organizations,setOrganizations] = useState([]);
  const [folders,setFolders] = useState([]);
  const [activeOrganizationId,setActiveOrganizationId] = useState('org-personal');
  const [ready,setReady] = useState(false);
  const [tab,setTab] = useState('Início');
  const [modal,setModal] = useState(false);
  const [draft,setDraft] = useState(createBlankItem());
  const [search,setSearch] = useState('');
  const [month,setMonth] = useState(new Date());
  const [reminderSoundEnabled,setReminderSoundEnabled] = useState(true);
  const [soundPreferenceLoaded,setSoundPreferenceLoaded] = useState(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    Promise.all([
      loadItems().catch(() => []),
      loadOrganizations().catch(() => createDefaultOrganizations()),
      loadActiveOrganizationId().catch(() => null),
      loadFolders().catch(() => []),
    ]).then(([savedItems, savedOrganizations, savedActiveOrganizationId, savedFolders]) => {
      setItems(savedItems);
      setOrganizations(savedOrganizations);
      setFolders(savedFolders);
      const validSavedSelection = savedOrganizations.some(org => org.id === savedActiveOrganizationId);
      setActiveOrganizationId(validSavedSelection ? savedActiveOrganizationId : (savedOrganizations[0]?.id || 'org-personal'));
    }).finally(() => setReady(true));
  },[]);
  useEffect(() => { AsyncStorage.getItem('@all/reminder-sound-enabled').then(value => { if(value !== null) setReminderSoundEnabled(value === 'true'); }).catch(() => {}).finally(() => setSoundPreferenceLoaded(true)); },[]);
  useEffect(() => { if(soundPreferenceLoaded) AsyncStorage.setItem('@all/reminder-sound-enabled',String(reminderSoundEnabled)).catch(() => {}); },[reminderSoundEnabled,soundPreferenceLoaded]);
  useEffect(() => { if(ready) saveItems(items).catch(() => {}); },[items,ready]);
  useEffect(() => { if(ready) saveOrganizations(organizations).catch(() => {}); },[organizations,ready]);
  useEffect(() => { if(ready) saveFolders(folders).catch(() => {}); },[folders,ready]);
  useEffect(() => { if(ready && activeOrganizationId) saveActiveOrganizationId(activeOrganizationId).catch(() => {}); },[activeOrganizationId,ready]);
  useEffect(() => {
    if (!ready || !soundPreferenceLoaded) return;
    const syncAllReminders = () => {
      // Read the latest state without re-running this effect after every save.
      // Rebuild the complete schedule in date order to respect the device-wide limit.
      syncAllItemReminders(itemsRef.current, { soundEnabled: reminderSoundEnabled }).catch(() => {});
    };
    syncAllReminders();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') syncAllReminders();
    });
    return () => subscription.remove();
  }, [ready, soundPreferenceLoaded, reminderSoundEnabled]);

  const activeOrganization = useMemo(
    () => organizations.find(org => org.id === activeOrganizationId) || organizations[0] || null,
    [organizations, activeOrganizationId]
  );
  const organizationItems = useMemo(
    () => getOrganizationItems(items, activeOrganization?.id || 'org-personal'),
    [items, activeOrganization]
  );
  const organizationFolders = useMemo(() => folders.filter(folder => folder.organizationId === (activeOrganization?.id || 'org-personal')),[folders,activeOrganization]);
  const upcoming = useMemo(() => getUpcomingItems(organizationItems),[organizationItems]);
  const filtered = useMemo(() => filterItems(organizationItems, search),[organizationItems,search]);
  const categorySuggestions = useMemo(() => {
    const recent = organizationItems.map(item => String(item.category || '').trim()).filter(Boolean);
    return [...new Set([...recent, 'Geral', 'Alimentação', 'Limpeza', 'Higiene', 'Casa', 'Eletrônicos', 'Escritório', 'Saúde', 'Documentos', 'Outros'])];
  }, [organizationItems]);
  const unitSuggestions = useMemo(() => {
    const recent = organizationItems.map(item => String(item.unit || '').trim()).filter(Boolean);
    return [...new Set([...recent, 'unidade', 'kg', 'g', 'L', 'ml', 'caixa', 'pacote', 'un', 'm', 'cm', 'm²'])];
  }, [organizationItems]);
  const openNew = () => {
    setDraft({ ...createBlankItem(), organizationId: activeOrganization?.id || 'org-personal' });
    setModal(true);
  };
  const openEdit = item => {
    const dates = getItemDateEntries(item).map(entry => ({
      ...entry,
      date: formatDateForInput(entry.date),
      recurrence: entry.recurrence ? { ...entry.recurrence, endDate: formatDateForInput(entry.recurrence.endDate) } : null,
    }));
    setDraft({ ...item, dates, organizationId: item.organizationId || 'org-personal' });
    setModal(true);
  };
  const save = async () => {
    if(!draft.name.trim()) return Alert.alert('Nome obrigatório','Informe o nome do item.');
    const inputDateEntries = Array.isArray(draft.dates) ? draft.dates : [];
    if(inputDateEntries.some(entry => entry.date && !parseDateInput(entry.date))) return Alert.alert('Data inválida','Informe uma data válida no formato DD/MM/AAAA, por exemplo 31/12/2026.');
    if(inputDateEntries.some(entry => entry.recurrence?.endDate && !parseDateInput(entry.recurrence.endDate))) return Alert.alert('Data final inválida','Informe o fim da repetição no formato DD/MM/AAAA.');
    const dateEntries = inputDateEntries.map(entry => ({
      ...entry,
      date: parseDateInput(entry.date) || '',
      recurrence: entry.recurrence ? { ...entry.recurrence, endDate: parseDateInput(entry.recurrence.endDate) || '' } : null,
    }));
    if(dateEntries.some(entry => entry.reminder?.enabled && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(entry.reminder.time || '09:00')))) return Alert.alert('Horário inválido','Informe o horário no formato 24 horas, por exemplo 09:00.');
    if(dateEntries.some(entry => entry.recurrence?.frequency && !entry.date)) return Alert.alert('Data inicial obrigatória','Informe a data antes de configurar a repetição.');
    if(dateEntries.some(entry => entry.recurrence?.endDate && (!isValidISODate(entry.recurrence.endDate) || entry.recurrence.endDate < entry.date))) return Alert.alert('Fim da repetição inválido','Informe uma data final válida, igual ou posterior à data inicial.');
    const primaryDate = dateEntries.find(entry => entry.date)?.date || '';
    const itemToSave = { ...draft, date: primaryDate, dates: dateEntries, organizationId: draft.organizationId || activeOrganization?.id || 'org-personal' };
    const nextItems = upsertItem(itemsRef.current, itemToSave);
    const shouldRequestPermission = dateEntries.some(entry => entry.reminder?.enabled);
    const scheduleResult = await syncAllItemReminders(nextItems, { requestPermission: shouldRequestPermission, soundEnabled: reminderSoundEnabled }).catch(error => ({ status: 'error', errorMessage: error?.message || String(error), byItem: { [itemToSave.id]: { status: 'error', errorMessage: error?.message || String(error) } } }));
    const reminderResult = scheduleResult.byItem?.[itemToSave.id] || { status: shouldRequestPermission ? scheduleResult.status : 'scheduled' };
    setItems(nextItems);
    setModal(false);
    if (reminderResult.status === 'permission-denied') Alert.alert('Notificações desativadas','O item foi salvo, mas o sistema não autorizou os lembretes. Você pode ativar as notificações nas configurações do aparelho.');
    else if (reminderResult.status === 'no-future-occurrences') Alert.alert('Lembrete não agendado','O item foi salvo, mas nenhuma ocorrência futura válida foi encontrada. Confira a data e o horário configurados.');
    else if (reminderResult.status === 'limit-reached') Alert.alert('Limite de lembretes do aparelho','O item foi salvo. O sistema atingiu o limite seguro de notificações pendentes; alguns avisos futuros não foram agendados.');
    else if (reminderResult.status === 'partial' || reminderResult.status === 'error') Alert.alert('Lembrete não agendado','O item foi salvo, mas houve uma falha ao agendar um ou mais avisos neste aparelho.' + (reminderResult.errorMessage ? '\n\nDetalhe: ' + reminderResult.errorMessage : ''));
  };
  const remove = id => Alert.alert('Excluir item?','Esta ação não poderá ser desfeita.',[
    {text:'Cancelar',style:'cancel'},{text:'Excluir',style:'destructive',onPress:()=>{const nextItems=removeItemById(itemsRef.current,id);setItems(nextItems);syncAllItemReminders(nextItems, { soundEnabled: reminderSoundEnabled }).catch(()=>{});setFolders(old=>removeItemFromAllFolders(old,id));}}
  ]);
  const toggleDateCompletion = (itemId, entryId, occurrenceDate, completed) => {
    const currentItem = itemsRef.current.find(item => item.id === itemId);
    if (!currentItem) return;
    const updatedItem = setDateEntryOccurrenceCompleted(currentItem, entryId, occurrenceDate, completed);
    const nextItems = itemsRef.current.map(item => item.id === itemId ? updatedItem : item);
    setItems(nextItems);
    syncAllItemReminders(nextItems, { soundEnabled: reminderSoundEnabled }).catch(() => {});
  };
  const createCalendarReminder = async ({ title, date, type, time, reminderEnabled, notes }) => {
    if (!String(title || '').trim()) { Alert.alert('Título obrigatório', 'Informe o nome do compromisso.'); return false; }
    if (!isValidISODate(date)) { Alert.alert('Data inválida', 'Informe a data no formato AAAA-MM-DD.'); return false; }
    if (reminderEnabled && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(time || '09:00'))) {
      Alert.alert('Horário inválido', 'Informe o horário no formato 24 horas, por exemplo 09:00.');
      return false;
    }
    const entry = createDateEntry({
      type,
      date,
      reminder: { enabled: Boolean(reminderEnabled), time: time || '09:00', daysBefore: 0 },
    });
    const newItem = {
      ...createBlankItem(),
      name: String(title).trim(),
      category: 'Geral',
      organizationId: activeOrganization?.id || 'org-personal',
      date,
      dates: [entry],
      notes: String(notes || '').trim(),
    };
    const nextItems = upsertItem(itemsRef.current, newItem);
    const scheduleResult = await syncAllItemReminders(nextItems, { requestPermission: Boolean(reminderEnabled), soundEnabled: reminderSoundEnabled }).catch(error => ({ status: 'error', errorMessage: error?.message || String(error), byItem: { [newItem.id]: { status: 'error', errorMessage: error?.message || String(error) } } }));
    const reminderResult = scheduleResult.byItem?.[newItem.id] || { status: reminderEnabled ? scheduleResult.status : 'scheduled' };
    setItems(nextItems);
    if (reminderResult.status === 'permission-denied') {
      Alert.alert('Notificações desativadas', 'O compromisso foi salvo, mas o sistema não autorizou os lembretes.');
    } else if (reminderResult.status === 'no-future-occurrences') {
      Alert.alert('Lembrete não agendado', 'O compromisso foi salvo, mas nenhuma ocorrência futura válida foi encontrada. Confira a data e o horário configurados.');
    } else if (reminderResult.status === 'limit-reached') {
      Alert.alert('Limite de lembretes do aparelho', 'O compromisso foi salvo. O sistema atingiu o limite seguro de notificações pendentes; este aviso pode não ter sido agendado.');
    } else if (reminderResult.status === 'partial' || reminderResult.status === 'error') {
      Alert.alert('Lembrete não agendado', 'O compromisso foi salvo, mas houve uma falha ao agendar um ou mais avisos neste aparelho.' + (reminderResult.errorMessage ? '\n\nDetalhe: ' + reminderResult.errorMessage : ''));
    }
    return true;
  };
  const pickImage = async camera => {
    try {
      const result = await pickItemImage(camera);
      if (result.status === 'permission-denied') {
        return Alert.alert('Permissão necessária','Autorize o acesso nas configurações do aparelho.');
      }
      if (result.status === 'selected') {
        setDraft(current => {
          const existing = Array.isArray(current.images) && current.images.length
            ? current.images
            : (current.image ? [current.image] : []);
          const images = [...new Set([...existing, ...result.uris])];
          return { ...current, images, image: images[0] || null };
        });
      }
    } catch (error) {
      Alert.alert('Não foi possível selecionar a imagem','Tente novamente.');
    }
  };
  const removeDraftImage = uri => setDraft(current => {
    const images = (current.images || (current.image ? [current.image] : [])).filter(value => value !== uri);
    return { ...current, images, image: images[0] || null };
  });
  const setDraftCover = uri => setDraft(current => {
    const images = current.images || (current.image ? [current.image] : []);
    return { ...current, images: [uri, ...images.filter(value => value !== uri)], image: uri };
  });

  const screens = {
    'Início': () => <HomeScreen items={organizationItems} organizations={organizations} activeOrganization={activeOrganization} onSelectOrganization={organization => { setActiveOrganizationId(organization.id); setSearch(''); }} onAdd={openNew} onOpenItem={openEdit} onNavigate={setTab} onGlobalSearch={value=>{setSearch(value);setTab('Itens');}}/>,
    'Itens': () => <ItemsScreen filteredItems={filtered} search={search} onSearchChange={setSearch} onAdd={openNew} onOpenItem={openEdit} onRemove={remove}/>,
    'Calendário': () => <CalendarScreen items={organizationItems} month={month} onMonthChange={setMonth} onAdd={openNew} onOpenItem={openEdit} onToggleDate={toggleDateCompletion} onCreateReminder={createCalendarReminder}/>,
    'Pastas': () => <FoldersScreen folders={organizationFolders} items={organizationItems} onAddFolder={(name,parentId)=>{setFolders(old=>addFolder(old,createFolder({name,parentId,organizationId:activeOrganization?.id || 'org-personal'})));}} onToggleItem={(folderId,itemId)=>{setFolders(old=>{const folder=old.find(entry=>entry.id===folderId);return folder?.itemIds.includes(itemId)?removeItemFromFolder(old,folderId,itemId):addItemToFolder(old,folderId,itemId);});}}/>,
    'Relatórios': () => <ReportsScreen/>,
    'Mais': () => <MoreScreen onNavigate={setTab} reminderSoundEnabled={reminderSoundEnabled} onReminderSoundChange={setReminderSoundEnabled}/>,
  };
  const Screen=screens[tab]||screens['Início'];

  return <SafeAreaView style={s.safe}><StatusBar style="dark"/>
    <View style={s.screenContainer}>
      <Screen/>
    </View>
    <View style={s.nav}>{[['Início','⌂'],['Itens','▤'],['Calendário','▦'],['Relatórios','▥'],['Mais','•••']].map(([t,ic])=><TouchableOpacity key={t} style={s.navBtn} onPress={()=>{setTab(t);if(t!=='Itens')setSearch('')}}><Text style={[s.navIcon,(tab===t || (t==='Mais' && tab==='Pastas'))&&s.navActive]}>{ic}</Text><Text style={[s.navLabel,(tab===t || (t==='Mais' && tab==='Pastas'))&&s.navActive]}>{t}</Text></TouchableOpacity>)}</View>
    <Modal visible={modal} animationType="slide" onRequestClose={()=>setModal(false)}>
      <SafeAreaView style={s.modalSafe}><KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1}}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.formContent}><View style={s.formHeader}><TouchableOpacity onPress={()=>setModal(false)}><Text style={s.cancel}>Cancelar</Text></TouchableOpacity><Text style={s.formTitle}>{items.some(x=>x.id===draft.id)?'Editar item':'Novo item'}</Text><TouchableOpacity style={s.saveTopButton} onPress={save}><Text style={s.saveTopText}>Salvar</Text></TouchableOpacity></View>
          {(draft.images || (draft.image ? [draft.image] : [])).length > 0 ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.photoGallery} contentContainerStyle={s.photoGalleryContent}>
            {(draft.images || (draft.image ? [draft.image] : [])).map((uri,index)=><View key={uri} style={s.photoTile}>
              <TouchableOpacity onPress={()=>setDraftCover(uri)} activeOpacity={0.85}><Image source={{uri}} style={s.photoPreview}/>{draft.image===uri?<View style={s.coverBadge}><Text style={s.coverBadgeText}>CAPA</Text></View>:<Text style={s.makeCover}>Definir capa</Text>}</TouchableOpacity>
              <TouchableOpacity style={s.removePhoto} onPress={()=>removeDraftImage(uri)}><Text style={s.removePhotoText}>×</Text></TouchableOpacity>
            </View>)}
          </ScrollView> : null}
          <View style={s.imageActions}><TouchableOpacity style={s.imageBtn} onPress={()=>pickImage(false)}><Text style={s.imageBtnText}>＋ Escolher fotos</Text></TouchableOpacity><TouchableOpacity style={s.imageBtn} onPress={()=>pickImage(true)}><Text style={s.imageBtnText}>＋ Tirar foto</Text></TouchableOpacity></View>
          <Field label="Nome do item *" value={draft.name} onChangeText={v=>setDraft(d=>({...d,name:v}))} placeholder="Ex.: Iogurte natural"/>
          <SuggestionField label="Categoria" value={draft.category} onChangeText={v=>setDraft(d=>({...d,category:v}))} suggestions={categorySuggestions} placeholder="Escolha ou digite uma categoria" clearDefaultOnFocus fallbackValue="Geral"/>
          <View style={s.twoCols}><View style={{flex:1}}><Field label="Quantidade" value={draft.quantity} onChangeText={v=>setDraft(d=>({...d,quantity:v.replace(/[^0-9,\.]/g, '')}))} placeholder="Quantidade" keyboardType="decimal-pad" clearDefaultOnFocus fallbackValue="1"/></View><View style={{flex:1}}><SuggestionField label="Unidade" value={draft.unit} onChangeText={v=>setDraft(d=>({...d,unit:v}))} suggestions={unitSuggestions} placeholder="Escolha ou digite" clearDefaultOnFocus fallbackValue="unidade"/></View></View>
          <Field label="Localização física" value={draft.location} onChangeText={v=>setDraft(d=>({...d,location:v}))} placeholder="Ex.: Armário da cozinha"/>
          <View style={s.dateSection}>
            <View style={s.dateSectionHeader}><Text style={s.dateSectionTitle}>Datas e lembretes</Text><TouchableOpacity onPress={()=>setDraft(d=>({...d,dates:[...(d.dates||[]),createDateEntry()]}))}><Text style={s.addDate}>＋ Adicionar data</Text></TouchableOpacity></View>
            {(draft.dates||[]).map((entry,index)=><View key={entry.id} style={s.dateEntryCard}>
              <View style={s.dateEntryTop}><Text style={s.dateEntryNumber}>DATA {index+1}</Text><TouchableOpacity onPress={()=>setDraft(d=>({...d,dates:(d.dates||[]).filter(item=>item.id!==entry.id)}))}><Text style={s.removeDate}>Remover</Text></TouchableOpacity></View>
              <View style={s.dateTypeWrap}>{Object.values(DATE_TYPES).map(type=><TouchableOpacity key={type} style={[s.dateTypeChip,entry.type===type&&s.dateTypeChipActive]} onPress={()=>setDraft(d=>({...d,dates:(d.dates||[]).map(item=>item.id===entry.id?{...item,type}:item)}))}><Text style={[s.dateTypeText,entry.type===type&&s.dateTypeTextActive]}>{DATE_TYPE_LABELS[type]}</Text></TouchableOpacity>)}</View>
              {entry.type===DATE_TYPES.CUSTOM?<Field label="Nome da data" value={entry.label||''} onChangeText={v=>setDraft(d=>({...d,dates:(d.dates||[]).map(item=>item.id===entry.id?{...item,label:v}:item)}))} placeholder="Ex.: Revisão anual"/>:null}
              <Field label="Data (DD/MM/AAAA)" value={entry.date||''} onChangeText={v=>setDraft(d=>({...d,dates:(d.dates||[]).map(item=>item.id===entry.id?{...item,date:formatDateTyping(v)}:item)}))} placeholder="DD/MM/AAAA" keyboardType="number-pad" maxLength={10}/>
              <View style={s.recurrenceBox}>
                <TouchableOpacity style={s.reminderToggle} onPress={()=>setDraft(d=>({...d,dates:(d.dates||[]).map(item=>item.id===entry.id?{...item,recurrence:item.recurrence?null:{frequency:RECURRENCE_TYPES.WEEKLY,endDate:''},completed:false,completedDates:[]}:item)}))}>
                  <Text style={s.reminderToggleText}>{entry.recurrence?.frequency?'✓ Repetição ativada':'＋ Repetir esta data'}</Text>
                </TouchableOpacity>
                {entry.recurrence?.frequency?<View style={s.reminderOptions}>
                  <Text style={s.reminderLabel}>Frequência</Text>
                  <View style={s.reminderChoices}>{Object.values(RECURRENCE_TYPES).map(frequency=><TouchableOpacity key={frequency} style={[s.reminderChoice,entry.recurrence.frequency===frequency&&s.reminderChoiceActive]} onPress={()=>setDraft(d=>({...d,dates:(d.dates||[]).map(item=>item.id===entry.id?{...item,recurrence:{...item.recurrence,frequency}}:item)}))}><Text style={[s.reminderChoiceText,entry.recurrence.frequency===frequency&&s.reminderChoiceTextActive]}>{RECURRENCE_LABELS[frequency]}</Text></TouchableOpacity>)}</View>
                  <Field label="Repetir até (opcional, DD/MM/AAAA)" value={entry.recurrence.endDate||''} onChangeText={v=>setDraft(d=>({...d,dates:(d.dates||[]).map(item=>item.id===entry.id?{...item,recurrence:{...item.recurrence,endDate:formatDateTyping(v)}}:item)}))} placeholder="DD/MM/AAAA" keyboardType="number-pad" maxLength={10}/>
                  <Text style={s.reminderHint}>Sem data final, a repetição continua até você desativá-la.</Text>
                </View>:<Text style={s.reminderHint}>Crie ocorrências diárias, semanais, mensais ou anuais.</Text>}
              </View>
              <View style={s.reminderBox}>
                <TouchableOpacity style={s.reminderToggle} onPress={()=>setDraft(d=>({...d,dates:(d.dates||[]).map(item=>item.id===entry.id?{...item,reminder:{enabled:!item.reminder?.enabled,time:item.reminder?.time||'09:00',daysBefore:item.reminder?.daysBefore||0}}:item)}))}>
                  <Text style={s.reminderToggleText}>{entry.reminder?.enabled?'✓ Lembrete ativado':'＋ Ativar lembrete'}</Text>
                </TouchableOpacity>
                {entry.reminder?.enabled?<View style={s.reminderOptions}>
                  <Field label="Horário do lembrete (HH:MM)" value={String(entry.reminder.time??'')} onChangeText={v=>{const digits=String(v).replace(/\D/g,'').slice(0,4);const time=digits.length>2?digits.slice(0,2)+':'+digits.slice(2):digits;setDraft(d=>({...d,dates:(d.dates||[]).map(item=>item.id===entry.id?{...item,reminder:{...item.reminder,time}}:item)}));}} placeholder="09:00" keyboardType="number-pad" maxLength={5} selectTextOnFocus accessibilityLabel="Horário do lembrete"/>
                  <Text style={s.reminderLabel}>Avisar com antecedência</Text>
                  <View style={s.reminderChoices}>{[{value:0,label:'No dia'},{value:1,label:'1 dia'},{value:3,label:'3 dias'},{value:7,label:'7 dias'}].map(option=><TouchableOpacity key={option.value} style={[s.reminderChoice,Number(entry.reminder.daysBefore||0)===option.value&&s.reminderChoiceActive]} onPress={()=>setDraft(d=>({...d,dates:(d.dates||[]).map(item=>item.id===entry.id?{...item,reminder:{...item.reminder,daysBefore:option.value}}:item)}))}><Text style={[s.reminderChoiceText,Number(entry.reminder.daysBefore||0)===option.value&&s.reminderChoiceTextActive]}>{option.label}</Text></TouchableOpacity>)}</View>
                </View>:<Text style={s.reminderHint}>Receba um aviso no horário escolhido, no dia do evento ou antes.</Text>}
              </View>
            </View>)}
            {(draft.dates||[]).length===0?<Text style={s.noDates}>Nenhuma data cadastrada. Adicione validade, garantia, reposição ou compromisso.</Text>:null}
          </View>
          <Field label="Observações" value={draft.notes} onChangeText={v=>setDraft(d=>({...d,notes:v}))} placeholder="Informações adicionais..." multiline/>
          {items.some(x=>x.id===draft.id)&&<TouchableOpacity style={s.deleteBtn} onPress={()=>{setModal(false);remove(draft.id)}}><Text style={s.deleteText}>Excluir item</Text></TouchableOpacity>}
          <TouchableOpacity style={s.saveBottomButton} onPress={save} activeOpacity={0.85}><Text style={s.saveBottomText}>{items.some(x=>x.id===draft.id)?'Salvar alterações':'Salvar item'}</Text></TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView></SafeAreaView>
    </Modal>
  </SafeAreaView>;
}

const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:'#FBF8FD'},screenContainer:{flex:1,minHeight:0},content:{padding:20,paddingBottom:28},
 hero:{backgroundColor:PURPLE,borderRadius:22,padding:20,marginBottom:25},heroLabel:{fontSize:9,color:'#EAD6F8',letterSpacing:1.4,fontWeight:'700'},heroNumber:{fontSize:43,color:'white',fontWeight:'800',marginTop:7},heroText:{fontSize:13,color:'#F1E4FA'},heroButton:{alignSelf:'flex-start',backgroundColor:'white',paddingHorizontal:15,paddingVertical:10,borderRadius:13,marginTop:18},heroButtonText:{color:PURPLE,fontWeight:'800',fontSize:12},
 sectionTitle:{fontSize:16,fontWeight:'800',color:'#251B2D',marginTop:12,marginBottom:12},
 empty:{alignItems:'center',padding:24,backgroundColor:'white',borderRadius:16,borderWidth:1,borderColor:'#F0EAF4'},emptyIcon:{fontSize:25,color:LILAC,marginBottom:7},emptyTitle:{fontWeight:'800',color:'#251B2D',fontSize:13},emptyText:{color:'#716879',fontSize:11,textAlign:'center',marginTop:6,lineHeight:16},
 quickRow:{flexDirection:'row',gap:10},quick:{flex:1,backgroundColor:'white',borderRadius:15,padding:14,alignItems:'center'},quickIcon:{fontSize:22,color:PURPLE},quickText:{fontSize:11,color:'#51465B',fontWeight:'700',marginTop:7},
 nav:{height:Platform.OS==='android'?89:65,paddingBottom:Platform.OS==='android'?24:0,backgroundColor:'white',borderTopWidth:1,borderTopColor:'#EEE7F2',flexDirection:'row',justifyContent:'space-around',alignItems:'center'},navBtn:{alignItems:'center',flex:1},navIcon:{fontSize:20,color:'#A89EAF'},navLabel:{fontSize:9,color:'#A89EAF',marginTop:3},navActive:{color:PURPLE,fontWeight:'800'},
 search:{backgroundColor:'white',borderRadius:13,padding:13,marginBottom:14,fontSize:13,borderWidth:1,borderColor:'#EEE7F2'},folder:{flexDirection:'row',alignItems:'center',backgroundColor:'white',padding:15,borderRadius:15,marginBottom:10},folderIcon:{fontSize:22,color:PURPLE,marginRight:13},
 monthHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding:10,backgroundColor:'white',borderRadius:14},monthArrow:{fontSize:27,color:PURPLE,paddingHorizontal:10},monthTitle:{fontSize:14,fontWeight:'800',color:'#251B2D',textTransform:'capitalize'},calendarGrid:{backgroundColor:'white',borderRadius:16,padding:10,marginTop:10,flexDirection:'row',flexWrap:'wrap'},weekDay:{width:'14.2857%',textAlign:'center',fontSize:10,color:'#9A8FA2',paddingVertical:9},dayCell:{width:'14.2857%',height:43,alignItems:'center',justifyContent:'center'},dayBubble:{width:30,height:30,alignItems:'center',justifyContent:'center',borderRadius:15},dayMarked:{backgroundColor:SOFT},dayText:{fontSize:11,color:'#51465B'},dayTextMarked:{color:PURPLE,fontWeight:'900'},
 modalSafe:{flex:1,backgroundColor:'#FBF8FD'},formContent:{padding:20,paddingBottom:45},formHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:25},cancel:{fontSize:12,color:'#716879'},formTitle:{fontSize:16,fontWeight:'800',color:'#251B2D'},saveTopButton:{backgroundColor:PURPLE,paddingHorizontal:17,paddingVertical:10,borderRadius:20},saveTopText:{fontSize:12,color:'#FFFFFF',fontWeight:'900'},saveBottomButton:{backgroundColor:PURPLE,paddingVertical:16,paddingHorizontal:20,borderRadius:15,alignItems:'center',marginTop:18,marginBottom:18,elevation:3,shadowColor:'#4B0BB5',shadowOpacity:0.2,shadowRadius:6,shadowOffset:{width:0,height:3}},saveBottomText:{fontSize:15,color:'#FFFFFF',fontWeight:'900'},field:{marginBottom:14},fieldLabel:{fontSize:11,fontWeight:'800',color:'#51465B',marginBottom:7},input:{backgroundColor:'white',borderWidth:1,borderColor:'#E8DFEF',borderRadius:12,padding:12,fontSize:13,color:'#251B2D'},twoCols:{flexDirection:'row',gap:10},imageActions:{flexDirection:'row',gap:10,marginBottom:17},photoGallery:{marginBottom:12},photoGalleryContent:{gap:10},photoTile:{width:104,height:116,position:'relative'},photoPreview:{width:104,height:104,borderRadius:13,backgroundColor:SOFT},coverBadge:{position:'absolute',left:6,bottom:6,backgroundColor:PURPLE,paddingHorizontal:7,paddingVertical:4,borderRadius:8},coverBadgeText:{fontSize:8,color:'#FFFFFF',fontWeight:'900'},makeCover:{fontSize:9,color:PURPLE,fontWeight:'800',textAlign:'center',marginTop:3},removePhoto:{position:'absolute',top:4,right:4,width:23,height:23,borderRadius:12,backgroundColor:'#FFFFFF',alignItems:'center',justifyContent:'center'},removePhotoText:{fontSize:17,color:'#D94B58',fontWeight:'900',lineHeight:20},imageBtn:{flex:1,backgroundColor:SOFT,padding:12,borderRadius:12,alignItems:'center'},imageBtnText:{color:PURPLE,fontSize:11,fontWeight:'800'},preview:{width:100,height:100,borderRadius:15,marginBottom:12},deleteBtn:{padding:14,alignItems:'center',marginTop:10},deleteText:{color:'#D94B58',fontWeight:'800'},
 dateSection:{marginTop:8,marginBottom:18,padding:14,backgroundColor:'#FFFFFF',borderRadius:18,borderWidth:1,borderColor:'#EEE7F2'},dateSectionHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:12},dateSectionTitle:{fontSize:15,fontWeight:'900',color:'#251B2D'},addDate:{fontSize:11,fontWeight:'900',color:PURPLE},dateEntryCard:{padding:12,backgroundColor:'#FBF8FD',borderRadius:14,borderWidth:1,borderColor:'#EEE7F2',marginBottom:12},dateEntryTop:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:11},dateEntryNumber:{fontSize:9,fontWeight:'900',letterSpacing:1.2,color:'#8A7A94'},removeDate:{fontSize:10,fontWeight:'800',color:'#D94B58'},dateTypeWrap:{flexDirection:'row',flexWrap:'wrap',gap:7,marginBottom:13},dateTypeChip:{paddingHorizontal:11,paddingVertical:9,borderRadius:20,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#E8DFEF'},dateTypeChipActive:{backgroundColor:PURPLE,borderColor:PURPLE},dateTypeText:{fontSize:10,fontWeight:'700',color:'#716879'},dateTypeTextActive:{color:'#FFFFFF'},noDates:{fontSize:11,color:'#82788A',lineHeight:17,paddingVertical:10},recurrenceBox:{backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#EEE7F2',borderRadius:12,padding:11,marginBottom:12},reminderBox:{backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#EEE7F2',borderRadius:12,padding:11,marginBottom:4},reminderToggle:{paddingVertical:4},reminderToggleText:{fontSize:11,fontWeight:'900',color:PURPLE},reminderOptions:{marginTop:10},reminderLabel:{fontSize:11,fontWeight:'800',color:'#51465B',marginBottom:8},reminderChoices:{flexDirection:'row',flexWrap:'wrap',gap:7},reminderChoice:{paddingHorizontal:10,paddingVertical:8,borderRadius:9,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#E8DFEF'},reminderChoiceActive:{backgroundColor:SOFT,borderColor:PURPLE},reminderChoiceText:{fontSize:10,color:'#716879',fontWeight:'700'},reminderChoiceTextActive:{color:PURPLE},reminderHint:{fontSize:10,color:'#716879',lineHeight:15,marginTop:6}
});
