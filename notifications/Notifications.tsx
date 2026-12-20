import notifee, { AndroidImportance, AndroidStyle } from '@notifee/react-native';

export interface ChatPushData {
  chat_id?: string;
  chat_title?: string;
  is_group?: string;
  sender_id?: string;
  sender_name?: string;
  sender_avatar?: string;
  chat_avatar?: string;
  text?: string;
  [key: string]: string | object | undefined;
}

export async function displayChatNotification(data?: ChatPushData) {
  if (!data || !data.text) return;

  const channelId = await notifee.createChannel({
    id: 'messages',
    name: 'Message',
    importance: AndroidImportance.HIGH,
  });

  const isGroup = data.is_group === 'true';

  await notifee.displayNotification({
    id: data.chat_id,
    title: isGroup ? data.chat_title : data.sender_name,
    body: data.text,
    data: data as Record<string, string>,
    android: {
      channelId,
      smallIcon: 'ic_notification',
      color: '#2196F3',
      style: {
        type: AndroidStyle.MESSAGING,
        person: {
          name: data.sender_name || 'User',
          ...(data.sender_avatar ? { icon: data.sender_avatar } : {}),
        },
        group: isGroup,
        title: data.chat_title,
        messages: [
          {
            text: data.text,
            timestamp: Date.now(),
          },
        ],
      },
      actions: [
        {
          title: 'Ansswer',
          pressAction: { id: 'reply' },
          input: { placeholder: 'write message...' },
        },
      ],
    },
  });
}
