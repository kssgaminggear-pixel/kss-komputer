'use client';

import React from 'react';
import { Dialog, type DialogProps } from '@/components/ui/Dialog';

/** Laci bawah di HP; di layar lebih lebar menjadi dialog biasa. */
export function Sheet(props: Omit<DialogProps, 'placement'>) {
  return <Dialog {...props} placement="bottom" />;
}
