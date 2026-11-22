import { schemaMigrations } from '@nozbe/watermelondb/Schema/migrations'

export default schemaMigrations({
    migrations: [
        {
            // Миграция с версии 1 на версию 2 — добавление таблиц topics и channel_permissions
            // WatermelonDB автоматически выполнит CREATE TABLE для новых таблиц,
            // но мы можем добавить здесь кастомную логику если нужно
        },
    ],
})
