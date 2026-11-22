import { Database, Model, Q } from '@nozbe/watermelondb'
import { date, field, relation, text } from '@nozbe/watermelondb/decorators'
import { CHAT_POSITIONS_TABLE, MESSAGES_TABLE } from './schema'

export interface MessagePayload {
    id: string
    chatId: string
    senderId: string
    message: string
    isMy: boolean
    isSystem: boolean
    replyToId?: string | null
    createdAt: number | string
    updatedAt?: number | string
}

const parseTimestamp = (val: number | string | undefined, fallback: number): number => {
    if (val == null) return fallback
    if (typeof val === 'number') return val
    // Parse string timestamp - handle both numeric strings and ISO dates
    const numericVal = Number(val)
    if (!isNaN(numericVal) && numericVal > 0) return numericVal
    // If it's an ISO date string, get timestamp
    const date = typeof val === 'string' ? new Date(val) : null
    if (date && !isNaN(date.getTime())) return date.getTime()
    return fallback
}

/**
 * Модель сообщения в WatermelonDB.
 * Соответствует таблице 'messages'.
 */
export class MessageModel extends Model {
    static table = MESSAGES_TABLE

    @text('chat_id') chatId!: string
    @text('sender_id') senderId!: string
    @text('message') message!: string
    @field('is_my') isMy!: boolean
    @field('is_system') isSystem!: boolean
    @field('reply_to_id') replyToId!: string | null
    @date('created_at') createdAt!: Date
    @date('updated_at') updatedAt!: Date

    /** Связь: позиция прокрутки чата, к которому относится это сообщение */
    @relation(CHAT_POSITIONS_TABLE, 'chat_id') chatPosition!: any

    /**
     * Создать или обновить одно сообщение (защита от UNIQUE constraint failed).
     */
    static async createMessage(database: Database, payload: MessagePayload): Promise<void> {
        await MessageModel.upsertMessagesBatch(database, [payload])
    }

    /**
     * Массово сохранить или обновить пачку сообщений за одну транзакцию (для loadMessagesFromServer).
     */
    static async upsertMessagesBatch(
        database: Database,
        payloads: MessagePayload[]
    ): Promise<void> {
        if (!payloads.length) return

        const messages = database.get<MessageModel>(MESSAGES_TABLE)
        const ids = payloads.map((p) => p.id)

        // Одним запросом находим все сообщения, которые уже есть в локальной БД
        const existingRecords = await messages.query(Q.where('id', Q.oneOf(ids))).fetch()
        const existingMap = new Map(existingRecords.map((rec) => [rec.id, rec]))

        await database.write(async () => {
            const batchOperations = payloads.map((payload) => {
                const createdAtMs = parseTimestamp(payload.createdAt, Date.now())
                const updatedAtMs = parseTimestamp(payload.updatedAt, createdAtMs)
                const existing = existingMap.get(payload.id)

                if (existing) {
                    return existing.prepareUpdate((rec) => {
                        rec.message = payload.message
                        rec.isMy = payload.isMy
                        rec.isSystem = payload.isSystem
                        rec.replyToId = payload.replyToId ?? null
                        rec.updatedAt = new Date(updatedAtMs)
                    })
                }

                return messages.prepareCreate((rec) => {
                    rec._raw.id = payload.id
                    rec.chatId = payload.chatId
                    rec.senderId = payload.senderId
                    rec.message = payload.message
                    rec.isMy = payload.isMy
                    rec.isSystem = payload.isSystem
                    rec.replyToId = payload.replyToId ?? null
                    rec.createdAt = new Date(createdAtMs)
                    rec.updatedAt = new Date(updatedAtMs)
                })
            })

            await database.batch(...batchOperations)
        })
    }

    /**
     * Удалить сообщение по id.
     */
    static async deleteMessage(database: Database, id: string): Promise<void> {
        const messages = database.get<MessageModel>(MESSAGES_TABLE)
        try {
            const rec = await messages.find(id)
            await database.write(async () => {
                await rec.destroyPermanently()
            })
        } catch {
            // Запись уже удалена
        }
    }

    /**
     * Обновить текст сообщения.
     */
    static async updateMessage(
        database: Database,
        id: string,
        fields: { message?: string; isMy?: boolean; isSystem?: boolean; updatedAt?: number | string }
    ): Promise<void> {
        const messages = database.get<MessageModel>(MESSAGES_TABLE)
        const rec = await messages.find(id)
        const updatedAtMs = parseTimestamp(fields.updatedAt, Date.now())
        await database.write(async () => {
            await rec.update((r) => {
                if (fields.message !== undefined) r.message = fields.message
                if (fields.isMy !== undefined) r.isMy = fields.isMy
                if (fields.isSystem !== undefined) r.isSystem = fields.isSystem
                r.updatedAt = new Date(updatedAtMs)
            })
        })
    }

    static async fetchMessagesForChat(
        database: Database,
        chatId: string,
        limit?: number
    ): Promise<MessageModel[]> {
        const messages = database.get<MessageModel>(MESSAGES_TABLE)
        return messages
            .query(
                Q.where('chat_id', chatId),
                Q.sortBy('created_at', Q.asc),
                Q.take(limit ?? 1000)
            )
            .fetch()
    }

    static async fetchMessagesBefore(
        database: Database,
        chatId: string,
        beforeCreatedAt: number,
        limit: number
    ): Promise<MessageModel[]> {
        const messages = database.get<MessageModel>(MESSAGES_TABLE)
        return messages
            .query(
                Q.where('chat_id', chatId),
                Q.where('created_at', Q.lt(beforeCreatedAt)),
                Q.sortBy('created_at', Q.desc),
                Q.take(limit)
            )
            .fetch()
    }

    static async fetchMessagesAfter(
        database: Database,
        chatId: string,
        afterCreatedAt: number,
        limit: number
    ): Promise<MessageModel[]> {
        const messages = database.get<MessageModel>(MESSAGES_TABLE)
        return messages
            .query(
                Q.where('chat_id', chatId),
                Q.where('created_at', Q.gt(afterCreatedAt)),
                Q.sortBy('created_at', Q.asc),
                Q.take(limit)
            )
            .fetch()
    }
}

/**
 * Модель позиции прокрутки пользователя в чате.
 * Соответствует таблице 'chat_positions'.
 */
export class ChatPositionModel extends Model {
    static table = CHAT_POSITIONS_TABLE

    @text('chat_id') chatId!: string
    @field('scroll_y') scrollY!: number
    @field('content_height') contentHeight!: number
    @field('content_offset_height') contentOffsetHeight!: number
    @text('last_message_id') lastMessageId!: string | null
    @date('updated_at') updatedAt!: Date

    /**
     * Сохранить/обновить позицию прокрутки для чата.
     */
    static async savePosition(
        database: Database,
        payload: {
            chatId: string
            scrollY: number
            contentHeight: number
            contentOffsetHeight: number
            lastMessageId?: string | null
            updatedAt?: number
        }
    ): Promise<void> {
        const positions = database.get<ChatPositionModel>(CHAT_POSITIONS_TABLE)
        let existing: ChatPositionModel | null = null
        try {
            existing = await positions.find(payload.chatId)
        } catch {
            // not found — will create
        }
        const updatedAtMs = payload.updatedAt ?? Date.now()
        await database.write(async () => {
            if (existing) {
                await existing.update((rec) => {
                    rec.scrollY = payload.scrollY
                    rec.contentHeight = payload.contentHeight
                    rec.contentOffsetHeight = payload.contentOffsetHeight
                    rec.lastMessageId = payload.lastMessageId ?? null
                    rec.updatedAt = new Date(updatedAtMs)
                })
            } else {
                await positions.create((rec) => {
                    rec._raw.id = payload.chatId
                    rec.chatId = payload.chatId
                    rec.scrollY = payload.scrollY
                    rec.contentHeight = payload.contentHeight
                    rec.contentOffsetHeight = payload.contentOffsetHeight
                    rec.lastMessageId = payload.lastMessageId ?? null
                    rec.updatedAt = new Date(updatedAtMs)
                })
            }
        })
    }

    static async getPosition(
        database: Database,
        chatId: string
    ): Promise<ChatPositionModel | null> {
        const positions = database.get<ChatPositionModel>(CHAT_POSITIONS_TABLE)
        try {
            return await positions.find(chatId)
        } catch {
            return null
        }
    }

    static async deletePosition(database: Database, chatId: string): Promise<void> {
        const positions = database.get<ChatPositionModel>(CHAT_POSITIONS_TABLE)
        try {
            const rec = await positions.find(chatId)
            await database.write(async () => {
                await rec.destroyPermanently()
            })
        } catch {
            // not found
        }
    }
}
