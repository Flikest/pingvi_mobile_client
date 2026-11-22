/**
 * Миграции схемы WatermelonDB.
 * При изменении схемы (schema.ts) нужно инкрементировать version и добавить миграцию здесь,
 * чтобы данные пользователей не стирались при обновлении приложения.
 */

import { schemaMigrations } from '@nozbe/watermelondb/Schema/migrations'

export default schemaMigrations({
    // Пример миграции (раскомментировать при необходимости):
    // migrations: [
    //   {
    //     version: 1,
    //     fromVersion: 0,
    //     tableCreations: [ ... ],
    //     tableDeletions: [ ... ],
    //     tableChanges: [ ... ],
    //     indexCreations: [ ... ],
    //     indexDeletions: [ ... ],
    //   },
    // ],
    migrations: [],
})
