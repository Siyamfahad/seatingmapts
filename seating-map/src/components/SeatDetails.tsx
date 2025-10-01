import React from 'react';
import { Seat } from '../types/venue';

interface SeatDetailsProps {
  seat: Seat;
  sectionId: string;
  sectionLabel: string;
  rowIndex: number;
  isSelected: boolean;
}

const PRICE_TIERS: Record<number, number> = {
  1: 75,
  2: 125,
  3: 200,
  4: 350,
};

const SeatDetails: React.FC<SeatDetailsProps> = ({
  seat,
  sectionId: _sectionId,
  sectionLabel,
  rowIndex,
  isSelected,
}) => {
  const price = PRICE_TIERS[seat.priceTier] || 0;
  
  const getStatusDisplay = (status: string) => {
    switch (status) {
      case 'available':
        return 'Available';
      case 'reserved':
        return 'Reserved';
      case 'sold':
        return 'Sold';
      case 'held':
        return 'On Hold';
      default:
        return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return '#10b981';
      case 'reserved':
        return '#f59e0b';
      case 'sold':
        return '#ef4444';
      case 'held':
        return '#8b5cf6';
      default:
        return '#6b7280';
    }
  };

  return (
    <div className="seat-details">
      <h3 className="seat-details__title">Seat Information</h3>
      
      <div className="seat-details__grid">
        <div className="seat-details__item">
          <span className="seat-details__label">Section</span>
          <span className="seat-details__value">{sectionLabel}</span>
        </div>
        
        <div className="seat-details__item">
          <span className="seat-details__label">Row</span>
          <span className="seat-details__value">{rowIndex}</span>
        </div>
        
        <div className="seat-details__item">
          <span className="seat-details__label">Seat</span>
          <span className="seat-details__value">{seat.col}</span>
        </div>
        
        <div className="seat-details__item">
          <span className="seat-details__label">Price</span>
          <span className="seat-details__value">${price}</span>
        </div>
        
        <div className="seat-details__item">
          <span className="seat-details__label">Status</span>
          <span 
            className="seat-details__status"
            style={{ color: getStatusColor(seat.status) }}
          >
            {getStatusDisplay(seat.status)}
          </span>
        </div>
        
        {isSelected && (
          <div className="seat-details__item seat-details__item--selected">
            <span className="seat-details__label">Selection</span>
            <span className="seat-details__value">Selected</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default React.memo(SeatDetails);
