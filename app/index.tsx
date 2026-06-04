import { Chat, ChatList } from "@/components/ui/chats/chats";
import { ChatView } from "@/components/ui/chatView/chatView";
import { Header } from "@/components/ui/header/header";
import { Home } from "@/components/ui/home/home";
import { InflationMap } from "@/components/ui/inflationMap/inflationMap";
import { RecomendedAssets } from "@/components/ui/recomendedAssets/recomendedAssets";
import { useFonts } from "expo-font";
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from "react";
import { Alert, Text, View } from "react-native";

SplashScreen.preventAutoHideAsync();

export enum TapBarType {
    HOME,
    RECOMENDED_ASSETS,
    COUNTRY_INFO

};

const mockChatsData: Chat[] = [
  {
    id: 'chat_1',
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

export const TapBarTypeConfig: Record<TapBarType, {chapter: () => React.ReactNode}> = {
    [TapBarType.HOME]: {chapter: Home},
    [TapBarType.RECOMENDED_ASSETS]: { chapter: RecomendedAssets },
    [TapBarType.COUNTRY_INFO]: { chapter: InflationMap },
};

const App = () => {
  const [fontsLoaded, fontError] = useFonts({
    "MyCustomFont": require("@/assets/fonts/Eitai.otf") 
  })

  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [chapter, setChapter] = useState(TapBarType.HOME); 
  const [currentChatId, setCurrentChatId] = useState<string>("main");


  useEffect(() => {
    fetchChats();
  }, []);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      setTimeout(() => {
        SplashScreen.hideAsync();
      }, 3000)
    }
  }, [fontsLoaded, fontError]);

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

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0a0c10', justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: '#ffffff', fontFamily: 'MyCustomFont' }}>Loading chats...</Text>
      </View>
    );
  }

  if (!fontsLoaded && !fontError) {
    return null;
  }
  
  return (
  <View style={{ flex: 1, backgroundColor: "#0a0c10", position: "relative" }}>
    {currentChatId === "main" && <Header />}

    <View style={{ flex: 1 }}>
      {currentChatId !== "main" ? (
        <ChatView 
          chatId={currentChatId}
          onBack={() => setCurrentChatId("main")} // Добавляем функцию возврата
        />
      ) : (
        <ChatList 
          chats={chats}
          onChatPress={(chatId) => {
            setCurrentChatId(chatId)
          }}
          onCreateChat={handleCreateChat}
          onSearch={handleSearch}
        />
      )}
    </View>
  </View>
)

}


export default App;
