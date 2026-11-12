import { baseFileStorageUrl } from "@/constants/baseurls";
import { FileStatus, FileUploadProgress, IssueTemporaryURLResponse } from "@/dto/fileStorage";
import { getToken } from "@/tokens/tokenStorage";
import { apiFetch } from "@/utils/seed/apiClient";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import * as FileSystem from 'expo-file-system/legacy';
import { FileSystemUploadType } from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { refreshTokens } from "./sso";

// ---------- Вспомогательное: приводит content:// URI (Android MediaStore) к file:// ----------
// expo-file-system uploadAsync не умеет читать content:// URIs напрямую на Android.
// Копируем такой файл в кэш приложения, чтобы получить обычный file:// URI,
// который сервер сможет принять multipart-запросом.
async function resolveUriForUpload(uri: string): Promise<string> {
    if (Platform.OS === 'android' && uri && uri.startsWith('content://')) {
        const ext = uri.includes('.') ? (uri.split('.').pop() ?? 'jpg') : 'jpg';
        const targetUri = `${FileSystem.cacheDirectory}picked_${Date.now()}.${ext}`;
        try {
            await FileSystem.copyAsync({ from: uri, to: targetUri });
            console.log('[upload] content:// copied to cache:', targetUri);
            return targetUri;
        } catch (e) {
            console.error('[upload] failed to copy content:// uri to cache, using original:', e);
            return uri;
        }
    }
    return uri;
}

// Категории, которые попадают в публичный bucket (как на сервере в UploadToFileStorage)
const PUBLIC_CATEGORIES = ['avatar', 'emoji', 'sticker'];

function getBucketForCategory(category: string): string {
    return PUBLIC_CATEGORIES.includes(category) ? 'public' : 'private';
}

export async function uploadToFileStorage(
    files: (any | { uri: string; name: string; type: string })[],
    category?: string
): Promise<{ files: FileStatus[] }> {
    // ---------- ШАГ 1: токен ----------
    let token: string | null = null;
    try {
        token = await getToken('access_token');
        console.log('[upload] token', {
            present: !!token,
            length: token?.length ?? 0,
            prefix: token ? token.slice(0, 10) + '…' : null,
        });
    } catch (e) {
        console.error('[upload] token FAILED', e);
        throw e;
    }
    if (!token) {
        console.error('[upload] no token — aborting');
        throw new Error('No access_token');
    }

    // ---------- ШАГ 2: подготовка файлов ----------
    const uploads: { uri: string; name: string; type: string }[] = [];
    files.forEach((file, i) => {
        const isRNObject = file && typeof file === 'object' && 'uri' in file;

        if (isRNObject) {
            const rnFile = file as { uri: string; name?: string; type?: string };
            let cleanUri = rnFile.uri;

            if (!cleanUri) {
                console.error(`[upload] file[${i}] HAS NO URI`);
            }

            if (
                Platform.OS === 'android' &&
                cleanUri &&
                !cleanUri.startsWith('file://') &&
                !cleanUri.startsWith('content://') &&
                !cleanUri.startsWith('ph://') &&
                !cleanUri.startsWith('assets-library://')
            ) {
                cleanUri = `file://${cleanUri}`;
                console.log('[upload] patched Android URI:', cleanUri);
            }

            uploads.push({
                uri: cleanUri,
                name: rnFile.name ?? `file_${i}.jpg`,
                type: rnFile.type ?? 'image/jpeg',
            });
        } else {
            uploads.push({
                uri: (file as any).uri ?? '',
                name: (file as any).name ?? `file_${i}.jpg`,
                type: (file as any).type ?? 'application/octet-stream',
            });
        }
    });

    if (category) {
        console.log('[upload] category:', category);
    }

    // ---------- ШАГ 3: загрузка через expo-file-system ----------
    const url = baseFileStorageUrl + 'files';
    console.log('[upload] url:', url);

    const results: FileStatus[] = [];

    for (const file of uploads) {
        try {
            const resolvedUri = await resolveUriForUpload(file.uri);
            console.log('[upload] uploading file:', {
                name: file.name,
                type: file.type,
                originalUri: file.uri,
                resolvedUri,
                isContentUri: file.uri.startsWith('content://'),
            });
            const uploadResult = await FileSystem.uploadAsync(url, resolvedUri, {
                httpMethod: 'POST',
                uploadType: FileSystemUploadType.MULTIPART,
                headers: {
                    Authorization: `${token}`,
                },
                fieldName: 'files',
                mimeType: file.type,
                parameters: {
                    category: category ?? 'default',
                    filepath: `${getBucketForCategory(category ?? 'default')}/${category ?? 'default'}/${file.name}`,
                },
            });

            if (uploadResult.status === 401) {
                await refreshTokens();
                return await uploadToFileStorage(files, category);
            }

            console.log('[upload] result:', {
                status: uploadResult.status,
                bodyPreview: uploadResult.body?.slice(0, 1000),
            });

            if (uploadResult.status >= 200 && uploadResult.status < 300) {
// Go-сервер отдаёт JSON с заглавными буквами (Filename, Status, Bucket, Error),
// поэтому читаем оба варианта регистра на случай مختلف конфигураций Gin.
type UploadedFileRaw = {
    filename?: string;
    Filename?: string;
    url?: string;
    status?: string;
    Status?: string;
    bucket?: string;
    Bucket?: string;
    error?: string;
    Error?: string;
};


let data: { files: UploadedFileRaw[] };
try {
                    data = JSON.parse(uploadResult.body);
                } catch (parseErr) {
                    console.error('[upload] JSON parse failed:', parseErr, 'body:', uploadResult.body);
                    results.push({
                        filename: '',
                        status: 'error',
                        url: "",
                        bucket: '',
                        error: `Не удалось распарсить ответ сервера: ${parseErr instanceof Error ? parseErr.message : String(parseErr)}`,
                    });
                    continue;
                }
                const mapped = data.files?.map(f => ({
                    filename: f.filename ?? f.Filename ?? '',
                    status: f.status ?? f.Status ?? '',
                    url: f.url ?? f.url ?? '',
                    bucket: f.bucket ?? f.Bucket ?? '',
                    error: f.error ?? f.Error ?? '',
                })) ?? [];

                console.log('[upload] parsed data:', {
                    filesCount: mapped.length,
                    firstDilename: mapped[0]?.filename,
                    firstBucket: mapped[0]?.bucket,
                    firstStatus: mapped[0]?.status,
                    firstError: mapped[0]?.error,
                });
                results.push(...mapped);
            } else {
                console.error('[upload] server error:', uploadResult.status, uploadResult.body);
                results.push({
                    filename: '',
                    status: 'error',
                    url: "",
                    bucket: '',
                    error: `Ошибка хранилища (${uploadResult.status})`,
                });
            }
        } catch (e) {
            console.error('[upload] upload failed for', file.name, e);
            results.push({
                filename: '',
                url: "",
                status: 'error',
                bucket: '',
                error: e instanceof Error ? e.message : String(e),
            });
        }
    }

    console.log('[upload] final results:', results[0].bucket);
    return { files: results };
}


export async function updateFileInStorage(filePath: string, newFile: File) {
    const { headers } = await formirateHeader("multipart/form-data");

    const formData = new FormData();
    formData.append("filepath", filePath);
    formData.append("files", newFile);

    const response = await apiFetch(baseFileStorageUrl + `files`, {
        method: "PUT",
        headers,
        body: formData,
    });

    if (response.status === 401) {
        await refreshTokens();
        return await updateFileInStorage(filePath, newFile);
    }

    const data = await response.json();
    return data as {files: FileStatus[]};
}

export async function deleteFromFileStorage(paths: string[]) {
    const { headers } = await formirateHeader("application/json");

    const body = JSON.stringify({ paths });

    const response = await apiFetch(baseFileStorageUrl + `files`, {
        method: "DELETE",
        headers,
        body,
    });

    if (response.status === 401) {
        await refreshTokens();
        return await deleteFromFileStorage(paths);
    }

    const data = await response.json();
    return data as {files: FileStatus[]};
}

export async function issueTemporaryURL(links: string[]) {
    const { headers } = await formirateHeader("application/json");

    const body = JSON.stringify({ links });

    const response = await apiFetch(baseFileStorageUrl + `files/temporary_url`, {
        method: "POST",
        headers,
        body,
    });

    if (response.status === 401) {
        await refreshTokens();
        return await issueTemporaryURL(links);
    }

    const data = await response.json();
    return data as {result: IssueTemporaryURLResponse};
}

/**
 * Загружает файлы в файловое хранилище (S3) с индикацией прогресса.
 * Использует expo-file-system.uploadAsync вместо XMLHttpRequest.
 * Все файлы улетают по одному запросу, прогресс — по каждому файлу.
 *
 * @param files — файлы (веб: File; RN: { uri, name, type })
 * @param category — категория хранилища
 * @param onProgress — колбэк с текущим прогрессом каждого файла (0..100)
 */
export async function uploadFilesWithProgress(
    files: (File | { uri: string; name: string; type: string })[],
    { category, onProgress }: { category?: string; onProgress: (progress: FileUploadProgress[]) => void }
): Promise<{ files: FileStatus[] }> {
    const token = await getToken('access_token');

    const uploads: { uri: string; name: string; type: string }[] = [];
    files.forEach(file => {
        const isRNObject = file && typeof file === 'object' && 'uri' in file;
        if (isRNObject) {
            const rnFile = file as { uri: string; name?: string; type?: string };
            let cleanUri = rnFile.uri;
            if (Platform.OS === 'android' && cleanUri && !cleanUri.startsWith('file://') && !cleanUri.startsWith('content://') && !cleanUri.startsWith('ph://') && !cleanUri.startsWith('assets-library://')) {
                cleanUri = `file://${cleanUri}`;
            }
            uploads.push({
                uri: cleanUri,
                name: rnFile.name ?? '',
                type: rnFile.type ?? 'application/octet-stream',
            });
        } else {
            uploads.push({
                uri: (file as any).uri ?? '',
                name: (file as any).name ?? '',
                type: (file as any).type ?? 'application/octet-stream',
            });
        }
    });

    const snapshot: FileUploadProgress[] = uploads.map((file, index) => ({
        index,
        fileName: file.name,
        loaded: 0,
        total: 0,
        progress: 0,
    }));

    onProgress([...snapshot]);

    const url = baseFileStorageUrl + 'files';
    const results: FileStatus[] = [];

    for (let i = 0; i < uploads.length; i++) {
        const file = uploads[i];
        try {
            const uploadResult = await FileSystem.uploadAsync(url, file.uri, {
                httpMethod: 'POST',
                uploadType: FileSystemUploadType.MULTIPART,
                headers: {
                    Authorization: `${token}`,
                },
                fieldName: 'files',
                mimeType: file.type,
            });

            if (uploadResult.status === 401) {
                await refreshTokens();
                return await uploadFilesWithProgress(files, {category, onProgress});
            }

            if (uploadResult.status >= 200 && uploadResult.status < 300) {
                const data = JSON.parse(uploadResult.body) as { files: FileStatus[] };
                const fileResults = data.files?.map(f => ({
                    filename: f.filename ?? f.filename ?? '',
                    status: f.status,
                    url: f.url,
                    bucket: f.bucket,
                    error: f.error ?? '',
                })) ?? [];
                results.push(...fileResults);

                snapshot[i].progress = 100;
                snapshot[i].loaded = snapshot[i].total;
                onProgress([...snapshot]);
            } else {
                snapshot[i].progress = 100;
                onProgress([...snapshot]);
                results.push({
                    filename: '',
                    url: "",
                    status: 'error',
                    bucket: '',
                    error: `Ошибка хранилища (${uploadResult.status})`,
                });
            }
        } catch (e) {
            snapshot[i].progress = 100;
            onProgress([...snapshot]);
            const msg = e instanceof Error ? e.message : String(e);
            // На Android загрузка может быть прервана при закрытии модалки /
            // уходе в фон — сервер увидит отмену контекста. Не падали со stack trace,
            // а записываем ошибку и продолжаем.
            console.error('[upload] upload failed for', file.name, msg);
            results.push({
                filename: '',
                url: "",
                status: 'error',
                bucket: '',
                error: msg,
            });
        }
    }

    return { files: results };
}
