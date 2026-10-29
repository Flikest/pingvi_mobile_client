import { baseFileStorageUrl } from "@/constants/baseurls";
import { FileStatus, FileUploadProgress, IssueTemporaryURLResponse } from "@/dto/fileStorage";
import { getToken } from "@/tokens/tokenStorage";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { apiFetch } from "@/utils/seed/apiClient";

export async function uploadToFileStorage(files: File[], category?: string) {
    const { headers } = await formirateHeader("multipart/form-data");
    
    const formData = new FormData();
    
    files.forEach(file => {
        formData.append("files", file);
    });

    if (category) {
        formData.append("category", category);
    }
    
    const response = await apiFetch(baseFileStorageUrl + `files`, {
        method: "POST",
        headers,
        body: formData,
    });
    
    const data = await response.json();
    return data as {files: FileStatus[]};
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
    
    const data = await response.json();
    return data as {result: IssueTemporaryURLResponse};
}

/**
 * Загружает файлы в файловое хранилище (S3) с индикацией прогресса.
 * Использует XMLHttpRequest, потому что fetch в React Native не отдаёт
 * события прогресса загрузки (upload.onprogress).
 * Все файлы улетают в одном multipart-запросе, прогресс — общий по пакету.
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

    const formData = new FormData();
    files.forEach(file => {
        formData.append("files", file as any);
    });
    if (category) {
        formData.append("category", category);
    }

    // ... rest of the function
    onProgress([...snapshot]);

    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", baseFileStorageUrl + `files`, true);
        // Content-Type не ставим вручную — XHR сам проставит boundary multipart/form-data
        xhr.setRequestHeader("Authorization", `Bearer ${token}`);

        xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
                const progress = Math.round((event.loaded / event.total) * 100);
                snapshot.forEach(entry => {
                    entry.loaded = event.loaded;
                    entry.total = event.total;
                    entry.progress = progress;
                });
                onProgress([...snapshot]);
            }
        };

        xhr.onload = () => {
            snapshot.forEach(entry => {
                entry.progress = 100;
            });
            onProgress([...snapshot]);

            if (xhr.status >= 200 && xhr.status < 300) {
                try {
                    const data = JSON.parse(xhr.responseText) as { files: FileStatus[] };
                    resolve({ files: data.files ?? [] });
                } catch {
                    reject(new Error('Не удалось разобрать ответ хранилища'));
                }
            } else {
                reject(new Error(`Ошибка хранилища (${xhr.status})`));
            }
        };

        xhr.onerror = () => reject(new Error('Ошибка сети при загрузке в хранилище'));
        xhr.ontimeout = () => reject(new Error('Превышено время ожидания загрузки'));
        xhr.timeout = 300000; // 5 мин

        xhr.send(formData);
    });
}
