import { Channel, Group, PersonalChat, StartСommunitiesData } from "../../../dto/messenger";


export const mockCommunitiesData: StartСommunitiesData[] = [
  {
    type: "personal_chat",
    communities: {
      id: "personal_1",
      user_id: "alex_smith",
      name: "Alex Smith",
      unread_messagests: 0,
      avatar: ["https://i.pinimg.com/564x/bc/a6/22/bca6227c346551d9cb63a33ac9297598.jpg"],
      created_at: "2026-06-01T10:00:00Z",
      updated_at: "2026-06-08T15:30:00Z"
    } as PersonalChat,
    last_message: "Hey, how are you doing today?",
    sended_at: "2026-06-08T15:30:00Z",
    is_bot: false,
    is_muted: false,
    unread_messages: 0
  },
  {
    type: "personal_chat",
    communities: {
      id: "personal_2",
      user_id: "maria_johnson",
      name: "Maria Johnson",
      avatar: [],
      created_at: "2026-06-02T11:00:00Z",
      updated_at: "2026-06-08T14:20:00Z"
    } as PersonalChat,
    last_message: "See you tomorrow at the meeting!",
    sended_at: "2026-06-08T14:20:00Z",
    is_bot: false,
    is_muted: false,
    unread_messages: 0
  },
  {
    type: "personal_chat",
    communities: {
      id: "personal_3",
      user_id: "emma_watson",
      name: "Emma Watson",
      avatar: ["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTH93KDm4dF2wBSU_SU7naZXU48vFz4B6pNmw&s", "https://i.pinimg.com/564x/bc/a6/22/bca6227c346551d9cb63a33ac9297598.jpg"],
      created_at: "2026-06-03T09:00:00Z",
      updated_at: "2026-06-08T12:00:00Z"
    } as PersonalChat,
    last_message: "Thanks for your help! 🙏",
    sended_at: "2026-06-08T12:00:00Z",
    is_bot: false,
    is_muted: false,
    unread_messages: 0
  },
  
  // Группы
  {
    type: "group",
    communities: {
      id: "group_1",
      name: "React Native Devs",
      avatar_links: ["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQl6sKKgDMxhl6pf2f40lCf05Barkc8jdTFow&s"],
      owner_id: "alex_smith",
      invitation_link: "https://t.me/join/react_native",
      is_public: true,
      created_at: "2026-05-01T10:00:00Z",
      updated_at: "2026-06-08T16:00:00Z"
    },
    last_message: "New update released! Check it out 🚀",
    sended_at: "2026-06-08T16:00:00Z",
    is_bot: false,
    is_muted: false,
    unread_messages: 0
  },
  {
    type: "group",
    communities: {
      id: "group_2",
      name: "Gaming Community",
      avatar_links: ["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRyhkaLF7MZtpBppDmKWLjMuYvX39KPPJVGyw&s"],
      owner_id: "gamer_pro",
      invitation_link: "https://t.me/join/gaming",
      is_public: false,
      created_at: "2026-05-15T14:30:00Z",
      updated_at: "2026-06-08T13:15:00Z"
    } as Group,
    last_message: "Who wants to play tonight? 🎮",
    sended_at: "2026-06-08T13:15:00Z",
    is_bot: false,
    is_muted: false,
    unread_messages: 0
  },
  {
    type: "group",
    communities: {
      id: "group_3",
      name: "Book Club",
      avatar_links: ["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTeZ6sotuH23oMFpEPNNhywpL1Mi2v4fvS9ZQ&s"],
      owner_id: "emma_watson",
      invitation_link: "https://t.me/join/bookclub",
      is_public: true,
      created_at: "2026-05-20T09:00:00Z",
      updated_at: "2026-06-07T19:45:00Z"
    } as Group,
    last_message: "Next book: 'The Midnight Library' 📚",
    sended_at: "2026-06-07T19:45:00Z",

    is_bot: false,
    is_muted: false,
    unread_messages: 0
  },
  
  // Каналы
  {
    type: "channel",
    communities: {
      id: "channel_1",
      name: "Tech News Daily",
      description: "Latest tech updates and innovations",
      owner_id: "tech_guru",
      icon_url: "https://yt3.googleusercontent.com/ytc/AIdro_nIhCflWem7CC-FE_svgBaPbgiI8BG1Nd9F42xmOZ8JqG4=s900-c-k-c0x00ffffff-no-rj",
      is_public: true,
      created_at: "2026-04-01T08:00:00Z",
      updated_at: "2026-06-08T17:00:00Z"
    } as Channel,
    last_message: "Apple announces new AI features at WWDC",
    sended_at: "2026-06-08T17:00:00Z",
    is_bot: false,
    is_muted: false,
    unread_messages: 0
  },
  {
    type: "channel",
    communities: {
      id: "channel_2",
      name: "Crypto Updates",
      description: "Real-time crypto market analysis",
      owner_id: "crypto_whale",
      icon_url: "https://cdn.prod.website-files.com/660a94378d5efa3a1040a763/6913428758723c91e80a52ed_6911da90b8f8f8aa9e9ea66e_novembers-min.jpeg",
      is_public: true,
      created_at: "2026-05-05T10:00:00Z",
      updated_at: "2026-06-08T10:45:00Z"
    } as Channel,
    last_message: "Bitcoin surpasses $70,000! 🚀",
    sended_at: "2026-06-08T10:45:00Z",
    is_bot: false,
    is_muted: false,
    unread_messages: 0
  },
  {
    type: "channel",
    communities: {
      id: "channel_3",
      name: "Design Inspiration",
      description: "Daily UI/UX design inspiration",
      owner_id: "designer_pro",
      icon_url: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSgWYMzmcQKkGGu0e6dwYX-WTRksg66FvTh3A&s",
      is_public: true,
      created_at: "2026-05-10T11:00:00Z",
      updated_at: "2026-06-08T09:30:00Z"
    } as Channel,
    last_message: "New design system from Google 🎨",
    sended_at: "2026-06-08T09:30:00Z",
    is_bot: false,
    is_muted: false,
    unread_messages: 0
  }
];
