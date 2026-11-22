import { Database } from '@nozbe/watermelondb'
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite'
import { ModelClass } from '@nozbe/watermelondb/Table'

import schema from './schema'
import migrations from './migrations'
import { MessageModel, ChatPositionModel, TopicModel, ChannelPermissionModel } from './models'

const modelClasses: ModelClass[] = [
    MessageModel,
    ChatPositionModel,
    TopicModel,
    ChannelPermissionModel,
]

let databaseInstance: Database | null = null

export function getDatabase(): Database {
    if (databaseInstance) return databaseInstance

    const adapter = new SQLiteAdapter({
        schema,
        migrations,
        jsi: true,
        onSetUpError: (error) => {
            console.error('[WatermelonDB] Database setup error:', error)
        },
    })

    const database = new Database({
        adapter,
        modelClasses,
    })

    databaseInstance = database
    return database
}

export async function closeDatabase(): Promise<void> {
    if (databaseInstance) {
        await databaseInstance.unsafeDestroyDatabase()
        databaseInstance = null
    }
}
