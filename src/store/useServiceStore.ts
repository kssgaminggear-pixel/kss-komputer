import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { ServiceBooking, ServiceBookingStatus } from '../lib/types';

const memoryStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

export interface ServiceState {
  bookings: ServiceBooking[];

  // Booking Actions
  createBooking: (
    input: Omit<ServiceBooking, 'id' | 'bookingCode' | 'status' | 'createdAt' | 'updatedAt'>
  ) => ServiceBooking;
  updateBookingStatus: (id: string, status: ServiceBookingStatus, adminNotes?: string) => void;
  deleteBooking: (id: string) => void;
  getBookingById: (id: string) => ServiceBooking | undefined;
}

export const useServiceStore = create<ServiceState>()(
  persist(
    (set, get) => ({
      bookings: [],

      createBooking: (input) => {
        const now = new Date();
        const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
        const randomSuffix = Math.floor(100 + Math.random() * 900);
        const bookingCode = `SRV-KSS-${yearMonth}-${randomSuffix}`;
        const id = `bk-${Date.now()}`;
        const dateStr = now.toISOString().split('T')[0];

        const newBooking: ServiceBooking = {
          ...input,
          id,
          bookingCode,
          status: 'pending',
          createdAt: dateStr,
          updatedAt: dateStr,
        };

        set((state) => ({ bookings: [newBooking, ...state.bookings] }));
        return newBooking;
      },

      updateBookingStatus: (id: string, status: ServiceBookingStatus, adminNotes?: string) => {
        set((state) => ({
          bookings: state.bookings.map((b) =>
            b.id === id
              ? {
                  ...b,
                  status,
                  adminNotes: adminNotes ?? b.adminNotes,
                  updatedAt: new Date().toISOString().split('T')[0],
                }
              : b
          ),
        }));
      },

      deleteBooking: (id: string) => {
        set((state) => ({ bookings: state.bookings.filter((b) => b.id !== id) }));
      },

      getBookingById: (id: string) => {
        return get().bookings.find((b) => b.id === id);
      },
    }),
    {
      name: 'kss-service-store-v1',
      storage: createJSONStorage(() =>
        typeof window !== 'undefined' ? window.localStorage : memoryStorage
      ),
    }
  )
);
