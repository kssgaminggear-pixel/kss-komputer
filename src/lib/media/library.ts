/** Bentuk item pustaka media yang dikirim ke klien admin. */
export interface LibraryItem {
  url: string;
  alt: string;
  kind: 'photo' | 'illustration';
  width?: number;
  height?: number;
  /** Hanya unggahan. */
  id?: string;
  source?: 'owner' | 'ai' | 'tokopedia';
}

export interface MediaLibrary {
  uploads: LibraryItem[];
  builtin: LibraryItem[];
  /** `false` → tab unggah menampilkan alasannya. */
  canUpload: boolean;
  uploadReason?: string;
}
