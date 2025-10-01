import { useState, useCallback, useEffect } from 'react';
import { Seat, SelectedSeat, SelectionSummary } from '../types/venue';
import { useToast } from '../contexts/ToastContext';

const STORAGE_KEY = 'seating-map-selection';
const MAX_SEATS = 8;

const PRICE_TIERS: Record<number, number> = {
  1: 75,
  2: 125,
  3: 200,
  4: 350,
};

export const useSeatSelection = () => {
  const [selectedSeats, setSelectedSeats] = useState<SelectedSeat[]>([]);
  const { showToast } = useToast();

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setSelectedSeats(parsed);
        }
      }
    } catch (error) {
      console.warn('Failed to load saved selection:', error);
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedSeats));
    } catch (error) {
      console.warn('Failed to save selection:', error);
    }
  }, [selectedSeats]);

  const isSeatSelected = useCallback((seatId: string): boolean => {
    return selectedSeats.some(seat => seat.id === seatId);
  }, [selectedSeats]);

  const canSelectSeat = useCallback((seat: Seat): boolean => {
    return seat.status === 'available' && 
           (!isSeatSelected(seat.id) && selectedSeats.length < MAX_SEATS);
  }, [selectedSeats.length, isSeatSelected]);

  const toggleSeat = useCallback((
    seat: Seat, 
    sectionId: string, 
    sectionLabel: string, 
    rowIndex: number
  ) => {
    if (seat.status !== 'available') return;

    const isCurrentlySelected = isSeatSelected(seat.id);
    
    if (isCurrentlySelected) {
      setSelectedSeats(prev => prev.filter(s => s.id !== seat.id));
    } else if (selectedSeats.length < MAX_SEATS) {
      const selectedSeat: SelectedSeat = {
        ...seat,
        sectionId,
        sectionLabel,
        rowIndex,
        price: PRICE_TIERS[seat.priceTier] || 0,
      };
      setSelectedSeats(prev => [...prev, selectedSeat]);
    } else {
      showToast(
        `You can only select up to ${MAX_SEATS} seats. Please deselect a seat first.`,
        'error',
        5000
      );
    }
  }, [selectedSeats.length, isSeatSelected, showToast]);

  const clearSelection = useCallback(() => {
    setSelectedSeats([]);
  }, []);

  const getSelectionSummary = useCallback((): SelectionSummary => {
    const subtotal = selectedSeats.reduce((sum, seat) => sum + seat.price, 0);
    
    return {
      seats: selectedSeats,
      totalSeats: selectedSeats.length,
      subtotal,
    };
  }, [selectedSeats]);

  return {
    selectedSeats,
    isSeatSelected,
    canSelectSeat,
    toggleSeat,
    clearSelection,
    getSelectionSummary,
    maxSeats: MAX_SEATS,
  };
};
