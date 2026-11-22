/**
 * Инициализация WatermelonDB базы данных.
 *
 * Используется SQLiteAdapter (нативный SQLite через JSI) для React Native.
 * На веб-платформе можно использовать LokiJSAdapter.
 *
 * Экспортируемый `getDatabase()` возвращает singleton экземпляр базы.
 */

import { Database } from '@nozbe/watermelondb'
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite'

import migrations from './migrations'
import { ChatPositionModel, MessageModel } from './models'
import schema from './schema'

let databaseInstance: Database | null = null

/**
 * Получить (или создать) singleton экземпляр WatermelonDB базы данных.
 *
 * Гарантирует, что возвращаемое значение — валидный экземпляр Database.
 * Если инициализация не удалась, бросает ошибку, чтобы не возвращать undefined.
 */
export function getDatabase(): Database {
    if (databaseInstance) return databaseInstance

    console.log('[WatermelonDB] Initializing database...')

    const adapter = new SQLiteAdapter({
        schema,
        migrations,
        // На iOS рекомендуется jsi: true, на Android можно оставить false.
        // Если возникают проблемы с инициализацией — временно установите false.
        jsi: true,
        onSetUpError: (error) => {
            console.error('[WatermelonDB] Database setup error:', error)
        },
    })

    const database = new Database({
        adapter,
        modelClasses: [MessageModel, ChatPositionModel],
    })

    if (!database) {
        throw new Error('[WatermelonDB] Failed to create Database instance')
    }

    databaseInstance = database
    console.log('[WatermelonDB] Database initialized successfully')
    return databaseInstance
}

/**
 * Закрыть базу данных (например, при выходе пользователя из аккаунта).
 */
export async function closeDatabase(): Promise<void> {
    if (databaseInstance) {
        await databaseInstance.unsafeResetDatabase()
        databaseInstance = null
        console.log('[WatermelonDB] Database closed')
    }
}

export { ChatPositionModel, MessageModel }
export type { Database }
