// communities.tsx
import { Channel, Group, PersonalChat, StartСommunitiesData } from "@/dto/messenger";
import dayjs from "dayjs";
import 'dayjs/locale/ru';
import { useRef, useState } from "react";
import { Alert, Animated, Image, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

dayjs.locale('en');

const formatMessageTime = (dateString: string) => {
  const date = dayjs(dateString);
  const now = dayjs();
  
  if (date.isSame(now, 'day')) {
    return date.format('HH:mm');
  } else if (date.isSame(now, 'week')) {
    return date.format('dddd');
  } else {
    return date.format('DD.MM.YYYY');
  }
};

const truncateMessage = (message: string, maxLength: number = 45) => {
  if (!message) return "No messages yet";
  if (message.length <= maxLength) return message;
  return message.substring(0, maxLength) + '...';
};

export function СommunitiesList(props: {
  communities: StartСommunitiesData[];
  onClick: (community: StartСommunitiesData) => void;
  onBack?: () => void;
  onCreateCommunity?: (type: 'personal_chat' | 'group' | 'channel', name: string) => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [newCommunityType, setNewCommunityType] = useState<'personal_chat' | 'group' | 'channel'>('personal_chat');
  const [newCommunityName, setNewCommunityName] = useState('');
  const [isAtTop, setIsAtTop] = useState(true);
  
  const buttonAnim = useRef(new Animated.Value(1)).current;
  const searchAnim = useRef(new Animated.Value(1)).current;

  const filteredCommunities = props.communities.filter(community => {
    if (community.type === 'personal_chat') {
      const personalChat = community.communities as PersonalChat;
      const username = `User ${personalChat.user1_id === 'current_user' ? personalChat.user2_id : personalChat.user1_id}`;
      return username.toLowerCase().includes(searchQuery.toLowerCase());
    } else if (community.type === 'group') {
      const group = community.communities as Group;
      return group.name.toLowerCase().includes(searchQuery.toLowerCase());
    } else if (community.type === 'channel') {
      const channel = community.communities as Channel;
      return channel.name.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return false;
  });

  const sortedCommunities = [...filteredCommunities].sort((a, b) => 
    dayjs(b.sended_at).unix() - dayjs(a.sended_at).unix()
  );

  const handleCreateCommunity = () => {
    if (!newCommunityName.trim()) {
      Alert.alert('Error', 'Please enter a name');
      return;
    }
    
    props.onCreateCommunity?.(newCommunityType, newCommunityName);
    setModalVisible(false);
    setNewCommunityName('');
    setNewCommunityType('personal_chat');
  };

  const handleScroll = (event: any) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    const isTop = offsetY <= 50;
    
    if (isTop !== isAtTop) {
      setIsAtTop(isTop);
      
      // Анимация для кнопки создания
      Animated.spring(buttonAnim, {
        toValue: isTop ? 1 : 0,
        useNativeDriver: true,
        tension: 80,
        friction: 8,
      }).start();
      
      // Анимация для поля поиска
      Animated.spring(searchAnim, {
        toValue: isTop ? 1 : 0,
        useNativeDriver: true,
        tension: 80,
        friction: 8,
      }).start();
    }
  };

  return (
    <View style={styles.container}>
      {/* Анимированный поиск */}
      <Animated.View 
        style={[
          styles.searchWrapper,
          {
            transform: [
              {
                translateY: searchAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-100, 0],
                }),
              },
              {
                scale: searchAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.8, 1],
                }),
              },
            ],
            opacity: searchAnim,
          },
        ]}
      >
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search communities..."
            placeholderTextColor="#6b7280"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </Animated.View>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {sortedCommunities.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No communities found</Text>
            <Text style={styles.emptySubText}>Scroll up and tap + to create a new chat or channel</Text>
          </View>
        ) : (
          sortedCommunities.map((community, index) => (
            <TouchableOpacity 
              key={`${community.type}_${community.communities.id}_${index}`}
              onPress={() => props.onClick(community)}
              activeOpacity={0.7}
            >
              <СommunitiesCard communities={community} />
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* Анимированная плавающая кнопка создания */}
      <Animated.View 
        style={[
          styles.floatingButton,
          {
            transform: [
              {
                scale: buttonAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.8, 1],
                }),
              },
            ],
            opacity: buttonAnim,
          },
        ]}
      >
        <TouchableOpacity 
          style={styles.floatingButtonTouch}
          onPress={() => setModalVisible(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.floatingButtonText}>+</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Модальное окно создания сообщества */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Create New Community</Text>
            
            <View style={styles.typeSelector}>
              <TouchableOpacity 
                style={[
                  styles.typeButton,
                  newCommunityType === 'personal_chat' && styles.typeButtonActive
                ]}
                onPress={() => setNewCommunityType('personal_chat')}
              >
                <Text style={styles.typeButtonText}>👤 Personal</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[
                  styles.typeButton,
                  newCommunityType === 'group' && styles.typeButtonActive
                ]}
                onPress={() => setNewCommunityType('group')}
              >
                <Text style={styles.typeButtonText}>👥 Group</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[
                  styles.typeButton,
                  newCommunityType === 'channel' && styles.typeButtonActive
                ]}
                onPress={() => setNewCommunityType('channel')}
              >
                <Text style={styles.typeButtonText}>📢 Channel</Text>
              </TouchableOpacity>
            </View>
            
            <TextInput
              style={styles.modalInput}
              placeholder={
                newCommunityType === 'personal_chat' 
                  ? "Enter username" 
                  : newCommunityType === 'group' 
                  ? "Enter group name" 
                  : "Enter channel name"
              }
              placeholderTextColor="#6b7280"
              value={newCommunityName}
              onChangeText={setNewCommunityName}
              autoCapitalize="none"
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.modalButton, styles.createButtonModal]}
                onPress={handleCreateCommunity}
              >
                <Text style={styles.createButtonModalText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function СommunitiesCard(props: {communities: StartСommunitiesData}) {
  const { type, communities, last_message, sended_at } = props.communities;
  
  switch (type) {
    case "personal_chat": {
      const personalChat = communities as PersonalChat;
      const username = `User ${personalChat.user1_id === 'current_user' ? personalChat.user2_id : personalChat.user1_id}`;
      const avatarUrl = personalChat.avatar[0] !== undefined ? personalChat.avatar[0] :"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS_hkWMCbaE_m72r2zEd7wjFUJWDo7Iuj7-YQ&s";
      
      return (
        <View style={styles.cardContainer}>
          <View style={styles.personalChatContainer}>
            <View style={styles.avatarContainer}>
              <Image source={{ uri: avatarUrl }} style={styles.avatar} />
              <View style={styles.onlineBadge} />
            </View>
            
            <View style={styles.infoContainer}>
              <View style={styles.headerRow}>
                <Text style={styles.username}>{username}</Text>
                <Text style={styles.time}>{formatMessageTime(sended_at)}</Text>
              </View>
              
              <Text style={styles.lastMessage} numberOfLines={1}>
                {truncateMessage(last_message)}
              </Text>
            </View>
          </View>
        </View>
      );
    }
    
    case "group": {
      const group = communities as Group;
      
      return (
        <View style={styles.cardContainer}>
          <View style={styles.groupContainer}>
            <View style={styles.avatarContainer}>
              {group.avatar_links && group.avatar_links.startsWith('http') ? (
                <Image source={{ uri: group.avatar_links }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarPlaceholderText}>
                    {group.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={styles.typeBadge}>
                <Text style={styles.typeBadgeText}>👥</Text>
              </View>
            </View>
            
            <View style={styles.infoContainer}>
              <View style={styles.headerRow}>
                <Text style={styles.username}>{group.name}</Text>
                <Text style={styles.time}>{formatMessageTime(sended_at)}</Text>
              </View>
              
              <Text style={styles.lastMessage} numberOfLines={1}>
                {truncateMessage(last_message)}
              </Text>
            </View>
          </View>
        </View>
      );
    }
    
    case "channel": {
      const channel = communities as Channel;
      
      return (
        <View style={styles.cardContainer}>
          <View style={styles.chanelContainer}>
            <View style={styles.avatarContainer}>
              {channel.icon_url && channel.icon_url.startsWith('http') ? (
                <Image source={{ uri: channel.icon_url }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarPlaceholderText}>
                    {channel.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={styles.typeBadge}>
                <Text style={styles.typeBadgeText}>📢</Text>
              </View>
            </View>
            
            <View style={styles.infoContainer}>
              <View style={styles.headerRow}>
                <Text style={styles.username}>{channel.name}</Text>
                <Text style={styles.time}>{formatMessageTime(sended_at)}</Text>
              </View>
              
              <Text style={styles.lastMessage} numberOfLines={1}>
                {truncateMessage(last_message)}
              </Text>
              
              {channel.description && (
                <Text style={styles.channelDescription} numberOfLines={1}>
                  {channel.description}
                </Text>
              )}
            </View>
          </View>
        </View>
      );
    }
    
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: 135,
    backgroundColor: '#0a0c10',
  },
  
  searchWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    backgroundColor: '#0a0c10',
    paddingTop: 15,
  },
  
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  
  searchInput: {
    flex: 1,
    backgroundColor: '#14181f',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: 'MyCustomFont',
    color: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 30,
    paddingTop: 80,
  },
  
  cardContainer: {
    marginBottom: 12,
    borderRadius: 16,
    backgroundColor: '#14181f',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  
  personalChatContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  
  groupContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  
  chanelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  
  avatarPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#4ecdc4',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  
  avatarPlaceholderText: {
    fontSize: 22,
    fontWeight: '600',
    color: '#0a0c10',
  },
  
  onlineBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#4ecdc4',
    borderWidth: 2,
    borderColor: '#14181f',
  },
  
  typeBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#14181f',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  
  typeBadgeText: {
    fontSize: 12,
  },
  
  infoContainer: {
    flex: 1,
  },
  
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  
  username: {
    fontSize: 16,
    fontFamily: 'MyCustomFont',
    color: '#ffffff',
    fontWeight: '600',
    letterSpacing: 0.3,
    flex: 1,
  },
  
  time: {
    fontSize: 12,
    fontFamily: 'MyCustomFont',
    color: '#6b7280',
    letterSpacing: 0.2,
    marginLeft: 8,
  },
  
  lastMessage: {
    fontSize: 13,
    fontFamily: 'MyCustomFont',
    color: '#8b8f9c',
    letterSpacing: 0.2,
    lineHeight: 18,
  },
  
  channelDescription: {
    fontSize: 11,
    fontFamily: 'MyCustomFont',
    color: '#5a5f6e',
    marginTop: 4,
    letterSpacing: 0.2,
  },
  
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  
  emptyText: {
    fontSize: 16,
    fontFamily: 'MyCustomFont',
    color: '#6b7280',
    marginBottom: 8,
  },
  
  emptySubText: {
    fontSize: 14,
    fontFamily: 'MyCustomFont',
    color: '#4a4f5e',
  },
  
  floatingButton: {
    position: 'absolute',
    bottom: 60,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#4ecdc4',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  
  floatingButtonTouch: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  floatingButtonText: {
    fontSize: 32,
    color: '#0a0c10',
    fontWeight: '600',
    marginTop: -2,
  },
  
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  modalContent: {
    width: '80%',
    backgroundColor: '#14181f',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  
  modalTitle: {
    fontSize: 20,
    fontFamily: 'MyCustomFont',
    color: '#ffffff',
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 20,
  },
  
  typeSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  
  typeButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
  },
  
  typeButtonActive: {
    backgroundColor: '#4ecdc4',
  },
  
  typeButtonText: {
    fontSize: 14,
    fontFamily: 'MyCustomFont',
    color: '#ffffff',
  },
  
  modalInput: {
    backgroundColor: '#0a0c10',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    fontFamily: 'MyCustomFont',
    color: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 20,
  },
  
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  
  modalButton: {
    flex: 1,
    paddingVertical: 12,
  }
})
