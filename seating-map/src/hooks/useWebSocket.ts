import { useEffect, useState, useCallback } from 'react';
import { websocketService } from '../services/websocketService';
import { useToast } from '../contexts/ToastContext';

interface SeatUpdate {
  seatId: string;
  status: 'available' | 'reserved' | 'sold' | 'held';
  timestamp: number;
}

interface UseWebSocketReturn {
  isConnected: boolean;
  startSimulation: () => void;
  stopSimulation: () => void;
  isSimulating: boolean;
}

export const useWebSocket = (
  onSeatUpdate?: (update: SeatUpdate) => void
): UseWebSocketReturn => {
  const [isConnected, setIsConnected] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationInterval, setSimulationInterval] = useState<NodeJS.Timeout | null>(null);
  const { showToast } = useToast();

  const handleSeatUpdate = useCallback((update: SeatUpdate) => {
    if (onSeatUpdate) {
      onSeatUpdate(update);
    }
    
    showToast(
      `Seat ${update.seatId} is now ${update.status}`,
      'info',
      3000
    );
  }, [onSeatUpdate, showToast]);

  const handleBulkUpdate = useCallback((updates: SeatUpdate[]) => {
    updates.forEach(update => {
      if (onSeatUpdate) {
        onSeatUpdate(update);
      }
    });
    
    showToast(
      `${updates.length} seats updated`,
      'info',
      3000
    );
  }, [onSeatUpdate, showToast]);

  const handleConnectionStatusChange = useCallback((connected: boolean) => {
    setIsConnected(connected);
    
    if (connected) {
      showToast('Connected to live updates server', 'success', 3000);
    }
  }, [showToast]);

  // Start simulation
  const startSimulation = useCallback(() => {
    if (simulationInterval) return;
    
    setIsSimulating(true);
    const interval = setInterval(() => {
      websocketService.simulateRandomUpdates();
    }, 5000);
    
    setSimulationInterval(interval);
    showToast('Started live seat updates simulation', 'info', 3000);
  }, [simulationInterval, showToast]);

  // Stop simulation
  const stopSimulation = useCallback(() => {
    if (simulationInterval) {
      clearInterval(simulationInterval);
      setSimulationInterval(null);
    }
    
    setIsSimulating(false);
    showToast('Stopped live seat updates simulation', 'info', 3000);
  }, [simulationInterval, showToast]);

  useEffect(() => {
    const unsubscribeSeatUpdate = websocketService.onSeatUpdate(handleSeatUpdate);
    const unsubscribeBulkUpdate = websocketService.onBulkUpdate(handleBulkUpdate);
    const unsubscribeConnectionStatus = websocketService.onConnectionStatusChange(handleConnectionStatusChange);

    // Connect to WebSocket (will fail gracefully if server not available)
    websocketService.connect();

    // Set initial connection status
    setIsConnected(websocketService.getConnectionStatus());

    // Cleanup on unmount
    return () => {
      unsubscribeSeatUpdate();
      unsubscribeBulkUpdate();
      unsubscribeConnectionStatus();
      
      if (simulationInterval) {
        clearInterval(simulationInterval);
      }
      
      websocketService.disconnect();
    };
  }, [handleSeatUpdate, handleBulkUpdate, handleConnectionStatusChange, simulationInterval]);

  return {
    isConnected,
    startSimulation,
    stopSimulation,
    isSimulating,
  };
};
