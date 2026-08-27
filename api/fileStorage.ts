import { baseFileStorageUrl } from "@/constants/baseurls";
import { formirateHeader } from "@/utils/seed/formirateHeaders";

export async function uploadToFileStorage(files: File[], category?: string) {
    const { headers } = await formirateHeader("multipart/form-data");
    
    const formData = new FormData();
    
    files.forEach(file => {
        formData.append("files", file);
    });

    if (category) {
        formData.append("category", category);
    }
    
    const response = await fetch(baseFileStorageUrl + `/files`, {
        method: "POST",
        headers,
        body: formData,
    });
    
    const data = await response.json();
    return data;
}

export async function updateFileInStorage(filePath: string, newFile: File) {
    const { headers } = await formirateHeader("multipart/form-data");
    
    const formData = new FormData();
    formData.append("filepath", filePath);
    formData.append("files", newFile);
    
    const response = await fetch(baseFileStorageUrl + `/files`, {
        method: "PUT",
        headers,
        body: formData,
    });
    
    const data = await response.json();
    return data;
}

export async function deleteFromFileStorage(paths: string[]) {
    const { headers } = await formirateHeader("application/json");
    
    const body = JSON.stringify({ paths });
    
    const response = await fetch(baseFileStorageUrl + `/files`, {
        method: "DELETE",
        headers,
        body,
    });
    
    const data = await response.json();
    return data;
}

export async function issueTemporaryURL(links: string[]) {
    const { headers } = await formirateHeader("application/json");
    
    const body = JSON.stringify({ links });
    
    const response = await fetch(baseFileStorageUrl + `/files/temporary_url`, {
        method: "POST",
        headers,
        body,
    });
    
    const data = await response.json();
    return data;
}
