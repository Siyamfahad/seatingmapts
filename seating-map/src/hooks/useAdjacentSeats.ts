import React, { useMemo } from 'react';
import { Venue, Seat } from '../types/venue';

interface AdjacentSeatGroup {
  seats: Seat[];
  sectionId: string;
  sectionLabel: string;
  rowIndex: number;
  totalPrice: number;
  averagePrice: number;
}

interface AdjacentSeatsResult {
  findAdjacentSeats: (count: number) => AdjacentSeatGroup[];
  highlightedSeats: Set<string>;
  clearHighlight: () => void;
}

export const useAdjacentSeats = (
  venue: Venue | null,
  selectedSeats: string[] = []
): AdjacentSeatsResult & { setHighlightedSeats: (seats: Set<string>) => void } => {
  const [highlightedSeats, setHighlightedSeats] = React.useState<Set<string>>(new Set());

  const PRICE_TIERS: Record<number, number> = {
    1: 75,
    2: 125,
    3: 200,
    4: 350,
  };

  const findAdjacentSeats = useMemo(() => {
    return (count: number): AdjacentSeatGroup[] => {
      if (!venue || count < 2 || count > 8) return [];

      const results: AdjacentSeatGroup[] = [];

      for (const section of venue.sections) {
        for (const row of section.rows) {
          const availableSeats = row.seats.filter(seat => 
            seat.status === 'available' && !selectedSeats.includes(seat.id)
          );

          availableSeats.sort((a, b) => a.col - b.col);

          for (let i = 0; i <= availableSeats.length - count; i++) {
            const group: Seat[] = [];
            let isConsecutive = true;

            for (let j = 0; j < count; j++) {
              const currentSeat = availableSeats[i + j];
              
              if (j === 0) {
                group.push(currentSeat);
              } else {
                const prevSeat = availableSeats[i + j - 1];
                if (currentSeat.col === prevSeat.col + 1) {
                  group.push(currentSeat);
                } else {
                  isConsecutive = false;
                  break;
                }
              }
            }

            if (isConsecutive && group.length === count) {
              const totalPrice = group.reduce((sum, seat) => 
                sum + (PRICE_TIERS[seat.priceTier] || 0), 0
              );

              results.push({
                seats: group,
                sectionId: section.id,
                sectionLabel: section.label,
                rowIndex: row.index,
                totalPrice,
                averagePrice: totalPrice / count,
              });
            }
          }
        }
      }

      return results.sort((a, b) => {
        if (a.averagePrice !== b.averagePrice) {
          return a.averagePrice - b.averagePrice;
        }
        if (a.sectionId !== b.sectionId) {
          return a.sectionId.localeCompare(b.sectionId);
        }
        return a.rowIndex - b.rowIndex;
      });
    };
  }, [venue, selectedSeats]);

  const clearHighlight = () => {
    setHighlightedSeats(new Set());
  };

  return {
    findAdjacentSeats,
    highlightedSeats,
    setHighlightedSeats,
    clearHighlight,
  };
};
