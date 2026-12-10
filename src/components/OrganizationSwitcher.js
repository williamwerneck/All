import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { PURPLE, SOFT } from '../theme/colors';

export default function OrganizationSwitcher({ organizations, activeOrganization, onSelect, compact = false }) {
  const [visible, setVisible] = React.useState(false);

  return <>
    <TouchableOpacity style={[s.trigger, compact && s.compactTrigger]} onPress={() => setVisible(true)} accessibilityRole="button" accessibilityLabel="Trocar organização">
      <View style={[s.dot, compact && s.compactDot]}/>
      <View style={s.triggerText}>
        <Text style={[s.eyebrow, compact && s.compactEyebrow]}>ESPAÇO ATIVO</Text>
        <Text style={[s.name, compact && s.compactName]}>{activeOrganization?.name || 'Selecionar organização'}</Text>
      </View>
      <Text style={[s.chevron, compact && s.compactChevron]}>⌄</Text>
    </TouchableOpacity>
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
      <View style={s.backdrop}>
        <TouchableOpacity style={s.scrim} activeOpacity={1} onPress={() => setVisible(false)}/>
        <View style={s.sheet}>
          <Text style={s.title}>Suas organizações</Text>
          <Text style={s.subtitle}>Cada organização mantém seus próprios itens e informações.</Text>
          {organizations.map(organization => {
            const selected = organization.id === activeOrganization?.id;
            return <TouchableOpacity key={organization.id} style={[s.option, selected && s.optionSelected]} onPress={() => { onSelect(organization); setVisible(false); }}>
              <View style={[s.optionIcon, selected && s.optionIconSelected]}><Text style={[s.optionIconText, selected && s.optionIconTextSelected]}>{organization.type === 'commercial' ? '▦' : '⌂'}</Text></View>
              <View style={s.optionText}><Text style={s.optionName}>{organization.name}</Text><Text style={s.optionMeta}>{organization.type === 'commercial' ? 'Espaço comercial' : 'Espaço pessoal e familiar'}</Text></View>
              {selected ? <Text style={s.check}>✓</Text> : null}
            </TouchableOpacity>;
          })}
          <TouchableOpacity style={s.close} onPress={() => setVisible(false)}><Text style={s.closeText}>Fechar</Text></TouchableOpacity>
        </View>
      </View>
    </Modal>
  </>;
}

const s=StyleSheet.create({
 trigger:{marginHorizontal:16,marginTop:9,marginBottom:10,paddingHorizontal:14,paddingVertical:12,backgroundColor:'#F7F0FC',borderRadius:16,borderWidth:1,borderColor:'#E8D8F2',flexDirection:'row',alignItems:'center'},
 compactTrigger:{marginHorizontal:0,marginTop:0,marginBottom:14,paddingHorizontal:11,paddingVertical:7,backgroundColor:'rgba(255,255,255,0.10)',borderColor:'rgba(255,255,255,0.22)',borderRadius:11},
 compactDot:{width:7,height:7,borderRadius:4,backgroundColor:'#EAD8F7',borderWidth:0,marginRight:8},
 compactEyebrow:{fontSize:7,color:'#E4D0F3',letterSpacing:0.9},
 compactName:{fontSize:11,color:'#FFFFFF',marginTop:1},
 compactChevron:{fontSize:17,color:'#FFFFFF'},
 dot:{width:10,height:10,borderRadius:5,backgroundColor:PURPLE,marginRight:11,borderWidth:2,borderColor:'#E4CFF3'},triggerText:{flex:1},eyebrow:{fontSize:8,fontWeight:'900',letterSpacing:1.1,color:'#8C7899'},name:{fontSize:13,fontWeight:'900',color:'#251B2D',marginTop:3},chevron:{fontSize:21,color:PURPLE,paddingHorizontal:5,fontWeight:'700'},
 backdrop:{flex:1,justifyContent:'center',padding:22,backgroundColor:'rgba(30,18,38,0.35)'},scrim:{...StyleSheet.absoluteFillObject},sheet:{backgroundColor:'white',borderRadius:22,padding:20},title:{fontSize:18,fontWeight:'900',color:'#251B2D'},subtitle:{fontSize:11,color:'#716879',lineHeight:16,marginTop:6,marginBottom:16},
 option:{flexDirection:'row',alignItems:'center',padding:13,borderRadius:15,borderWidth:1,borderColor:'#F0EAF4',marginBottom:9},optionSelected:{backgroundColor:'#FBF7FE',borderColor:'#DCC5EE'},optionIcon:{width:38,height:38,borderRadius:12,backgroundColor:'#F5EDFA',alignItems:'center',justifyContent:'center',marginRight:11},optionIconSelected:{backgroundColor:SOFT},optionIconText:{fontSize:19,color:'#9A8FA2'},optionIconTextSelected:{color:PURPLE},optionText:{flex:1},optionName:{fontSize:13,fontWeight:'800',color:'#251B2D'},optionMeta:{fontSize:10,color:'#8D8295',marginTop:3},check:{fontSize:17,color:PURPLE,fontWeight:'900'},close:{alignItems:'center',padding:12,marginTop:3},closeText:{fontSize:12,fontWeight:'800',color:PURPLE}
});
