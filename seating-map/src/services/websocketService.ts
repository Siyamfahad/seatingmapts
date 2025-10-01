interface SeatUpdate {
  seatId: string;
  status: 'available' | 'reserved' | 'sold' | 'held';
  timestamp: number;
}

interface WebSocketMessage {
  type: 'seat_update' | 'bulk_update' | 'heartbeat';
  data: SeatUpdate | SeatUpdate[] | null;
}

type SeatUpdateCallback = (update: SeatUpdate) => void;
type BulkUpdateCallback = (updates: SeatUpdate[]) => void;
type ConnectionStatusCallback = (connected: boolean) => void;

export class WebSocketService {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private isConnected = false;
  
  private seatUpdateCallbacks: SeatUpdateCallback[] = [];
  private bulkUpdateCallbacks: BulkUpdateCallback[] = [];
  private connectionStatusCallbacks: ConnectionStatusCallback[] = [];

  constructor(private url: string = 'ws://localhost:3001') {}

  connect(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return;
    }

    try {
      if (typeof WebSocket === 'undefined') {
        console.info('WebSocket not available');
        return;
      }

      this.ws = new WebSocket(this.url);
      
      this.ws.onopen = this.handleOpen.bind(this);
      this.ws.onmessage = this.handleMessage.bind(this);
      this.ws.onclose = this.handleClose.bind(this);
      this.ws.onerror = this.handleError.bind(this);
    } catch (error) {
      console.info('WebSocket server not available - using simulation');
      this.startSimulationMode();
    }
  }

  disconnect(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    this.isConnected = false;
    this.notifyConnectionStatus(false);
  }

  private handleOpen(): void {
    console.log('WebSocket connected');
    this.isConnected = true;
    this.reconnectAttempts = 0;
    this.notifyConnectionStatus(true);
    this.startHeartbeat();
  }

  private handleMessage(event: MessageEvent): void {
    try {
      const message: WebSocketMessage = JSON.parse(event.data);
      
      switch (message.type) {
        case 'seat_update':
          if (message.data && !Array.isArray(message.data)) {
            this.notifySeatUpdate(message.data);
          }
          break;
          
        case 'bulk_update':
          if (message.data && Array.isArray(message.data)) {
            this.notifyBulkUpdate(message.data);
          }
          break;
          
        case 'heartbeat':
          this.send({ type: 'heartbeat', data: null });
          break;
      }
    } catch (error) {
      console.error('Failed to parse WebSocket message:', error);
    }
  }

  private handleClose(): void {
    console.log('WebSocket disconnected');
    this.isConnected = false;
    this.notifyConnectionStatus(false);
    
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }

    this.scheduleReconnect();
  }

  private handleError(_event: Event): void {
    console.info('WebSocket server not running - switching to simulation');
    this.notifyConnectionStatus(false);
    this.startSimulationMode();
  }

  private scheduleReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
      
      setTimeout(() => {
        this.connect();
      }, delay);
    } else {
      this.startSimulationMode();
    }
  }

  private startSimulationMode(): void {
    this.notifyConnectionStatus(false);
    
    setTimeout(() => {
      this.simulateRandomUpdates();
    }, 2000);
  }

  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      if (this.isConnected) {
        this.send({ type: 'heartbeat', data: null });
      }
    }, 30000);
  }

  private send(message: WebSocketMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  private notifySeatUpdate(update: SeatUpdate): void {
    this.seatUpdateCallbacks.forEach(callback => {
      try {
        callback(update);
      } catch (error) {
        console.error('Error in seat update callback:', error);
      }
    });
  }

  private notifyBulkUpdate(updates: SeatUpdate[]): void {
    this.bulkUpdateCallbacks.forEach(callback => {
      try {
        callback(updates);
      } catch (error) {
        console.error('Error in bulk update callback:', error);
      }
    });
  }

  private notifyConnectionStatus(connected: boolean): void {
    this.connectionStatusCallbacks.forEach(callback => {
      try {
        callback(connected);
      } catch (error) {
        console.error('Error in connection status callback:', error);
      }
    });
  }

  onSeatUpdate(callback: SeatUpdateCallback): () => void {
    this.seatUpdateCallbacks.push(callback);
    
    return () => {
      const index = this.seatUpdateCallbacks.indexOf(callback);
      if (index > -1) {
        this.seatUpdateCallbacks.splice(index, 1);
      }
    };
  }

  onBulkUpdate(callback: BulkUpdateCallback): () => void {
    this.bulkUpdateCallbacks.push(callback);
    
    return () => {
      const index = this.bulkUpdateCallbacks.indexOf(callback);
      if (index > -1) {
        this.bulkUpdateCallbacks.splice(index, 1);
      }
    };
  }

  onConnectionStatusChange(callback: ConnectionStatusCallback): () => void {
    this.connectionStatusCallbacks.push(callback);
    
    return () => {
      const index = this.connectionStatusCallbacks.indexOf(callback);
      if (index > -1) {
        this.connectionStatusCallbacks.splice(index, 1);
      }
    };
  }

  getConnectionStatus(): boolean {
    return this.isConnected;
  }

  // Simulate seat updates for demo purposes
  simulateRandomUpdates(): void {
    if (!this.isConnected) return;

    const statuses: Array<'available' | 'reserved' | 'sold' | 'held'> = 
      ['available', 'reserved', 'sold', 'held'];
    
    const seatIds = [
      'A-1-01', 'A-1-02', 'A-1-03', 'B-1-01', 'B-1-02', 
      'C-1-01', 'C-1-02', 'D-1-01', 'E-1-01', 'F-1-01'
    ];

    const randomSeatId = seatIds[Math.floor(Math.random() * seatIds.length)];
    const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];

    const update: SeatUpdate = {
      seatId: randomSeatId,
      status: randomStatus,
      timestamp: Date.now(),
    };

    // Simulate receiving an update
    this.notifySeatUpdate(update);
  }
}

// Singleton instance
export const websocketService = new WebSocketService();
