// Домен: мессенджер
// Чистые бизнес-типы — без зависимостей от React или библиотек

export type Channel = {
  id: string;
  name: string;
  description: string;
  owner_id: string;
  icon_url: string;
  is_public: boolean;
  created_at: string;
  updated_at: string;
};

export type Topic = {
  id: string;
  channel_id: string;
  name: string;
  topic_type: "voice" | "text";
  position: number;
  is_private: boolean;
  created_at: string;
  updated_at: string;
};

export type Group = {
  id: string;
  name: string;
  avatar_links: string[];
  owner_id: string;
  invitation_link: string;
  is_public: boolean;
  created_at: string;
  updated_at: string;
};

export type PersonalChat = {
  id: string;
  user1_id: string;
  user2_id: string;
  avatar: string[];
  created_at: string;
  updated_at: string;
};

export type Message = {
  id: string;
  chat_id: string;
  sender_id: string;
  message: string; // JSON-строка с Block[]
  message_type: string;
  is_edited: string;
  reply_to_id: string;
  attachments: string[];
  reactions: string[];
  created_at: string;
  updated_at: string;
};

export type Block = {
  message: string;
  type: string;
};

export type ChannelMember = {
  channel_id: string;
  user_id: string;
  is_muted: boolean;
  role_id: string;
  nickname: string;
  joined_at: string;
};

export type GroupMember = {
  group_id: string;
  user_id: string;
  is_muted: boolean;
  is_admin: boolean;
  joined_at: string;
};

export type CommunityItem = {
  id: string;
  type: "channel" | "group" | "personal_chat";
  communities: Channel | Group | PersonalChat;
  last_message: string;
  sended_at: string;
};

export enum MessageType {
  Message = "text",
  Voice = "voice",
  Video = "video",
  Image = "image",
  File = "file",
  Geo = "geo",
  Contact = "contact",
  Ring = "ring",
}
