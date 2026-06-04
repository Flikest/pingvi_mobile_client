import { Group, PersonalChat } from '@/dto/messenger';
import dayjs from 'dayjs';
import 'dayjs/locale/ru';
import { Channel } from 'node:diagnostics_channel';
import { useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SvgUri } from 'react-native-svg';

dayjs.locale('en');

// Типы данных
export type communities = {
  type: string
  comunity: PersonalChat | Group | Channel
}

interface ChatListProps {
  chats: PersonalChat[];
  onChatPress?: (chatId: string) => void;
  onCreateChat?: (username: string) => void;
  onSearch?: (query: string) => void;
  onMenuPress?: () => void;
}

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
  if (message.length <= maxLength) return message;
  return message.substring(0, maxLength) + '...';
};

export function ChatList({ 
  chats = [], 
  onChatPress, 
  onCreateChat,
  onSearch,
  onMenuPress 
}: ChatListProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [newChatUsername, setNewChatUsername] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAtTop, setIsAtTop] = useState(true);
  
  const buttonAnim = useRef(new Animated.Value(1)).current;
  const searchAnim = useRef(new Animated.Value(1)).current; // Добавляем анимацию для поиска
  
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (onSearch) {
      onSearch(query);
    }
  };

  const filteredChats = onSearch 
    ? chats 
    : chats.filter(chat => 
        chat.username.toLowerCase().includes(searchQuery.toLowerCase())
      );

  const handleCreateChat = () => {
    if (newChatUsername.trim() === '') {
      Alert.alert('Error', 'Please enter username');
      return;
    }
    
    onCreateChat?.(newChatUsername);
    setModalVisible(false);
    setNewChatUsername('');
  };

  const handleScroll = (event: any) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    const isTop = offsetY <= 50;
    
    if (isTop !== isAtTop) {
      setIsAtTop(isTop);
      
      // Анимация для кнопки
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

  const sortedChats = [...filteredChats].sort((a, b) => 
    dayjs(b.lastMessageTime).unix() - dayjs(a.lastMessageTime).unix()
  );

  return (
    <View style={styles.mainContainer}>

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
            placeholder="Search pingvi"
            placeholderTextColor="#6b7280"
            value={searchQuery}
            onChangeText={handleSearch}
          />
          <TouchableOpacity 
            style={styles.menuButton} 
            onPress={onMenuPress}
            activeOpacity={0.7}
          >
            <View style={styles.burgerIcon}>
              <View style={styles.burgerLine} />
              <View style={styles.burgerLine} />
              <View style={styles.burgerLine} />
            </View>
          </TouchableOpacity>
        </View>
      </Animated.View>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {sortedChats.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Start a dialogue with someone</Text>
          </View>
        ) : (
          sortedChats.map((chat) => (
            <ChatCard 
              key={chat.id} 
              chat={chat} 
              onPress={() => onChatPress?.(chat.id)}
            />
          ))
        )}
      </ScrollView>

      {/* Плавающая кнопка создания чата */}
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

      {/* Модальное окно создания чата */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>New Chat</Text>
            
            <TextInput
              style={styles.modalInput}
              placeholder="Enter username"
              placeholderTextColor="#6b7280"
              value={newChatUsername}
              onChangeText={setNewChatUsername}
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
                onPress={handleCreateChat}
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


function ChatCard({ chat, onPress }: { chat: Chat; onPress: () => void }) {
  const isUnread = (chat.unreadCount || 0) > 0;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
      <View style={styles.cardWrapper}>
        <View style={styles.cardContent}>
          <View style={styles.row}>
            {/* Аватарка */}
            <View style={styles.avatarContainer}>
              {chat.avatar.startsWith('http') ? (
                <Image 
                  source={{ uri: chat.avatar }} 
                  style={styles.avatar}
                />
              ) : (
                <SvgUri 
                  uri={chat.avatar} 
                  width={48} 
                  height={48} 
                />
              )}
              {chat.isOnline && (
                <View style={styles.onlineBadge} />
              )}
            </View>

            {/* Информация о чате */}
            <View style={styles.chatInfo}>
              <View style={styles.headerRow}>
                <Text style={[styles.username, isUnread && styles.unreadText]}>
                  {chat.username}
                </Text>
                <Text style={[styles.time, isUnread && styles.unreadTime]}>
                  {formatMessageTime(chat.lastMessageTime)}
                </Text>
              </View>
              
              <View style={styles.messageRow}>
                <Text 
                  style={[
                    styles.lastMessage, 
                    isUnread && styles.unreadMessage
                  ]}
                  numberOfLines={1}
                >
                  {truncateMessage(chat.lastMessage)}
                </Text>
                
                {isUnread && (
                  <View style={styles.unreadBadge}>
                    <Text style={styles.unreadCount}>
                      {chat.unreadCount}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    paddingTop: 150,
    backgroundColor: '#0a0c10',
  },

  searchWrapper: {
    position: 'absolute',
    top: 150,
    left: 0,
    right: 0,
    zIndex: 10,
    backgroundColor: '#0a0c10',
  },

  searchContainer: {
    display: "flex",
    flexDirection: "row",
    paddingHorizontal: 16,
    marginBottom: 0,
  },

  searchInput: {
    flex: 1,
    backgroundColor: '#14181f',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: 'MyCustomFont',
    color: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },

  menuButton: {
    padding: 8,
    marginLeft: 12,
    backgroundColor: '#14181f',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },

  burgerIcon: {
    width: 20,
    height: 14,
    justifyContent: 'space-between',
  },

  burgerLine: {
    width: 20,
    height: 2,
    backgroundColor: '#ffffff',
    borderRadius: 1,
  },

  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
    paddingTop: 55,
  },

  cardWrapper: {
    marginBottom: 8,
    borderRadius: 20,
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

  cardContent: {
    padding: 16,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },

  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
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

  chatInfo: {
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
  },

  time: {
    fontSize: 12,
    fontFamily: 'MyCustomFont',
    color: '#6b7280',
    letterSpacing: 0.2,
  },

  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  lastMessage: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'MyCustomFont',
    color: '#8b8f9c',
    letterSpacing: 0.2,
  },

  unreadText: {
    color: '#ffffff',
    fontWeight: '700',
  },

  unreadTime: {
    color: '#4ecdc4',
    fontWeight: '600',
  },

  unreadMessage: {
    color: '#ffffff',
    fontWeight: '500',
  },

  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#4ecdc4',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    marginLeft: 8,
  },

  unreadCount: {
    fontSize: 11,
    fontFamily: 'MyCustomFont',
    color: '#0a0c10',
    fontWeight: '700',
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
    borderRadius: 12,
    alignItems: 'center',
  },

  cancelButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },

  cancelButtonText: {
    fontSize: 16,
    fontFamily: 'MyCustomFont',
    color: '#8b8f9c',
  },

  createButtonModal: {
    backgroundColor: '#4ecdc4',
  },

  createButtonModalText: {
    fontSize: 16,
    fontFamily: 'MyCustomFont',
    color: '#0a0c10',
    fontWeight: '600',
  },
});
