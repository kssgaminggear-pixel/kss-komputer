'use client';

import React, { useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { Sheet } from '@/components/ui/Sheet';
import { BookingForm } from '@/components/service/BookingForm';

/** Tombol Booking yang membuka formulir dalam laci; dipakai di layar sempit. */
export function BookingSheetButton({ serviceTitle, className }: { serviceTitle: string; className: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={className}>
        <CalendarClock aria-hidden className="h-4 w-4" />
        Booking
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Booking jadwal">
        <div className="text-left">
          <BookingForm serviceTitle={serviceTitle} />
        </div>
      </Sheet>
    </>
  );
}
