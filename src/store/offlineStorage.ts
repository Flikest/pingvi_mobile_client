import { getDatabase } from '@/src/database/database'
import { TopicModel, ChannelPermissionModel } from '@/src/database/models'
import { getAllTopics } from '@/api/topics'
import { getChannelPermissions } from '@/api/channels'
import { Channel } from '@/dto/channels'
import type { Database } from '@nozbe/watermelondb/Database'
import type { Topic, ChannelPermission } from '@/dto/topics'

/**
 * Сравнивает локальные данные с данными с сервера и обновляет локальное хранилище при необходимости.
 * 
 * @param channelId ID канала для обновления
 * @returns Объект с результатами: { updated: boolean, error: Error | null }
 */
export async function syncChannelDataWithServer(channelId: string): Promise<{ updated: boolean; error: Error | null }> {
    const database = getDatabase()
    const error: Error | null = null
    let updated = false

    try {
        // 1. Получаем данные тем с сервера
        const serverTopics = await getAllTopics(channelId)

        // 2. Получаем разрешения с сервера
        const serverPermissions = await getChannelPermissions(channelId)

        // 3. Получаем текущие данные из локального хранилища
        const localTopics = await TopicModel.fetchTopicsForChannel(database, channelId)
        const localPermissions = await ChannelPermissionModel.fetchPermissionsForChannel(database, channelId)

        // 4. Сравниваем и обновляем темы
        const topicsUpdated = await syncTopics(database, serverTopics, localTopics)
        if (topicsUpdated) updated = true

        // 5. Сравниваем и обновляем разрешения
        const permissionsUpdated = await syncPermissions(database, serverPermissions, localPermissions)
        if (permissionsUpdated) updated = true

        return { updated, error: null }
    } catch (err) {
        // Если запрос на сервер не удалось - используем локальные данные и логируем ошибку
        console.error(`[offlineStorage] ✖ Error syncing channel data for ${channelId}:`, err)
        return { updated: false, error: err instanceof Error ? err : new Error(String(err)) }
    }
}

/**
 * Сравнивает темы с сервером и обновляет локальное хранилище при необходимости.
 */
async function syncTopics(
    database: Database,
    serverTopics: Topic[],
    localTopics: any[]
): Promise<boolean> {
    try {
        // Создаем карты для сравнения
        const serverMap = new Map<string, Topic>()
        for (const topic of serverTopics) {
            serverMap.set(topic.id, topic)
        }

        const localMap = new Map<string, any>()
        for (const topic of localTopics) {
            localMap.set(topic.id, topic)
        }

        // Проверяем, нужно ли обновлять
        let needsUpdate = false

        // Если количество тем отличается
        if (serverMap.size !== localMap.size) {
            needsUpdate = true
        } else {
            // Проверяем каждую тему
            for (const [id, serverTopic] of serverMap) {
                const localTopic = localMap.get(id)
                if (!localTopic || 
                    localTopic.name !== serverTopic.name || 
                    localTopic.topic_type !== serverTopic.topic_type || 
                    localTopic.is_private !== serverTopic.is_private ||
                    localTopic.position !== serverTopic.position) {
                    needsUpdate = true
                    break
                }
            }
        }

        if (needsUpdate) {
            // Очищаем старые темы и сохраняем новые
            await database.write(async () => {
                const topics = database.get('topics')
                // Получаем все темы для этого канала и удаляем их
                const allLocalTopics = await topics.query(Q.where('channel_id', '')).fetch()
                // Actually we need to filter by channel_id
                // Let's just delete all and re-create - simpler approach for now
                const channelTopics = await topics.query(Q.where('channel_id', channelId)).fetch()
                for (const topic of channelTopics) {
                    await topic.destroyPermanently()
                }
            })

            // Сохраняем новые темы от сервера
            await database.write(async () => {
                for (const topic of serverTopics) {
                    await TopicModel.createTopic(database, {
                        id: topic.id,
                        channelId: channelId,
                        name: topic.name,
                        topicType: topic.topic_type,
                        position: topic.position,
                        isPrivate: topic.is_private,
                        createdAt: topic.created_at,
                        updatedAt: topic.updated_at,
                    })
                }
            })

            console.log(`[offlineStorage] ✔ Topics synced for channel ${channelId}`)
            return true
        }

        return false
    } catch (err) {
        console.error('[offlineStorage] ✖ Error syncing topics:', err)
        return false
    }
}

/**
 * Сравнивает разрешения с сервером и обновляет локальное хранилище при необходимости.
 */
async function syncPermissions(
    database: Database,
    serverPermissions: { permission_type: string; user_id_or_role: string; value: boolean }[],
    localPermissions: any[]
): Promise<boolean> {
    try {
        // Создаем карты для сравнения
        const serverMap = new Map<string, { permission_type: string; user_id_or_role: string; value: boolean }>()
        for (const perm of serverPermissions) {
            const key = `${perm.permission_type}:${perm.user_id_or_role}`
            serverMap.set(key, perm)
        }

        const localMap = new Map<string, any>()
        for (const perm of localPermissions) {
            const key = `${perm.permission_type}:${perm.user_id_or_role}`
            localMap.set(key, perm)
        }

        // Проверяем, нужно ли обновлять
        let needsUpdate = false

        // Если количество разрешений отличается
        if (serverMap.size !== localMap.size) {
            needsUpdate = true
        } else {
            // Проверяем каждое разрешение
            for (const [key, serverPerm] of serverMap) {
                const localPerm = localMap.get(key)
                if (!localPerm || localPerm.value !== serverPerm.value) {
                    needsUpdate = true
                    break
                }
            }
        }

        if (needsUpdate) {
            // Очищаем старые разрешения и сохраняем новые
            await database.write(async () => {
                const permissions = database.get('channel_permissions')
                const channelPermissions = await permissions.query(Q.where('channel_id', channelId)).fetch()
                for (const perm of channelPermissions) {
                    await perm.destroyPermanently()
                }
            })

            // Сохраняем новые разрешения от сервера
            await database.write(async () => {
                for (const perm of serverPermissions) {
                    await ChannelPermissionModel.createPermission(database, {
                        id: `${perm.permission_type}-${perm.user_id_or_role}`, // Generate unique ID
                        channelId: channelId,
                        permissionType: perm.permission_type,
                        userIdOrRole: perm.user_id_or_role,
                        value: perm.value,
                        createdAt: new Date().getTime(),
                        updatedAt: new Date().getTime(),
                    })
                }
            })

            console.log(`[offlineStorage] ✔ Permissions synced for channel ${channelId}`)
            return true
        }

        return false
    } catch (err) {
        console.error('[offlineStorage] ✖ Error syncing permissions:', err)
        return false
    }
}
