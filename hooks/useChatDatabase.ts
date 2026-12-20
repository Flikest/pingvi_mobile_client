import { getMessages } from '@/api/messages'
import { getDatabase } from '@/database/database'
import { ChatPositionModel, MessageModel } from '@/database/models'
import type { Message, MessageCursor, MessagesPage } from '@/dto/messages'
import type { Database } from '@nozbe/watermelondb'
import { useCallback, useEffect, useRef, useState } from 'react'

const parseTimestampSafe = (val: number | string | undefined, fallback: number = Date.now()): number => {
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

export interface ChatPosition {
    chatId: string
    scrollY: number
    contentHeight: number
    contentOffsetHeight: number
    lastMessageId: string | null
    updatedAt: number
}

export interface LocalMessage extends Message {
    _pending?: boolean
    _tempId?: string
}

// Кэш сообщений в оперативной памяти для мгновенного открытия повторных чатов/топиков
const memoryMessagesCache = new Map<string, LocalMessage[]>()

/**
 * Проверка, что БД готова к использованию.
 */
function ensureDb(): Database | null {
    const db = getDatabase()
    if (!db || typeof db.write !== 'function') {
        console.warn('[useChatDatabase] DB not ready')
        return null
    }
    return db
}

export function useChatDatabase(chatId: string) {
    const [messages, setMessages] = useState<LocalMessage[]>(
        () => memoryMessagesCache.get(chatId) ?? []
    )
    const [dbReady, setDbReady] = useState(false)
    const [hasMore, setHasMore] = useState(true)
    const [isLoading, setIsLoading] = useState(false)
    const [isInitialLoading, setIsInitialLoading] = useState(
        () => !memoryMessagesCache.has(chatId)
    )
    const cursorRef = useRef<MessageCursor>({ direction: 'older', cursor: null, limit: 50 })
    const loadedFromServerRef = useRef<boolean>(false)

    useEffect(() => {
        // Инициализация БД (singleton). getDatabase() создаст экземпляр при первом вызове.
        try {
            getDatabase()
            setDbReady(true)
        } catch (error) {
            console.error('[useChatDatabase] DB init failed:', error)
        }
    }, [])

    // Сброс состояния при смене chatId (мгновенная подстановка из кэша памяти, если есть)
    useEffect(() => {
        const cached = memoryMessagesCache.get(chatId)
        setMessages(cached ?? [])
        setIsInitialLoading(!cached)
        loadedFromServerRef.current = false
        cursorRef.current = { direction: 'older', cursor: null, limit: 50 }
        setHasMore(true)
    }, [chatId])

    /** Загрузить сообщения из локальной WatermelonDB */
    const loadMessagesFromDB = useCallback(async () => {
        const db = ensureDb()
        if (!db) {
            setIsInitialLoading(false)
            return
        }
        try {
            const records = await MessageModel.fetchMessagesForChat(db, chatId, 50)
            const mapped: LocalMessage[] = records.map((rec) => ({
                id: rec.id,
                chat_id: rec.chatId,
                sender_id: rec.senderId,
                message: rec.message,
                is_my: rec.isMy,
                is_system: rec.isSystem,
                reply_to_id: rec.replyToId ?? '',
                created_at: String(parseTimestampSafe(rec.createdAt.getTime())),
                updated_at: rec.updatedAt != null ? String(rec.updatedAt.getTime()) : undefined,
            }))
            memoryMessagesCache.set(chatId, mapped)
            setMessages(mapped)
        } catch (error) {
            console.error('[useChatDatabase] loadMessagesFromDB failed:', error)
        } finally {
            setIsInitialLoading(false)
        }
    }, [chatId])

    /** Загрузить сообщения с сервера и сохранить в БД только при наличии изменений */
    const loadMessagesFromServer = useCallback(
        async (direction: 'older' | 'newer' = 'older'): Promise<boolean> => {
            const db = ensureDb()
            if (!db) return false
            setIsLoading(true)
            try {
                const cursor: MessageCursor = {
                    direction,
                    cursor: cursorRef.current.cursor,
                    limit: cursorRef.current.limit,
                }
                const page: MessagesPage = await getMessages(chatId, cursor)
                const incoming = page.messages ?? []

                if (incoming.length === 0) {
                    setHasMore(false)
                    loadedFromServerRef.current = true
                    return false
                }

                // Сверяем с тем, что уже есть в локальной БД
                const existingRecords = await MessageModel.fetchMessagesForChat(db, chatId, 200)
                const existingMap = new Map(existingRecords.map((rec) => [rec.id, rec]))

                const changedMessages = incoming.filter((m) => {
                    const local = existingMap.get(m.id)
                    if (!local) return true
                    const localUpdated = local.updatedAt ? local.updatedAt.getTime() : 0
                    const serverUpdated = m.updated_at ? parseTimestampSafe(m.updated_at, 0) : 0
                    return local.message !== m.message || serverUpdated > localUpdated
                })

                // Если все пришедшие сообщения идентичны локальным — изменений нет
                if (changedMessages.length === 0) {
                    const lastMsg = incoming[incoming.length - 1]
                    cursorRef.current = {
                        direction,
                        cursor: lastMsg.id,
                        limit: cursorRef.current.limit,
                    }
                    setHasMore(page.has_more)
                    loadedFromServerRef.current = true
                    return page.has_more
                }

                // Пакетная запись только новых или изменённых сообщений
                await MessageModel.upsertMessagesBatch(
                    db,
                    changedMessages.map((m) => ({
                        id: m.id,
                        chatId: m.chat_id,
                        senderId: m.sender_id,
                        message: m.message,
                        isMy: m.is_my,
                        isSystem: m.is_system,
                        replyToId: m.reply_to_id || null,
                        createdAt: m.created_at,
                        updatedAt: m.updated_at,
                    }))
                )
                const lastMsg = incoming[incoming.length - 1]
                cursorRef.current = {
                    direction,
                    cursor: lastMsg.id,
                    limit: cursorRef.current.limit,
                }
                setHasMore(page.has_more)
                loadedFromServerRef.current = true

                // Обновляем стейт и кэш памяти сразу после записи изменений
                await loadMessagesFromDB()

                return page.has_more
            } catch (error) {
                console.error('[useChatDatabase] loadMessagesFromServer failed:', error)
                return false
            } finally {
                setIsLoading(false)
            }
        },
        [chatId, loadMessagesFromDB]
    )

    /** Загрузить сначала из БД, затем дозагрузить с сервера то, чего не хватает */
    const loadMessages = useCallback(async () => {
        // 1. Сначала из локальной БД
        await loadMessagesFromDB()
        // 2. Затем сверка с сервером
        if (!loadedFromServerRef.current) {
            await loadMessagesFromServer('older')
        }
    }, [loadMessagesFromDB, loadMessagesFromServer])

    /** Загрузить более старые сообщения (прокрутка вверх) */
    const loadOlder = useCallback(async () => {
        if (isLoading || !hasMore) return
        await loadMessagesFromServer('older')
    }, [isLoading, hasMore, loadMessagesFromServer])

    /** Загрузить более новые сообщения (прокрутка вниз) */
    const loadNewer = useCallback(async () => {
        if (isLoading) return
        await loadMessagesFromServer('newer')
    }, [isLoading, loadMessagesFromServer])

    const appendMessage = useCallback(async (message: Message) => {
        const db = ensureDb()
        if (!db) return
        try {
            await MessageModel.createMessage(db, {
                id: message.id,
                chatId: message.chat_id,
                senderId: message.sender_id,
                message: message.message,
                isMy: message.is_my,
                isSystem: message.is_system,
                replyToId: message.reply_to_id || null,
                createdAt: message.created_at,
                updatedAt: message.updated_at,
            })
            setMessages((prev) => {
                if (prev.some((m) => m.id === message.id)) return prev
                const next = [...prev, message as LocalMessage]
                memoryMessagesCache.set(chatId, next)
                return next
            })
        } catch (error) {
            console.error('[useChatDatabase] appendMessage failed:', error)
        }
    }, [chatId])

    const updateMessage = useCallback(
        async (id: string, fields: { message?: string; isMy?: boolean; isSystem?: boolean }) => {
            const db = ensureDb()
            if (!db) return
            try {
                await MessageModel.updateMessage(db, id, fields)
                await loadMessagesFromDB()
            } catch (error) {
                console.error('[useChatDatabase] updateMessage failed:', error)
            }
        },
        [loadMessagesFromDB]
    )

    const deleteMessage = useCallback(async (id: string) => {
        const db = ensureDb()
        if (!db) return
        try {
            await MessageModel.deleteMessage(db, id)
            setMessages((prev) => {
                const next = prev.filter((m) => m.id !== id)
                memoryMessagesCache.set(chatId, next)
                return next
            })
        } catch (error) {
            console.error('[useChatDatabase] deleteMessage failed:', error)
        }
    }, [chatId])

    const savePosition = useCallback(
        async (position: {
            scrollY: number
            contentHeight: number
            contentOffsetHeight: number
            lastMessageId?: string | null
        }) => {
            const db = ensureDb()
            if (!db) return
            try {
                await ChatPositionModel.savePosition(db, {
                    chatId,
                    scrollY: position.scrollY,
                    contentHeight: position.contentHeight,
                    contentOffsetHeight: position.contentOffsetHeight,
                    lastMessageId: position.lastMessageId ?? null,
                    updatedAt: Date.now(),
                })
            } catch (error) {
                console.error('[useChatDatabase] savePosition failed:', error)
            }
        },
        [chatId]
    )

    const loadPosition = useCallback(async (): Promise<ChatPosition | null> => {
        const db = ensureDb()
        if (!db) return null
        try {
            const rec = await ChatPositionModel.getPosition(db, chatId)
            if (!rec) return null
            return {
                chatId: rec.chatId,
                scrollY: rec.scrollY,
                contentHeight: rec.contentHeight,
                contentOffsetHeight: rec.contentOffsetHeight,
                lastMessageId: rec.lastMessageId,
                updatedAt: rec.updatedAt.getTime(),
            }
        } catch (error) {
            console.error('[useChatDatabase] loadPosition failed:', error)
            return null
        }
    }, [chatId])

    const deletePosition = useCallback(async () => {
        const db = ensureDb()
        if (!db) return
        try {
            await ChatPositionModel.deletePosition(db, chatId)
        } catch (error) {
            console.error('[useChatDatabase] deletePosition failed:', error)
        }
    }, [chatId])

    const clearChat = useCallback(async () => {
        const db = ensureDb()
        if (!db) return
        try {
            const records = await MessageModel.fetchMessagesForChat(db, chatId, 10000)
            await db.write(async () => {
                await db.batch(
                    ...records.map((rec) => rec.prepareDestroyPermanently())
                )
            })
            await deletePosition()
            memoryMessagesCache.delete(chatId)
            setMessages([])
            cursorRef.current = { direction: 'older', cursor: null, limit: 50 }
            loadedFromServerRef.current = false
            setHasMore(true)
        } catch (error) {
            console.error('[useChatDatabase] clearChat failed:', error)
        }
    }, [chatId, deletePosition])

    return {
        messages,
        setMessages,
        dbReady,
        hasMore,
        isLoading,
        isInitialLoading,
        loadMessages,
        loadOlder,
        loadNewer,
        appendMessage,
        updateMessage,
        deleteMessage,
        savePosition,
        loadPosition,
        deletePosition,
        clearChat,
    }
}
