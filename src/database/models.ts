import { Model } from '@nozbe/watermelondb'
import { field, text, date, relation, children, writer } from '@nozbe/watermelondb/decorators'
import { Q } from '@nozbe/watermelondb'
import { Database } from '@nozbe/watermelondb/Database'
import { MESSAGES_TABLE, CHAT_POSITIONS_TABLE, TOPICS_TABLE, CHANNEL_PERMISSIONS_TABLE } from './schema'

export class MessageModel extends Model {
    static table = MESSAGES_TABLE

    @text('chat_id') chatId!: string
    @text('sender_id') senderId!: string
    @text('message') message!: string
    @field('is_my') isMy!: boolean
    @field('is_system') isSystem!: boolean
    @field('reply_to_id') replyToId!: string | null
    @date('created_at') createdAt!: Date
    @field('updated_at') updatedAt!: number

    @relation(CHAT_POSITIONS_TABLE, 'chat_id') chatPosition!: any

    @writer
    static async createMessage(
        database: Database,
        payload: { id: string; chatId: string; senderId: string; message: string; isMy: boolean; isSystem: boolean; replyToId?: string | null; createdAt: number | string; updatedAt?: number | string }
    ) {
        const messages = database.get(MESSAGES_TABLE)
        const createdAtMs = typeof payload.createdAt === 'string' ? +payload.createdAt : payload.createdAt
        const updatedAtMs = payload.updatedAt != null ? (typeof payload.updatedAt === 'string' ? +payload.updatedAt : payload.updatedAt) : createdAtMs
        await database.write(async () => { await messages.create((rec) => { rec._raw.id = payload.id; rec.chatId = payload.chatId; rec.senderId = payload.senderId; rec.message = payload.message; rec.isMy = payload.isMy; rec.isSystem = payload.isSystem; rec.replyToId = payload.replyToId ?? null; rec.createdAt = new Date(createdAtMs); rec.updatedAt = new Date(updatedAtMs) }) }) }
    }

    @writer
    static async deleteMessage(database: Database, id: string) {
        const messages = database.get(MESSAGES_TABLE)
        const rec = await messages.find(id)
        await database.write(async () => { await rec.destroyPermanently() }) }
    }

    @writer
    static async updateMessage(database: Database, id: string, fields: { message?: string; isMy?: boolean; isSystem?: boolean; updatedAt?: number | string }) {
        const messages = database.get(MESSAGES_TABLE)
        const rec = await messages.find(id)
        const updatedAtMs = fields.updatedAt != null ? (typeof fields.updatedAt === 'string' ? +fields.updatedAt : fields.updatedAt) : Date.now()
        await database.write(async () => { await rec.update((r) => { if (fields.message !== undefined) r.message = fields.message; if (fields.isMy !== undefined) r.isMy = fields.isMy; if (fields.isSystem !== undefined) r.isSystem = fields.isSystem; r.updatedAt = new Date(updatedAtMs) }) }) }
    }

    static async fetchMessagesForChat(database: Database, chatId: string, limit?: number) {
        const messages = database.get(MESSAGES_TABLE)
        const query = messages.query(Q.where('chat_id', chatId))
        const all = await query.fetch()
        const sorted = all.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
        return limit ? sorted.slice(0, limit) : sorted
    }

    static async fetchMessagesBefore(database: Database, chatId: string, beforeCreatedAt: number, limit: number) {
        const messages = database.get(MESSAGES_TABLE)
        const all = await messages.query(Q.where('chat_id', chatId)).fetch()
        const before = all.filter((m) => m.createdAt.getTime() < beforeCreatedAt)
        const sorted = before.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        return limit ? sorted.slice(0, limit) : sorted
    }

    static async fetchMessagesAfter(database: Database, chatId: string, afterCreatedAt: number, limit: number) {
        const messages = database.get(MESSAGES_TABLE)
        const all = await messages.query(Q.where('chat_id', chatId)).fetch()
        const after = all.filter((m) => m.createdAt.getTime() > afterCreatedAt)
        const sorted = after.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
        return limit ? sorted.slice(0, limit) : sorted
    }
}

export class ChatPositionModel extends Model {
    static table = CHAT_POSITIONS_TABLE

    @text('chat_id') chatId!: string
    @field('scroll_y') scrollY!: number
    @field('content_height') contentHeight!: number
    @field('content_offset_height') contentOffsetHeight!: number
    @text('last_message_id') lastMessageId!: string | null
    @date('updated_at') updatedAt!: Date

    @writer
    static async savePosition(database: Database, payload: { chatId: string; scrollY: number; contentHeight: number; contentOffsetHeight: number; lastMessageId?: string | null; updatedAt?: number }) {
        const positions = database.get(CHAT_POSITIONS_TABLE)
        let existing: ChatPositionModel | null = null
        try { existing = await positions.find(payload.chatId) } catch { /* not found */ }
        const updatedAtMs = payload.updatedAt ?? Date.now()
        await database.write(async () => { if (existing) { await existing.update((rec) => { rec.scrollY = payload.scrollY; rec.contentHeight = payload.contentHeight; rec.contentOffsetHeight = payload.contentOffsetHeight; rec.lastMessageId = payload.lastMessageId ?? null; rec.updatedAt = new Date(updatedAtMs) }) } else { await positions.create((rec) => { rec._raw.id = payload.chatId; rec.chatId = payload.chatId; rec.scrollY = payload.scrollY; rec.contentHeight = payload.contentHeight; rec.contentOffsetHeight = payload.contentOffsetHeight; rec.lastMessageId = payload.lastMessageId ?? null; rec.updatedAt = new Date(updatedAtMs) }) }) }) }
    }

    static async getPosition(database: Database, chatId: string) {
        const positions = database.get(CHAT_POSITIONS_TABLE)
        try { return await positions.find(chatId) } catch { return null }
    }

    static async deletePosition(database: Database, chatId: string) {
        const positions = database.get(CHAT_POSITIONS_TABLE)
        try { await positions.find(chatId).then((rec) => { await database.write(async () => { await rec.destroyPermanently() }) }) } catch { /* nothing to delete */ }
    }
}

// Новая модель тем каналов
export class TopicModel extends Model {
    static table = TOPICS_TABLE

    @text('channel_id') channelId!: string
    @text('name') name!: string
    @text('topic_type') topicType!: string
    @field('position') position!: number
    @field('is_private') isPrivate!: boolean
    @date('created_at') createdAt!: Date
    @field('updated_at') updatedAt!: number

    @writer
    static async createTopic(
        database: Database,
        payload: { id: string; channelId: string; name: string; topicType: string; position: number; isPrivate: boolean; createdAt: number | string; updatedAt?: number | string }
    ) {
        const topics = database.get(TOPICS_TABLE)
        const createdAtMs = typeof payload.createdAt === 'string' ? +payload.createdAt : payload.createdAt
        const updatedAtMs = payload.updatedAt != null ? (typeof payload.updatedAt === 'string' ? +payload.updatedAt : payload.updatedAt) : createdAtMs
        await database.write(async () => { await topics.create((rec) => { rec._raw.id = payload.id; rec.channelId = payload.channelId; rec.name = payload.name; rec.topicType = payload.topicType; rec.position = payload.position; rec.isPrivate = payload.isPrivate; rec.createdAt = new Date(createdAtMs); rec.updatedAt = new Date(updatedAtMs) }) }) }
    }

    @writer
    static async deleteTopic(database: Database, id: string) {
        const topics = database.get(TOPICS_TABLE)
        const rec = await topics.find(id)
        await database.write(async () => { await rec.destroyPermanently() }) }
    }

    @writer
    static async updateTopic(database: Database, id: string, fields: { name?: string; topicType?: string; position?: number; isPrivate?: boolean; updatedAt?: number | string }) {
        const topics = database.get(TOPICS_TABLE)
        const rec = await topics.find(id)
        const updatedAtMs = fields.updatedAt != null ? (typeof fields.updatedAt === 'string' ? +fields.updatedAt : fields.updatedAt) : Date.now()
        await database.write(async () => { await rec.update((r) => { if (fields.name !== undefined) r.name = fields.name; if (fields.topicType !== undefined) r.topicType = fields.topicType; if (fields.position !== undefined) r.position = fields.position; if (fields.isPrivate !== undefined) r.isPrivate = fields.isPrivate; r.updatedAt = new Date(updatedAtMs) }) }) }
    }

    static async fetchTopicsForChannel(database: Database, channelId: string) {
        const topics = database.get(TOPICS_TABLE)
        const all = await topics.query(Q.where('channel_id', channelId)).fetch()
        return all.sort((a, b) => a.position - b.position)
    }
}

// Новая модель разрешений каналов
export class ChannelPermissionModel extends Model {
    static table = CHANNEL_PERMISSIONS_TABLE

    @text('channel_id') channelId!: string
    @text('permission_type') permissionType!: string
    @text('user_id_or_role') userIdOrRole!: string
    @field('value') value!: boolean
    @date('created_at') createdAt!: Date
    @field('updated_at') updatedAt!: number

    @writer
    static async createPermission(
        database: Database,
        payload: { id: string; channelId: string; permissionType: string; userIdOrRole: string; value: boolean; createdAt: number | string; updatedAt?: number | string }
    ) {
        const permissions = database.get(CHANNEL_PERMISSIONS_TABLE)
        const createdAtMs = typeof payload.createdAt === 'string' ? +payload.createdAt : payload.createdAt
        const updatedAtMs = payload.updatedAt != null ? (typeof payload.updatedAt === 'string' ? +payload.updatedAt : payload.updatedAt) : createdAtMs
        await database.write(async () => { await permissions.create((rec) => { rec._raw.id = payload.id; rec.channelId = payload.channelId; rec.permissionType = payload.permissionType; rec.userIdOrRole = payload.userIdOrRole; rec.value = payload.value; rec.createdAt = new Date(createdAtMs); rec.updatedAt = new Date(updatedAtMs) }) }) }
    }

    @writer
    static async deletePermission(database: Database, id: string) {
        const permissions = database.get(CHANNEL_PERMISSIONS_TABLE)
        const rec = await permissions.find(id)
        await database.write(async () => { await rec.destroyPermanently() }) }
    }

    @writer
    static async updatePermission(database: Database, id: string, fields: { value?: boolean; updatedAt?: number | string }) {
        const permissions = database.get(CHANNEL_PERMISSIONS_TABLE)
        const rec = await permissions.find(id)
        const updatedAtMs = fields.updatedAt != null ? (typeof fields.updatedAt === 'string' ? +fields.updatedAt : fields.updatedAt) : Date.now()
        await database.write(async () => { await rec.update((r) => { if (fields.value !== undefined) r.value = fields.value; r.updatedAt = new Date(updatedAtMs) }) }) }
    }

    static async fetchPermissionsForChannel(database: Database, channelId: string, permissionType?: string) {
        const permissions = database.get(CHANNEL_PERMISSIONS_TABLE)
        let query = permissions.query(Q.where('channel_id', channelId))
        if (permissionType) {
            query = query.where('permission_type', permissionType)
        }
        const all = await query.fetch()
        return all
    }
}
