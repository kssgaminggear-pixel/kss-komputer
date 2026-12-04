export interface MediaStorage {
  id: 'local' | 'blob';
  put(file: { bytes: Uint8Array; mime: string; name: string }): Promise<{ key: string; url: string }>;
  remove(key: string): Promise<void>;
}
