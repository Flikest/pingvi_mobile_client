import Feather from '@expo/vector-icons/Feather';
import dayjs from "dayjs";
import 'dayjs/locale/ru';
import { useRef, useState } from "react";
import { Animated, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Channel, Group, PersonalChat, StartСommunitiesData } from "../../../dto/messenger";
import { CreateCommunity } from "../modals/createCommunity";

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

const truncateName = (name: string, maxLength: number = 20) => {
  if (name.length <= maxLength) return name;
  return name.substring(0, maxLength) + '...';
};

export function CommunitiesList(props: {
  communities: StartСommunitiesData[];
  onClick: (community: StartСommunitiesData) => void;
  onCreateCommunity?: (type: 'group' | 'channel', name: string) => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalVisible, setIsModalVisible] = useState<boolean>(false);
  const [isAtTop, setIsAtTop] = useState(true);
  const [isFocused, setIsFocused] = useState(false);
  
  const buttonAnim = useRef(new Animated.Value(1)).current;
  const searchAnim = useRef(new Animated.Value(1)).current;
  const inputAnim = useRef(new Animated.Value(0)).current;

  const filteredCommunities = props.communities.filter(community => {
    if (community.type === 'personal_chat') {
      const personalChat = community.communities as PersonalChat;
      const username = `${personalChat.user_id}`;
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

  const handleScroll = (event: any) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    const isTop = offsetY <= 50;
    
    if (isTop !== isAtTop) {
      setIsAtTop(isTop);
      
      Animated.spring(buttonAnim, {
        toValue: isTop ? 1 : 0,
        useNativeDriver: true,
        tension: 80,
        friction: 8,
      }).start();
      
      Animated.spring(searchAnim, {
        toValue: isTop ? 1 : 0,
        useNativeDriver: true,
        tension: 80,
        friction: 8,
      }).start();
    }
  };

  const handleCreateCommunity = (type: 'group' | 'channel', data: any) => {
    console.log('Created:', type, data);
    if (props.onCreateCommunity) {
      props.onCreateCommunity(type, data.name);
    }
  };

  const handleFocus = () => {
    setIsFocused(true);
    Animated.spring(inputAnim, {
      toValue: 1,
      useNativeDriver: false,
      tension: 80,
      friction: 8,
    }).start();
  };

  const handleBlur = () => {
    setIsFocused(false);
    Animated.spring(inputAnim, {
      toValue: 0,
      useNativeDriver: false,
      tension: 80,
      friction: 8,
    }).start();
  };

  return (
    <View style={styles.container}>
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
          <Animated.View 
            style={[
              styles.searchInputWrapper,
              {
                borderColor: inputAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['rgba(255,255,255,0.06)', '#4ecdc4']
                }),
                shadowOpacity: inputAnim,
                shadowRadius: inputAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 12]
                }),
              }
            ]}
          >
            <Feather 
              name="search" 
              size={20} 
              color={isFocused ? '#4ecdc4' : '#6b7280'} 
              style={styles.searchIcon} 
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search communities..."
              placeholderTextColor="#6b7280"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onFocus={handleFocus}
              onBlur={handleBlur}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearButton}>
                <Feather name="x" size={18} color="#6b7280" />
              </TouchableOpacity>
            )}
          </Animated.View>
          
          <TouchableOpacity 
            style={styles.filterButton} 
            activeOpacity={0.7}
          >
            <Feather 
              name="filter" 
              size={22} 
              color={searchQuery.length > 0 ? '#4ecdc4' : '#ffffff'} 
            />
          </TouchableOpacity>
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
            <Text style={styles.emptySubText}>Tap + to create a new chat or channel</Text>
          </View>
        ) : (
          sortedCommunities.map((community, index) => (
            <TouchableOpacity 
              key={`${community.type}_${community.communities.id}_${index}`}
              onPress={() => props.onClick(community)}
              activeOpacity={0.7}
            >
              <CommunitiesCard communities={community} />
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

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
          activeOpacity={0.8}
          onPress={() => setIsModalVisible(true)}
        >
          <Text style={styles.floatingButtonText}>+</Text>
        </TouchableOpacity>
      </Animated.View>

      <CreateCommunity
        visible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        onCreate={handleCreateCommunity}
      />
    </View>
  );
}

function CommunitiesCard(props: {communities: StartСommunitiesData}) {
  const { type, communities, last_message, sended_at } = props.communities;
  
  switch (type) {
    case "personal_chat": {
      const personalChat = communities as PersonalChat;
      const username = `${personalChat.name}`;
      const avatarUrl = personalChat.avatar[0] !== undefined ? personalChat.avatar[0] : "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS_hkWMCbaE_m72r2zEd7wjFUJWDo7Iuj7-YQ&s";
      
      return (
        <View style={styles.cardContainer}>
          <View style={styles.personalChatContainer}>
            <View style={styles.avatarContainer}>
              <Image source={{ uri: avatarUrl }} style={styles.avatarCircle} />
              <View style={styles.onlineBadge} />
            </View>
            
            <View style={styles.infoContainer}>
              <View style={styles.headerRow}>
                <Text style={styles.username} numberOfLines={1}>
                  {truncateName(username)}
                </Text>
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
              {group.avatar_links && group.avatar_links[0].startsWith('http') ? (
                <Image source={{ uri: group.avatar_links[0] }} style={styles.avatarCircle} />
              ) : (
                <View style={styles.avatarPlaceholderCircle}>
                  <Text style={styles.avatarPlaceholderText}>
                    {group.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
            </View>
            
            <View style={styles.infoContainer}>
              <View style={styles.headerRow}>
                <Text style={styles.username} numberOfLines={1}>
                  {truncateName(group.name)}
                </Text>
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
                <Image source={{ uri: channel.icon_url }} style={styles.avatarSquare} />
              ) : (
                <View style={styles.avatarPlaceholderSquare}>
                  <Text style={styles.avatarPlaceholderText}>
                    {channel.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
            </View>
            
            <View style={styles.infoContainer}>
              <View style={styles.headerRow}>
                <Text style={styles.username} numberOfLines={1}>
                  {truncateName(channel.name)}
                </Text>
                <Text style={styles.time}>{formatMessageTime(sended_at)}</Text>
              </View>
              
              <Text style={styles.lastMessage} numberOfLines={1}>
                {truncateMessage(last_message)}
              </Text>
              
              {channel.description && (
                <Text style={styles.channelDescription} numberOfLines={1}>
                  {truncateMessage(channel.description, 35)}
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
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  
  searchInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#14181f',
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 48,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    shadowColor: '#4ecdc4',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  
  searchIcon: {
    marginRight: 12,
  },
  
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'MyCustomFont',
    color: '#ffffff',
    paddingVertical: 12,
    paddingHorizontal: 0,
  },
  
  clearButton: {
    padding: 4,
    marginLeft: 4,
  },
  
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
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
    minHeight: 84, // Фиксированная минимальная высота
  },
  
  groupContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    minHeight: 84,
  },
  
  chanelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    minHeight: 84,
  },
  
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
    flexShrink: 0, // Аватар не сжимается
  },
  
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  
  avatarPlaceholderCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#4ecdc4',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  avatarSquare: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  
  avatarPlaceholderSquare: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: '#4ecdc4',
    justifyContent: 'center',
    alignItems: 'center',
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
  
  infoContainer: {
    flex: 1,
    minWidth: 0, // Важно для правильного обрезания текста
  },
  
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  
  username: {
    fontSize: 15,
    fontFamily: 'MyCustomFont',
    color: '#ffffff',
    fontWeight: '600',
    letterSpacing: 0.3,
    flex: 1,
    marginRight: 8,
  },
  
  time: {
    fontSize: 12,
    fontFamily: 'MyCustomFont',
    color: '#6b7280',
    letterSpacing: 0.2,
    flexShrink: 0, // Время не сжимается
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
    marginTop: 2,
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
});
