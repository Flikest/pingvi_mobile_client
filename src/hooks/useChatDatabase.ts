import { useState, useEffect, useCallback, useRef } from 'react'
import { getDatabase } from '@/src/database/database'
import { MessageModel, ChatPositionModel } from '@/src/database/models'
import type { Message, MessageCursor, MessagesPage } from '@/dto/messages'
import type { Database } from '@nozbe/watermelondb'
import { getMessages } from '@/api/messages'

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

export function useChatDatabase(chatId: string) {
    const [messages, setMessages] = useState<LocalMessage[]>([])
    const [dbReady, setDbReady] = useState(false)
    const [hasMore, setHasMore] = useState(true)
    const [isLoading, setIsLoading] = useState(false)
    const dbRef = useRef<Database | null>(null)
    const cursorRef = useRef<MessageCursor>({ direction: 'older', cursor: null, limit: 50 })
    const loadedFromServerRef = useRef<boolean>(false)
    const initialLoadRef = useRef<boolean>(true)

    useEffect(() => {
        const db = getDatabase()
        dbRef.current = db
        setDbReady(true)
    }, [])

    const waitForDB = useCallback(async <T>(promise: Promise<T>): Promise<T | null> => {
        if (!dbRef.current) {
            await new Promise(resolve => setTimeout(resolve, 500))
            return waitForDB(promise)
        }
        if (!dbReady) {
            await new Promise(resolve => setTimeout(resolve, 500))
            return waitForDB(promise)
        }
        try {
            return await promise
        } catch (error) {
            console.error('[useChatDatabase] waitForDB error:', error)
            return null
        }
    }, [dbRef, dbReady])

    const loadMessagesFromDB = useCallback(async () => {
        if (!dbRef.current) return
        const db = dbRef.current
        try {
            const records = await MessageModel.fetchMessagesForChat(db, chatId)
            const mapped: LocalMessage[] = records.map((rec: any) => ({
                id: rec.id,
                chat_id: rec.chatId,
                sender_id: rec.senderId,
                message: rec.message,
                is_my: rec.isMy,
                is_system: rec.isSystem,
                reply_to_id: rec.replyToId ?? '',
                created_at: rec.createdAt.getTime().toString(),
                updated_at: rec.updatedAt != null ? rec.updatedAt.toString() : undefined,
            }))
            setMessages(mapped)
        } catch (error) {
            console.error('[useChatDatabase] loadMessagesFromDB failed:', error)
        }
    }, [chatId, dbRef])

    const loadMessagesFromServer = useCallback(async (direction: 'older' | 'newer' = 'older'): Promise<boolean> => {
        if (!dbRef.current || !dbReady) return false
        const db = dbRef.current
        setIsLoading(true)
        try {
            const cursor: MessageCursor = {
                direction,
                cursor: cursorRef.current.cursor,
                limit: cursorRef.current.limit,
            }
            const page: MessagesPage = await getMessages(chatId, cursor)

            if (page.messages && page.messages.length > 0) {
                // Only update state if we got new messages from server
                await db.write(async () => {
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
                })

                const lastMsg = page.messages[page.messages.length - 1]
                cursorRef.current = {
                    direction,
                    cursor: lastMsg.id,
                    limit: cursorRef.current.limit,
                }
                setHasMore(page.has_more)
                // Only update UI if server returned actual new messages
                // Compare last message ID and count with current cache
                const lastCachedId = messages.length > 0 ? messages[messages.length - 1].id : ''
                const serverMsgIds = page.messages.map((m: any) => m.id)
                const hasNewMessages = serverMsgIds.some((id: string) => id !== lastCachedId) || serverMsgIds.length !== messages.length
                if (hasNewMessages) {
                    setMessages(page.messages)
                }
            }
            )
            loadedFromServerRef.current = true
            return page.has_more
        } catch (error) {
            console.error('[useChatDatabase] loadMessagesFromServer failed:', error)
            return false
        } finally {
            setIsLoading(false)
        }
    }, [chatId, dbRef, dbReady])

    const loadMessages = useCallback(async () => {
        if (!dbRef.current) return
        // Phase 1: Always show cached messages from DB first (instant)
        await loadMessagesFromDB()
        
        // Phase 2: If this is the initial load and we haven't loaded from server yet
        if (initialLoadRef.current && !loadedFromServerRef.current && dbReady) {
            initialLoadRef.current = false
            // Try to load newer messages from server (messages after the last cached one)
            // Since we show cached first, we load 'newer' to get any new messages
            const hadMore = await loadMessagesFromServer('newer')
            // If server had no new messages, we already have the latest from cache
            // If server had new messages, they've already replaced the state above
        }
    }, [chatId, dbRef, dbReady, loadMessagesFromDB, loadMessagesFromServer])

    const loadOlder = useCallback(async () => {
        if (isLoading || !hasMore) return
        await loadMessagesFromServer('older')
    }, [isLoading, hasMore, loadMessagesFromServer])

    const loadNewer = useCallback(async () => {
        if (isLoading) return
        await loadMessagesFromServer('newer')
    }, [isLoading, loadMessagesFromServer])

    const appendMessage = useCallback(async (message: Message) => {
        if (!dbRef.current || !dbReady) return
        const db = dbRef.current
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
                // If this message has _pending flag and _tempId, it's a temporary message
                // that should be replaced by the server response, not added here
                if (message._pending && message._tempId) {
                    // Don't add pending messages here - they'll be handled by ChatView
                    return prev
                }
                if (prev.some((m) => m.id === message.id)) return prev
                return [...prev, message as LocalMessage]
            })
        } catch (error) {
            console.error('[useChatDatabase] appendMessage failed:', error)
        }
    }, [dbRef, dbReady])

    const updateMessage = useCallback(async (id: string, fields: { message?: string; isMy?: boolean; isSystem?: boolean }) => {
        if (!dbRef.current || !dbReady) return
        const db = dbRef.current
        try {
            await MessageModel.updateMessage(db, id, fields)
            await loadMessagesFromDB()
        } catch (error) {
            console.error('[useChatDatabase] updateMessage failed:', error)
        }
    }, [loadMessagesFromDB, dbRef, dbReady])

    const deleteMessage = useCallback(async (id: string) => {
        if (!dbRef.current || !dbReady) return
        const db = dbRef.current
        try {
            await MessageModel.deleteMessage(db, id)
            setMessages((prev) => prev.filter((m) => m.id !== id))
        } catch (error) {
            console.error('[useChatDatabase] deleteMessage failed:', error)
        }
    }, [dbRef, dbReady])

    const savePosition = useCallback(async (position: { scrollY: number; contentHeight: number; contentOffsetHeight: number; lastMessageId?: string | null }) => {
        if (!dbRef.current || !dbReady) return
        const db = dbRef.current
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
    }, [chatId, dbRef, dbReady])

    const loadPosition = useCallback(async (): Promise<ChatPosition | null> => {
        if (!dbRef.current || !dbReady) return null
        const db = dbRef.current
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
    }, [chatId, dbRef, dbReady])

    const deletePosition = useCallback(async () => {
        if (!dbRef.current || !dbReady) return
        const db = dbRef.current
        try {
            await ChatPositionModel.deletePosition(db, chatId)
        } catch (error) {
            console.error('[useChatDatabase] deletePosition failed:', error)
        }
    }, [chatId, dbRef, dbReady])

    const clearChat = useCallback(async () => {
        if (!dbRef.current || !dbReady) return
        const db = dbRef.current
        try {
            const records = await MessageModel.fetchMessagesForChat(db, chatId)
            await db.write(async () => {
                for (const rec of records) {
                    await rec.destroyPermanently()
                }
            })
            await deletePosition()
            setMessages([])
            cursorRef.current = { direction: 'older', cursor: null, limit: 50 }
            loadedFromServerRef.current = false
            setHasMore(true)
            initialLoadRef.current = true
        } catch (error) {
            console.error('[useChatDatabase] clearChat failed:', error)
        }
    }, [chatId, deletePosition, dbRef, dbReady])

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
