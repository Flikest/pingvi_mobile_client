// Слой данных: репозиторий мессенджера
// Сейчас возвращает моки — в будущем заменить тело каждого метода на fetch/axios

import { ChannelMember, CommunityItem, GroupMember, Message, Topic } from "@/src/domain/messenger/entities";
import {
  mockChannelMembers,
  mockChannelTopics,
  mockCommunities,
  mockMessages,
} from "@/src/data/mock/messenger.mock";

export const MessengerRepository = {
  async getCommunities(): Promise<CommunityItem[]> {
    return mockCommunities;
  },

  async getTopics(channelId: string): Promise<Topic[]> {
    return mockChannelTopics.filter((t) => t.channel_id === channelId);
  },

  async getMessages(chatId: string): Promise<Message[]> {
    return mockMessages(chatId);
  },

  async getChannelMembers(channelId: string): Promise<ChannelMember[]> {
    return mockChannelMembers.filter((m) => m.channel_id === channelId);
  },

  async getGroupMembers(_groupId: string): Promise<GroupMember[]> {
    return [];
  },

  async sendMessage(_message: Omit<Message, "id" | "created_at" | "updated_at">): Promise<void> {
    // TODO: POST /messages
  },
};
