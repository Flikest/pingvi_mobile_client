// Application layer: хук для чата и мессенджера
// Вся бизнес-логика чата живёт здесь — компонент только рендерит

import { ChannelMember, CommunityItem, GroupMember, Message, Topic } from "@/src/domain/messenger/entities";
import { MessengerRepository } from "@/src/data/repositories/messenger.repository";
import { useEffect, useState } from "react";

export function useChat(community: CommunityItem, selectedTopicId: string | null) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [members, setMembers] = useState<ChannelMember[] | GroupMember[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const chatId = selectedTopicId ?? community.id;

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);

    Promise.all([
      MessengerRepository.getMessages(chatId),
      community.type === "channel"
        ? MessengerRepository.getChannelMembers(community.id)
        : MessengerRepository.getGroupMembers(community.id),
    ]).then(([msgs, mems]) => {
      if (cancelled) return;
      setMessages(msgs);
      setMembers(mems as ChannelMember[] | GroupMember[]);
    }).finally(() => {
      if (!cancelled) setIsLoading(false);
    });

    return () => { cancelled = true; };
  }, [chatId, community.id, community.type]);

  const sendMessage = async (text: string, senderId: string) => {
    await MessengerRepository.sendMessage({
      chat_id: chatId,
      sender_id: senderId,
      message: JSON.stringify([{ type: "text", message: text }]),
      message_type: "text",
      is_edited: "",
      reply_to_id: "",
      attachments: [],
      reactions: [],
    });
    // Оптимистичное обновление
    const optimistic: Message = {
      id: Date.now().toString(),
      chat_id: chatId,
      sender_id: senderId,
      message: JSON.stringify([{ type: "text", message: text }]),
      message_type: "text",
      is_edited: "",
      reply_to_id: "",
      attachments: [],
      reactions: [],
      created_at: Date.now().toString(),
      updated_at: "",
    };
    setMessages((prev) => [...prev, optimistic]);
  };

  return { messages, members, isLoading, sendMessage };
}

export function useTopics(channelId: string) {
  const [topics, setTopics] = useState<Topic[]>([]);

  useEffect(() => {
    MessengerRepository.getTopics(channelId).then(setTopics);
  }, [channelId]);

  return topics;
}

export function useCommunities() {
  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    MessengerRepository.getCommunities()
      .then(setCommunities)
      .finally(() => setIsLoading(false));
  }, []);

  return { communities, isLoading };
}
