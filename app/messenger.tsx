import { Chat, ChatList } from '@/components/ui/chats/chats';
import { ChatView } from '@/components/ui/chatView/chatView';
import { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';

const mockChatsData: Chat[] = [
  {
    id: '1',
    avatar: 'https://randomuser.me/api/portraits/women/1.jpg',
    username: 'Анна Иванова',
    lastMessage: 'Привет! Как дела?',
    lastMessageTime: '2024-01-20T14:30:00.000Z',
    isOnline: true,
    unreadCount: 2,
  },
  {
    id: '2',
    avatar: 'https://randomuser.me/api/portraits/men/2.jpg',
    username: 'Максим Петров',
    lastMessage: 'Скинь проект, посмотрю',
    lastMessageTime: '2024-01-20T13:15:00.000Z',
    isOnline: false,
    unreadCount: 0,
  },
  {
    id: '3',
    avatar: 'https://randomuser.me/api/portraits/women/3.jpg',
    username: 'Елена Смирнова',
    lastMessage: 'Спасибо за помощь!',
    lastMessageTime: '2024-01-20T10:45:00.000Z',
    isOnline: true,
    unreadCount: 5,
  },
  {
    id: '4',
    avatar: 'https://randomuser.me/api/portraits/men/4.jpg',
    username: 'Дмитрий Козлов',
    lastMessage: 'Когда встречаемся?',
    lastMessageTime: '2024-01-19T22:30:00.000Z',
    isOnline: false,
    unreadCount: 0,
  },
  {
    id: '5',
    avatar: 'https://randomuser.me/api/portraits/women/5.jpg',
    username: 'Ольга Новикова',
    lastMessage: 'Отличная идея! 🔥',
    lastMessageTime: '2024-01-19T18:20:00.000Z',
    isOnline: true,
    unreadCount: 1,
  },
  {
    id: '6',
    avatar: 'https://randomuser.me/api/portraits/men/6.jpg',
    username: 'Алексей Федоров',
    lastMessage: 'Договорились, жду',
    lastMessageTime: '2024-01-18T09:15:00.000Z',
    isOnline: false,
    unreadCount: 0,
  },
  {
    id: '7',
    avatar: 'https://randomuser.me/api/portraits/men/6.jpg',
    username: 'Алексей Федоров',
    lastMessage: 'Договорились, жду',
    lastMessageTime: '2024-01-18T09:15:00.000Z',
    isOnline: false,
    unreadCount: 0,
  },
  {
    id: '8',
    avatar: 'https://randomuser.me/api/portraits/men/6.jpg',
    username: 'Алексей Федоров',
    lastMessage: 'Договорились, жду',
    lastMessageTime: '2024-01-18T09:15:00.000Z',
    isOnline: false,
    unreadCount: 0,
  },
  {
    id: '9',
    avatar: 'https://randomuser.me/api/portraits/men/6.jpg',
    username: 'Алексей Федоров',
    lastMessage: 'Договорились, жду',
    lastMessageTime: '2024-01-18T09:15:00.000Z',
    isOnline: false,
    unreadCount: 0,
  },
  {
    id: '10',
    avatar: 'https://randomuser.me/api/portraits/men/6.jpg',
    username: 'Алексей Федоров',
    lastMessage: 'Договорились, жду',
    lastMessageTime: '2024-01-18T09:15:00.000Z',
    isOnline: false,
    unreadCount: 0,
  },
  {
    id: '11',
    avatar: 'https://randomuser.me/api/portraits/men/6.jpg',
    username: 'Алексей Федоров',
    lastMessage: 'Договорились, жду',
    lastMessageTime: '2024-01-18T09:15:00.000Z',
    isOnline: false,
    unreadCount: 0,
  },
];

function Messenger() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchChats = async () => {
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      
      setChats(mockChatsData);
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to load chats');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateChat = async (username: string) => {
    try {
      await new Promise(resolve => setTimeout(resolve, 500));

      const newChat: Chat = {
        id: String(Date.now()),
        avatar: `https://randomuser.me/api/portraits/${Math.random() > 0.5 ? 'men' : 'women'}/${Math.floor(Math.random() * 100)}.jpg`,
        username: username,
        lastMessage: 'Напишите ваше первое сообщение',
        lastMessageTime: new Date().toISOString(),
        isOnline: Math.random() > 0.5,
        unreadCount: 0,
      };

      setChats(prev => [newChat, ...prev]);
      Alert.alert('Success', `Chat with ${username} created`);
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to create chat');
    }
  };

  const handleSearch = async (query: string) => {
    if (query.trim() === '') {
      fetchChats();
    } else {
      await new Promise(resolve => setTimeout(resolve, 300));
      const filtered = mockChatsData.filter(chat => 
        chat.username.toLowerCase().includes(query.toLowerCase())
      );
      setChats(filtered);
    }
  };

  useEffect(() => {
    fetchChats();
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0a0c10', justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: '#ffffff', fontFamily: 'MyCustomFont' }}>Loading chats...</Text>
      </View>
    );
  }

  return (
    <View>
        <ChatList 
          chats={chats}
          onChatPress={(chatId) => {
            console.log('Open chat:', chatId);
            Alert.alert('Open Chat', `Opening chat ${chatId}`);
          }}
          onCreateChat={handleCreateChat}
          onSearch={handleSearch}
        />

        <ChatView 
            chat={}
            currentUserId="user123"
            onBack={() => console.log('Menu')}
            onMenuPress={() => console.log('Menu')}
            onSendMessage={() => console.log('Menu')}
            onSendVoice={() => console.log('Menu')}
            onSendVideo={() => console.log('video')}
            onLoadMore={() => console.log('load more')}
        />
    </View>

  );
}


export default Messenger;
