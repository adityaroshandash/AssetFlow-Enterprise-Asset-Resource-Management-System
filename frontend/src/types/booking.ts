export type ResourceType = 'room' | 'vehicle' | 'equipment';

export interface Resource {
  id: number;
  name: string;
  type: ResourceType;
  created_at: string;
}

export interface Booking {
  id: number;
  resource_id: number;
  employee_id: number;
  start_time: string;
  end_time: string;
}

export interface BookingPayload {
  resource_id: number;
  start_time: string;
  end_time: string;
}
