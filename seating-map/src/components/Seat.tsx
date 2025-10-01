import React, { useCallback } from 'react';
import { Seat } from '../types/venue';

interface SeatProps {
  seat: Seat;
  sectionId: string;
  sectionLabel: string;
  rowIndex: number;
  isSelected: boolean;
  canSelect: boolean;
  onClick: (seat: Seat, sectionId: string, sectionLabel: string, rowIndex: number) => void;
  onFocus: (seat: Seat, sectionId: string, sectionLabel: string, rowIndex: number) => void;
  className?: string;
}

const SeatComponent: React.FC<SeatProps> = ({
  seat,
  sectionId,
  sectionLabel,
  rowIndex,
  isSelected,
  canSelect,
  onClick,
  onFocus,
  className = '',
}) => {
  const handleClick = useCallback(() => {
    onClick(seat, sectionId, sectionLabel, rowIndex);
  }, [seat, sectionId, sectionLabel, rowIndex, onClick]);

  const handleFocus = useCallback(() => {
    onFocus(seat, sectionId, sectionLabel, rowIndex);
  }, [seat, sectionId, sectionLabel, rowIndex, onFocus]);

  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleClick();
    }
  }, [handleClick]);

  const getSeatClassName = () => {
    const baseClass = 'seat';
    const statusClass = `seat--${seat.status}`;
    const selectedClass = isSelected ? 'seat--selected' : '';
    const tierClass = `seat--tier-${seat.priceTier}`;
    
    return [baseClass, statusClass, selectedClass, tierClass, className]
      .filter(Boolean)
      .join(' ');
  };

  const isInteractive = seat.status === 'available';
  const ariaLabel = `Seat ${seat.col}, Row ${rowIndex}, Section ${sectionLabel}, ${seat.status}${isSelected ? ', selected' : ''}`;

  const getSeatIconClass = () => {
    if (isSelected) return 'fas fa-check-circle';
    switch (seat.status) {
      case 'available': return 'fas fa-chair';
      case 'reserved': return 'fas fa-lock';
      case 'sold': return 'fas fa-times-circle';
      case 'held': return 'fas fa-clock';
      default: return 'fas fa-chair';
    }
  };

  return (
    <g
      className={getSeatClassName()}
      tabIndex={isInteractive ? 0 : -1}
      role={isInteractive ? 'button' : 'presentation'}
      aria-label={ariaLabel}
      aria-pressed={isInteractive ? isSelected : undefined}
      onClick={isInteractive ? handleClick : undefined}
      onFocus={handleFocus}
      onKeyDown={isInteractive ? handleKeyDown : undefined}
      style={{
        cursor: isInteractive ? (canSelect || isSelected ? 'pointer' : 'not-allowed') : 'default',
      }}
    >
      {/* Seat background circle */}
      <circle
        cx={seat.x}
        cy={seat.y}
        r="24"
        className="seat-background"
      />
      
      {/* Seat icon */}
      <foreignObject
        x={seat.x - 14}
        y={seat.y - 14}
        width="28"
        height="28"
      >
        <i className={`${getSeatIconClass()} seat-icon`}></i>
      </foreignObject>
    </g>
  );
};

export default React.memo(SeatComponent);
