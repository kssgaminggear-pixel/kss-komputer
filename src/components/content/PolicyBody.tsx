import React from 'react';

/**
 * Teks kebijakan dari admin. Hanya teks biasa: baris kosong memisahkan paragraf dan baris
 * berawalan "## " menjadi subjudul. Tidak ada HTML yang dirender.
 */
export function PolicyBody({ body }: { body: string }) {
  const blocks = body
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  return (
    <div className="space-y-4 text-body text-ink">
      {blocks.map((block, index) =>
        block.startsWith('## ') ? (
          <h2 key={index} className="pt-2 text-h3 text-ink">
            {block.slice(3)}
          </h2>
        ) : (
          <p key={index} className="whitespace-pre-line">
            {block}
          </p>
        )
      )}
    </div>
  );
}
