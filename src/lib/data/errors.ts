/** Dilempar saat fitur butuh penyimpanan tetapi mode `off`. DAL menerjemahkannya jadi "belum aktif". */
export class StorageDisabledError extends Error {
  constructor(message = 'Penyimpanan belum aktif.') {
    super(message);
    this.name = 'StorageDisabledError';
  }
}

export class NotFoundError extends Error {
  constructor(message = 'Data tidak ditemukan.') {
    super(message);
    this.name = 'NotFoundError';
  }
}

/** Aturan data dilanggar (duplikat, transisi tidak sah, masukan tidak valid). */
export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}
