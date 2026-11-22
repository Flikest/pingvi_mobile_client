/**
 * WatermelonDB схема для хранения сообщений, позиций прокрутки, тем и разрешений каналов.
 *
 * Таблицы:
 *   - messages — все сообщения из всех чатов (связь по chat_id)
 *   - chat_positions — последняя позиция прокрутки пользователя в каждом чате
 *   - topics — темы каналов
 *   - channel_permissions — разрешения каналов
 *
 * Соглашения WatermelonDB:
 *   - имена таблиц: множественное число, snake_case
 *   - имена колонок: snake_case
 *   - date-поля хранятся как number (Unix timestamp_ms), тип 'number', суффикс _at
 *   - колонка id создаётся автоматически (string), её не объявляем явно
 *
 * Важное примечание про миграции:
 *   После изменения схемы нужно создавать миграцию в src/database/migrations.ts,
 *   иначе при обновлении приложения база данных обновится, но старые данные
 *   могут потеряться или вызвать ошибки.
 */

import { appSchema, tableSchema } from '@nozbe/watermelondb'

export const MESSAGES_TABLE = 'messages'
export const CHAT_POSITIONS_TABLE = 'chat_positions'
export const TOPICS_TABLE = 'topics'
export const CHANNEL_PERMISSIONS_TABLE = 'channel_permissions'

export const messagesTable = tableSchema({
    name: MESSAGES_TABLE,
    columns: [
        { name: 'chat_id', type: 'string', isIndexed: true },
        { name: 'sender_id', type: 'string' },
        { name: 'message', type: 'string' },
        { name: 'is_my', type: 'boolean' },
        { name: 'is_system', type: 'boolean' },
        { name: 'reply_to_id', type: 'string', isOptional: true },
        { name: 'created_at', type: 'number' }, // Unix timestamp_ms
        { name: 'updated_at', type: 'number' }, // Unix timestamp_ms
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

// Новая таблица тем каналов
export const topicsTable = tableSchema({
    name: TOPICS_TABLE,
    columns: [
        { name: 'channel_id', type: 'string', isIndexed: true },
        { name: 'name', type: 'string' },
        { name: 'topic_type', type: 'string' },
        { name: 'position', type: 'number' },
        { name: 'is_private', type: 'boolean' },
        { name: 'created_at', type: 'number' }, // Unix timestamp_ms
        { name: 'updated_at', type: 'number' }, // Unix timestamp_ms
    ],
})

// Новая таблица разрешений каналов
export const channelPermissionsTable = tableSchema({
    name: CHANNEL_PERMISSIONS_TABLE,
    columns: [
        { name: 'channel_id', type: 'string', isIndexed: true },
        { name: 'permission_type', type: 'string' },
        { name: 'user_id_or_role', type: 'string' },
        { name: 'value', type: 'boolean' },
        { name: 'created_at', type: 'number' }, // Unix timestamp_ms
        { name: 'updated_at', type: 'number' }, // Unix timestamp_ms
    ],
})

export default appSchema({
    version: 2, // Увеличиваем версию схемы при добавлении новых таблиц
    tables: [messagesTable, chatPositionsTable, topicsTable, channelPermissionsTable],
})
