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
    const [messages, setMessages] = useState<LocalMessage[]>([])
    const [dbReady, setDbReady] = useState(false)
    const [hasMore, setHasMore] = useState(true)
    const [isLoading, setIsLoading] = useState(false)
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

    /** Загрузить сообщения из локальной WatermelonDB (мгновенно) */
    const loadMessagesFromDB = useCallback(async () => {
        const db = ensureDb()
        if (!db) return
        try {
            const records = await MessageModel.fetchMessagesForChat(db, chatId)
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
            setMessages(mapped)
        } catch (error) {
            console.error('[useChatDatabase] loadMessagesFromDB failed:', error)
        }
    }, [chatId])

    /** Загрузить сообщения с сервера (по батчам) и сохранить в БД */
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

                if (page.messages && page.messages.length > 0) {
                    // createMessage уже @writer — внешний db.write не нужен
                    for (const m of page.messages) {
                        await MessageModel.createMessage(db, {
                            id: m.id,
                            chatId: m.chat_id,
                            senderId: m.sender_id,
                            message: m.message,
                            isMy: m.is_my,
                            isSystem: m.is_system,
                            replyToId: m.reply_to_id || null,
                            createdAt: m.created_at,
                            updatedAt: m.updated_at,
                        })
                    }

                    // Обновить курсор для следующей загрузки
                    const lastMsg = page.messages[page.messages.length - 1]
                    cursorRef.current = {
                        direction,
                        cursor: lastMsg.id,
                        limit: cursorRef.current.limit,
                    }
                    setHasMore(page.has_more)
                }

                loadedFromServerRef.current = true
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
        // 1. Сначала из локальной БД (мгновенно)
        await loadMessagesFromDB()
        // 2. Затем с сервера, если ещё не загружали
        if (!loadedFromServerRef.current) {
            await loadMessagesFromServer('older')
            // After server load, reload from DB to get updated messages
            // so that createMessage saving to DB is reflected in state
            await loadMessagesFromDB()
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
            // createMessage уже @writer — внешний db.write не нужен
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
                return [...prev, message as LocalMessage]
            })
        } catch (error) {
            console.error('[useChatDatabase] appendMessage failed:', error)
        }
    }, [])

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
            setMessages((prev) => prev.filter((m) => m.id !== id))
        } catch (error) {
            console.error('[useChatDatabase] deleteMessage failed:', error)
        }
    }, [])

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
            const records = await MessageModel.fetchMessagesForChat(db, chatId)
            // Массовое удаление через batch — идиоматично для WatermelonDB
            await db.write(async () => {
                await db.batch(
                    ...records.map((rec) => rec.prepareDestroyPermanently())
                )
            })
            await deletePosition()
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
