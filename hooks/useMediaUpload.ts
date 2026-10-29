import { useCallback, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { uploadFilesWithProgress } from '@/api/fileStorage';
import { issueTemporaryURL } from '@/api/fileStorage';
import { FileStatus, FileUploadProgress } from '@/dto/fileStorage';

export type MediaKind = 'photo' | 'video';

type RawFile = File | { uri: string; name: string; type: string };

export type MediaUploadItem = {
    id: string;
    fileName: string;
    /** Локальный URI файла для превью (RN) или object-URL (веб) */
    previewUri: string;
    kind: MediaKind;
    status: 'uploading' | 'done' | 'error';
    progress: number; // 0..100
    /** Путь к файлу в хранилище (dilename из ответа сервера) */
    s3Path?: string;
    /** Временная ссылка для просмотра/рендеринга в чате */
    viewUrl?: string;
    error?: string;
};

/**
 * Управляет загрузкой медиафайлов в файловое хранилище (S3):
 *  - отслеживает прогресс каждой загрузки,
 *  - после загрузки запрашивает временные ссылки (issueTemporaryURL),
 *  - позволяет отменить/удалить загрузку и повторить неудачную.
 */
export function useMediaUpload() {
    const [uploads, setUploads] = useState<MediaUploadItem[]>([]);
    // object-URL превью на вебе, которые нужно отозвать, чтобы не течь памятью
    const objectUrlsRef = useRef<Set<string>>(new Set());
    // файлы по id элемента — для повторной загрузки (retry)
    const fileMapRef = useRef<Map<string, RawFile>>(new Map());
    const kindMapRef = useRef<Map<string, MediaKind>>(new Map());

    const revokePreview = useCallback((uri?: string) => {
        if (uri && Platform.OS === 'web' && uri.startsWith('blob:')) {
            URL.revokeObjectURL(uri);
            objectUrlsRef.current.delete(uri);
        }
    }, []);

    /**
     * Загружает пакет файлов. Добавляет элементы в состояние, ведёт прогресс,
     * по окончании запрашивает временные URL для просмотра в чате.
     */
    const runUpload = useCallback(async (
        filesWithKind: { file: RawFile; kind: MediaKind }[],
        { category, reuseId }: { category?: string; reuseId?: string } = {}
    ): Promise<MediaUploadItem[]> => {
        const items: MediaUploadItem[] = filesWithKind.map((fileWithKind, index) => {
            const { file, kind } = fileWithKind;
            const id = reuseId ?? `${Date.now()}-${Math.random().toString(36).slice(2)}-${index}`;
            const previewUri = 'uri' in file
                ? file.uri
                : (() => {
                      const url = URL.createObjectURL(file as Blob);
                      objectUrlsRef.current.add(url);
                      return url;
                  })();
            fileMapRef.current.set(id, file);
            kindMapRef.current.set(id, kind);
            return {
                id,
                fileName: file.name,
                previewUri,
                kind,
                status: 'uploading' as const,
                progress: 0,
            };
        });

        setUploads(prev => [...prev, ...items]);

        try {
            const { files: statuses } = await uploadFilesWithProgress(
                filesWithKind.map(f => f.file),
                {
                    category,
                    onProgress: (progress: FileUploadProgress[]) => {
                        const p = progress[0]?.progress ?? 0;
                        const ids = new Set(items.map(item => item.id));
                        setUploads(prev => prev.map(item =>
                            ids.has(item.id) ? { ...item, progress: p, status: 'uploading' } : item
                        ));
                    },
                }
            );

            const links = statuses.map((s: FileStatus) => s.dilename).filter(Boolean);
            let viewUrls: string[] = [];
            if (links.length) {
                const res = await issueTemporaryURL(links);
                const results = res?.result;
                const arr = Array.isArray(results) ? results : (results ? [results] : []);
                viewUrls = links.map((_, i) => arr[i]?.temporaryURL ?? '');
            }

            const finalItems: MediaUploadItem[] = items.map((item, index) => {
                const st = statuses[index];
                if (st?.error) {
                    return { ...item, status: 'error', error: st.error, progress: 100 };
                }
                revokePreview(item.previewUri);
                return {
                    ...item,
                    status: 'done' as const,
                    progress: 100,
                    s3Path: st?.dilename,
                    viewUrl: viewUrls[index],
                };
            });

            setUploads(prev => prev.map(item => {
                const match = finalItems.find(f => f.id === item.id);
                return match ?? item;
            }));

            return finalItems;
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Ошибка загрузки файла';
            setUploads(prev => prev.map(item =>
                items.some(i => i.id === item.id) ? { ...item, status: 'error', error: message } : item
            ));
            throw error;
        }
    }, [revokePreview]);
    const startUpload = useCallback((filesWithKind: { file: RawFile; kind: MediaKind }[], category?: string) => {
        return runUpload(filesWithKind, { category });
    }, [runUpload]);

    /**
     * Повторить загрузку элемента с ошибкой (сохраняется его id).
     */
    const retry = useCallback(async (id: string) => {
        const file = fileMapRef.current.get(id);
        const kind = kindMapRef.current.get(id);
        if (!file || !kind) return;

        setUploads(prev => prev.map(item =>
            item.id === id ? { ...item, status: 'uploading', progress: 0, error: undefined } : item
        ));

        await runUpload([{ file, kind }], { category: undefined, reuseId: id });
    }, [runUpload]);

    const remove = useCallback((id: string) => {
        const item = uploads.find(i => i.id === id);
        revokePreview(item?.previewUri);
        fileMapRef.current.delete(id);
        kindMapRef.current.delete(id);
        setUploads(prev => prev.filter(item => item.id !== id));
    }, [uploads, revokePreview]);

    const clearDone = useCallback(() => {
        setUploads(prev => {
            const toRemove = prev.filter(item => item.status === 'done');
            toRemove.forEach(item => revokePreview(item.previewUri));
            return prev.filter(item => item.status !== 'done');
        });
    }, [revokePreview]);

    const clearAll = useCallback(() => {
        setUploads(prev => {
            prev.forEach(item => revokePreview(item.previewUri));
            fileMapRef.current.clear();
            kindMapRef.current.clear();
            return [];
        });
    }, [revokePreview]);

    const isUploading = uploads.some(item => item.status === 'uploading');
    const doneItems = uploads.filter(item => item.status === 'done');
    const errorItems = uploads.filter(item => item.status === 'error');

    return {
        uploads,
        isUploading,
        doneItems,
        errorItems,
        startUpload,
        remove,
        retry,
        clearDone,
        clearAll,
    };
}
