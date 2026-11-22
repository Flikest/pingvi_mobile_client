import { appSchema, tableSchema } from '@nozbe/watermelondb'

export const MESSAGES_TABLE = 'messages'
export const CHAT_POSITIONS_TABLE = 'chat_positions'

export const messagesTable = tableSchema({
    name: MESSAGES_TABLE,
    columns: [
        { name: 'chat_id', type: 'string', isIndexed: true },
        { name: 'sender_id', type: 'string' },
        { name: 'message', type: 'string' },
        { name: 'is_my', type: 'boolean' },
        { name: 'is_system', type: 'boolean' },
        { name: 'reply_to_id', type: 'string', isOptional: true },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
    ],
})

export const chatPositionsTable = tableSchema({
    name: CHAT_POSITIONS_TABLE,
    columns: [
        { name: 'chat_id', type: 'string', isIndexed: true },
        { name: 'scroll_y', type: 'number' },
        { name: 'content_height', type: 'number' },
        { name: 'content_offset_height', type: 'number' },
        { name: 'last_message_id', type: 'string', isOptional: true },
        { name: 'updated_at', type: 'number' },
    ],
})

export default appSchema({
    version: 1,
    tables: [messagesTable, chatPositionsTable],
})
