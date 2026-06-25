// Слой данных: моковые данные мессенджера
// Замените содержимое этого файла на реальные API-вызовы когда будет готов бэкенд

import { Channel, ChannelMember, CommunityItem, Group, Message, MessageType, PersonalChat, Topic } from "@/src/domain/messenger/entities";

export const mockCommunities: CommunityItem[] = [
  {
    id: "personal_1",
    type: "personal_chat",
    communities: {
      id: "personal_1",
      user1_id: "current_user",
      user2_id: "alex_smith",
      avatar: ["https://i.pinimg.com/564x/bc/a6/22/bca6227c346551d9cb63a33ac9297598.jpg"],
      created_at: "2026-06-01T10:00:00Z",
      updated_at: "2026-06-08T15:30:00Z",
    } as PersonalChat,
    last_message: "Hey, how are you doing today?",
    sended_at: "2026-06-08T15:30:00Z",
  },
  {
    id: "personal_2",
    type: "personal_chat",
    communities: {
      id: "personal_2",
      user1_id: "maria_johnson",
      user2_id: "current_user",
      avatar: [],
      created_at: "2026-06-02T11:00:00Z",
      updated_at: "2026-06-08T14:20:00Z",
    } as PersonalChat,
    last_message: "See you tomorrow at the meeting!",
    sended_at: "2026-06-08T14:20:00Z",
  },
  {
    id: "group_1",
    type: "group",
    communities: {
      id: "group_1",
      name: "React Native Devs",
      avatar_links: ["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQl6sKKgDMxhl6pf2f40lCf05Barkc8jdTFow&s"],
      owner_id: "alex_smith",
      invitation_link: "https://t.me/join/react_native",
      is_public: true,
      created_at: "2026-05-01T10:00:00Z",
      updated_at: "2026-06-08T16:00:00Z",
    } as Group,
    last_message: "New update released! Check it out 🚀",
    sended_at: "2026-06-08T16:00:00Z",
  },
  {
    id: "channel_1",
    type: "channel",
    communities: {
      id: "channel_1",
      name: "Tech News Daily",
      description: "Latest tech updates and innovations",
      owner_id: "tech_guru",
      icon_url: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRxDSjeWJpJCnud26x_qDoCnmArdo-TqwmvfA&s",
      is_public: true,
      created_at: "2026-04-01T08:00:00Z",
      updated_at: "2026-06-08T17:00:00Z",
    } as Channel,
    last_message: "Apple announces new AI features at WWDC",
    sended_at: "2026-06-08T17:00:00Z",
  },
  {
    id: "channel_2",
    type: "channel",
    communities: {
      id: "channel_2",
      name: "Crypto Updates",
      description: "Real-time crypto market analysis",
      owner_id: "crypto_whale",
      icon_url: "https://cdn.prod.website-files.com/660a94378d5efa3a1040a763/6913428758723c91e80a52ed_6911da90b8f8f8aa9e9ea66e_novembers-min.jpeg",
      is_public: true,
      created_at: "2026-05-05T10:00:00Z",
      updated_at: "2026-06-08T10:45:00Z",
    } as Channel,
    last_message: "Bitcoin surpasses $70,000! 🚀",
    sended_at: "2026-06-08T10:45:00Z",
  },
];

export const mockChannelTopics: Topic[] = [
  {
    id: "0000-0000-0000-0000",
    channel_id: "channel_1",
    name: "general chat",
    topic_type: "text",
    position: 0,
    is_private: false,
    created_at: "",
    updated_at: "",
  },
  {
    id: "0000-0000-0000-0001",
    channel_id: "channel_1",
    name: "general voice chat",
    topic_type: "voice",
    position: 1,
    is_private: false,
    created_at: "",
    updated_at: "",
  },
  {
    id: "0000-0000-0000-0002",
    channel_id: "channel_1",
    name: "news/новости проекта",
    topic_type: "text",
    position: 2,
    is_private: false,
    created_at: "",
    updated_at: "",
  },
  {
    id: "0000-0000-0000-0003",
    channel_id: "channel_1",
    name: "feedback/обратная связь",
    topic_type: "text",
    position: 3,
    is_private: false,
    created_at: "",
    updated_at: "",
  },
];

export const mockChannelMembers: ChannelMember[] = [
  {
    channel_id: "channel_1",
    user_id: "123-123-123",
    is_muted: false,
    role_id: "role_1",
    nickname: "user",
    joined_at: "",
  },
];

export const mockMessages = (chatId: string): Message[] => [
  {
    id: "000001",
    chat_id: chatId,
    sender_id: "123-123-124",
    message: JSON.stringify([{ type: MessageType.Message, message: "Hello! 😀" }]),
    message_type: "text",
    is_edited: "",
    reply_to_id: "",
    attachments: [],
    reactions: [],
    created_at: Date.now().toString(),
    updated_at: "",
  },
];
