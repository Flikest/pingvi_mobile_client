import * as FileSystem from 'expo-file-system/legacy';
import { initWhisper, WhisperContext } from 'whisper.rn';

const MODEL_NAME = 'ggml-base.bin';
const MODEL_URL = `https://huggingface.co{MODEL_NAME}`;
const MODEL_PATH = `${FileSystem.documentDirectory}${MODEL_NAME}`;

let cachedContext: WhisperContext | null = null;
let initPromise: Promise<WhisperContext> | null = null;

export async function getWhisperContext(
  onProgress?: (percent: number) => void
): Promise<WhisperContext> {
  if (cachedContext) return cachedContext;

  // Если инициализация уже идёт, ждём её завершения, а не запускаем вторую
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const fileInfo = await FileSystem.getInfoAsync(MODEL_PATH);

      if (!fileInfo.exists) {
        const downloadResumable = FileSystem.createDownloadResumable(
          MODEL_URL,
          MODEL_PATH,
          {},
          ({ totalBytesWritten, totalBytesExpectedToWrite }) => {
            if (onProgress && totalBytesExpectedToWrite > 0) {
              onProgress(Math.round((totalBytesWritten / totalBytesExpectedToWrite) * 100));
            }
          }
        );

        const result = await downloadResumable.downloadAsync();
        if (!result || result.status !== 200) {
          throw new Error('Не удалось скачать модель');
        }
      }

      cachedContext = await initWhisper({ filePath: MODEL_PATH });
      return cachedContext;
    } catch (error) {
      await FileSystem.deleteAsync(MODEL_PATH, { idempotent: true });
      throw error;
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
}

export async function transcribeAudio(
  uri: string,
  messageId: string,
  onProgress?: (percent: number) => void
): Promise<string> {
  const context = await getWhisperContext(onProgress);
  let localAudioPath = uri;

  // Если сообщение хранится на сервере, скачиваем его во временный кэш
  if (uri.startsWith('http://') || uri.startsWith('https://')) {
    const ext = uri.split('.').pop()?.split('?')[0] || 'wav';
    const cachePath = `${FileSystem.cacheDirectory}voice_${messageId}.${ext}`;
    const info = await FileSystem.getInfoAsync(cachePath);

    if (!info.exists) {
      const downloaded = await FileSystem.downloadAsync(uri, cachePath);
      localAudioPath = downloaded.uri;
    } else {
      localAudioPath = cachePath;
    }
  }

  const { promise } = context.transcribe(localAudioPath, {
    language: 'ru',
  });

  const { result } = await promise;
  return result?.trim() || 'Текст не распознан';
}
