declare module 'whisper.rn' {
  export interface TranscribeOptions {
    language?: string;
    translate?: boolean;
    maxLen?: number;
    maxContext?: number;
    tokenTimestamps?: boolean;
    speedUp?: boolean;
    tdrzEnable?: boolean;
    prompt?: string;
    beamSize?: number;
    bestOf?: number;
    temperature?: number;
    temperatureInc?: number;
    onProgress?: (progress: number) => void;
    onNewSegments?: (result: {
      nNew: number;
      totalNNew: number;
      result: string;
      segments: {
        text: string;
        t0: number;
        t1: number;
      }[];
    }) => void;
  }

  export interface TranscribeResult {
    result: string;
    segments: {
      text: string;
      t0: number;
      t1: number;
    }[];
    isAborted: boolean;
  }

  export interface WhisperContext {
    id: number;
    gpu: boolean;
    reasonNoGPU: string;
    transcribe: (
      filePath: string,
      options?: TranscribeOptions
    ) => {
      stop: () => Promise<void>;
      promise: Promise<TranscribeResult>;
    };
    release: () => Promise<void>;
  }

  export interface WhisperContextOptions {
    filePath: string | number;
    isBundleAsset?: boolean;
    useGpu?: boolean;
    useCoreMLIos?: boolean;
    useFlashAttn?: boolean;
  }

  export function initWhisper(
    options: WhisperContextOptions
  ): Promise<WhisperContext>;

  export function releaseAllWhisper(): Promise<void>;
}
