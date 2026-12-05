export interface FormState {
  error?: string;
  done?: string;
  /** Isian yang dikembalikan agar tidak hilang saat galat. Tanpa sandi. */
  values?: Record<string, string>;
}
