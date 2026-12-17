export interface StorageUploadInput {
  key: string;
  body: Buffer;
  contentType: string;
  visibility: "public" | "private";
}

export interface StorageUploadResult {
  provider: "vercel-blob" | "r2";
  key: string;
  url: string;
  sizeBytes: number;
  mimeType: string;
}

export interface StorageStreamResult {
  stream: ReadableStream<Uint8Array>;
  contentType: string;
}

export interface StorageProvider {
  readonly name: "vercel-blob" | "r2";
  upload(input: StorageUploadInput): Promise<StorageUploadResult>;
  getStream(keyOrUrl: string): Promise<StorageStreamResult | null>;
  delete(keyOrUrl: string): Promise<void>;
}
