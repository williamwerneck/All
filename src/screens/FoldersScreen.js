import React, { useMemo, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View, TextInput, Modal, StyleSheet } from 'react-native';
import Header from '../components/Header';
import { PURPLE, SOFT } from '../theme/colors';

export default function FoldersScreen({ folders, items, onAddFolder, onToggleItem }) {
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [createVisible, setCreateVisible] = useState(false);
  const [folderName, setFolderName] = useState('');
  const currentFolder = folders.find(folder => folder.id === currentFolderId) || null;
  const childFolders = useMemo(
    () => folders.filter(folder => folder.parentId === currentFolderId),
    [folders, currentFolderId]
  );
  const linkedIds = new Set(currentFolder?.itemIds || []);
  const currentItems = currentFolder ? items.filter(item => linkedIds.has(item.id)) : [];
  const availableItems = currentFolder ? items.filter(item => !linkedIds.has(item.id)) : [];

  const create = () => {
    const name = folderName.trim();
    if (!name) return;
    onAddFolder(name, currentFolderId);
    setFolderName('');
    setCreateVisible(false);
  };

  return <>
    <ScrollView contentContainerStyle={s.content}>
      <Header title="Minhas pastas" sub="Organize seus itens em pastas e subpastas." onAdd={() => setCreateVisible(true)}/>
      {currentFolder ? <TouchableOpacity style={s.back} onPress={() => setCurrentFolderId(currentFolder.parentId || null)}>
        <Text style={s.backText}>‹  {currentFolder.parentId ? 'Voltar à pasta anterior' : 'Todas as pastas'}</Text>
      </TouchableOpacity> : null}
      <View style={s.currentHeading}>
        <Text style={s.heading}>{currentFolder ? currentFolder.name : 'Pastas da organização'}</Text>
        <Text style={s.count}>{childFolders.length} {childFolders.length === 1 ? 'pasta' : 'pastas'}</Text>
      </View>
      {childFolders.map(folder => <TouchableOpacity key={folder.id} style={s.folderCard} onPress={() => setCurrentFolderId(folder.id)}>
        <View style={s.folderIcon}><Text style={s.folderGlyph}>▰</Text></View>
        <View style={s.folderText}><Text style={s.folderName}>{folder.name}</Text><Text style={s.folderMeta}>{folder.itemIds.length} itens · {folders.filter(child => child.parentId === folder.id).length} subpastas</Text></View>
        <Text style={s.chevron}>›</Text>
      </TouchableOpacity>)}
      {!currentFolder && folders.length === 0 ? <View style={s.empty}><Text style={s.emptyTitle}>Nenhuma pasta criada</Text><Text style={s.emptyText}>Crie pastas para organizar seus itens sem duplicar os cadastros.</Text></View> : null}
      {currentFolder ? <>
        <View style={s.sectionRow}><Text style={s.sectionTitle}>Itens nesta pasta</Text><Text style={s.count}>{currentItems.length}</Text></View>
        {currentItems.map(item => <TouchableOpacity key={item.id} style={s.itemRow} onPress={() => onToggleItem(currentFolder.id, item.id)}>
          <View style={s.checked}><Text style={s.checkedText}>✓</Text></View><Text style={s.itemName}>{item.name}</Text><Text style={s.remove}>Remover</Text>
        </TouchableOpacity>)}
        <Text style={s.sectionTitle}>Adicionar itens</Text>
        {availableItems.map(item => <TouchableOpacity key={item.id} style={s.itemRow} onPress={() => onToggleItem(currentFolder.id, item.id)}>
          <View style={s.unchecked}/><Text style={s.itemName}>{item.name}</Text><Text style={s.add}>Adicionar</Text>
        </TouchableOpacity>)}
        {availableItems.length === 0 && currentItems.length === 0 ? <Text style={s.emptyText}>Cadastre itens nesta organização para adicioná-los à pasta.</Text> : null}
      </> : null}
    </ScrollView>
    <Modal visible={createVisible} transparent animationType="fade" onRequestClose={() => setCreateVisible(false)}>
      <View style={s.modalBackdrop}><View style={s.modalCard}>
        <Text style={s.modalTitle}>{currentFolder ? 'Nova subpasta' : 'Nova pasta'}</Text>
        <Text style={s.modalSub}>{currentFolder ? 'Será criada dentro de ' + currentFolder.name + '.' : 'Crie uma pasta para esta organização.'}</Text>
        <TextInput style={s.input} value={folderName} onChangeText={setFolderName} placeholder="Nome da pasta" autoFocus/>
        <View style={s.modalActions}><TouchableOpacity onPress={() => setCreateVisible(false)} style={s.modalCancel}><Text style={s.modalCancelText}>Cancelar</Text></TouchableOpacity><TouchableOpacity onPress={create} style={s.modalConfirm}><Text style={s.modalConfirmText}>Criar pasta</Text></TouchableOpacity></View>
      </View></View>
    </Modal>
  </>;
}

const s=StyleSheet.create({
 content:{padding:20,paddingBottom:32},back:{marginBottom:12},backText:{fontSize:12,color:PURPLE,fontWeight:'800'},currentHeading:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:12},heading:{fontSize:15,fontWeight:'900',color:'#251B2D'},count:{fontSize:10,color:'#8D8295'},
 folderCard:{flexDirection:'row',alignItems:'center',backgroundColor:'white',padding:14,borderRadius:15,marginBottom:9,borderWidth:1,borderColor:'#F0EAF4'},folderIcon:{width:40,height:40,borderRadius:12,backgroundColor:SOFT,alignItems:'center',justifyContent:'center',marginRight:12},folderGlyph:{fontSize:21,color:PURPLE},folderText:{flex:1},folderName:{fontSize:13,fontWeight:'800',color:'#251B2D'},folderMeta:{fontSize:10,color:'#8D8295',marginTop:4},chevron:{fontSize:24,color:'#A89EAF'},
 sectionRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:14,marginBottom:8},sectionTitle:{fontSize:13,fontWeight:'900',color:'#51465B',marginTop:14,marginBottom:8},itemRow:{flexDirection:'row',alignItems:'center',backgroundColor:'white',padding:12,borderRadius:12,marginBottom:7,borderWidth:1,borderColor:'#F0EAF4'},itemName:{flex:1,fontSize:12,fontWeight:'700',color:'#251B2D'},checked:{width:20,height:20,borderRadius:6,backgroundColor:PURPLE,alignItems:'center',justifyContent:'center',marginRight:10},checkedText:{fontSize:12,color:'white',fontWeight:'900'},unchecked:{width:20,height:20,borderRadius:6,borderWidth:1.5,borderColor:'#CFC3D8',marginRight:10},remove:{fontSize:10,color:'#D94B58',fontWeight:'800'},add:{fontSize:10,color:PURPLE,fontWeight:'800'},
 empty:{alignItems:'center',padding:24,backgroundColor:'white',borderRadius:16,borderWidth:1,borderColor:'#F0EAF4'},emptyTitle:{fontWeight:'800',color:'#251B2D',fontSize:13},emptyText:{color:'#716879',fontSize:11,textAlign:'center',marginTop:6,lineHeight:16},
 modalBackdrop:{flex:1,justifyContent:'center',padding:22,backgroundColor:'rgba(30,18,38,0.35)'},modalCard:{backgroundColor:'white',borderRadius:20,padding:20},modalTitle:{fontSize:17,fontWeight:'900',color:'#251B2D'},modalSub:{fontSize:11,color:'#716879',marginTop:5,marginBottom:15},input:{borderWidth:1,borderColor:'#E8DFEF',borderRadius:12,padding:12,fontSize:13,color:'#251B2D'},modalActions:{flexDirection:'row',justifyContent:'flex-end',alignItems:'center',marginTop:17,gap:10},modalCancel:{padding:11},modalCancelText:{fontSize:12,color:'#716879',fontWeight:'700'},modalConfirm:{paddingHorizontal:15,paddingVertical:11,borderRadius:11,backgroundColor:PURPLE},modalConfirmText:{fontSize:12,color:'white',fontWeight:'800'}
});
