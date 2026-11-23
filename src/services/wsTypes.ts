export type WsOperation =
  | 'switch_community'
  | 'read'
  | 'send'
  | 'update'
  | 'delete'
  | 'send_reaction'
  | 'delete_reaction'
  | 'typing_start'
  | 'typing_stop'
  | 'user_status'
  | 'create_channel'
  | 'join_channel'
  | 'leave_channel'
  | 'kick_channel'
  | 'delete_channel'
  | 'create_group'
  | 'join_group'
  | 'leave_group'
  | 'kick_group'
  | 'delete_group'
  | 'create_personal_chat'
  | 'delete_personal_chat'
  | 'update_group'
  | 'create_topic'
  | 'update_topic'
  | 'delete_topic'
  | 'create_role'
  | 'update_role'
  | 'delete_role'
  | 'create_directory'
  | 'update_directory'
  | 'delete_directory';

export interface WsMessage {
  operation: WsOperation;
  message: dtoMessage;
  reaction?: dtoReaction;
  status?: string;
  statuses?: dtoStatus[];
  channel_id?: string;
}

export interface dtoMessage {
  id: string;
  channel_id?: string;
  chat_id: string;
  sender_id: string;
  message: string;
  is_my: boolean;
  is_system: boolean;
  reply_to_id?: string;
  created_at: string;
  updated_at?: string;
}

export interface dtoReaction {
  id: string;
  chat_id: string;
  user_id: string;
  message_id: string;
  reaction: string;
  sended_at: string;
}

export interface dtoStatus {
  user_id: string;
  user_name: string;
  active_chat: string;
  typing_chat: string;
  is_online: string;
  last_seen: string;
}

export type WsConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error' | 'reconnecting';

export interface WsConnectionContextType {
  state: WsConnectionState;
  lastMessage: WsMessage | null;
  error: string | null;
  connect: (sessionId: string) => void;
  disconnect: () => void;
  send: (message: Omit<WsMessage, 'operation'> & { operation: WsOperation }) => void;
  joinChat: (chatId: string) => void;
}

export type CommunityType = 'channel' | 'group' | 'personal_chat';

export interface CommunityMessageData {
  type: CommunityType;
  id: string;
  name: string;
  lastMessage?: string;
  unreadCount: number;
  lastMessageTime?: string;
}