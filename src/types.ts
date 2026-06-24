export type WorkOrderStatus = 'QUEUED' | 'PRIORITY' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';

export interface Car {
  id: string;
  unit_id: string;
  name: string;
  brand: string;
  model: string;
  year: string;
  plateNo: string;
  image: string;
  arrivalDate: string;
  color: string;
  mileage: string;
  transmission: string;
  fuel: string;
  body: string;
  unit_price: string;
  term: string;
  status: string;
}

export interface WorkOrder {
  id: number;
  car_id: string;
  car_name: string;
  car_brand: string;
  car_model: string;
  car_plate: string;
  car_image: string;
  car_arrival_date: string;
  description: string;
  status: WorkOrderStatus;
  priority: boolean;
  priority_reason?: string;
  painter_id?: number;
  painter_name?: string;
  start_time?: string;
  end_time?: string;
  duration_seconds?: number;
  notes?: string;
  created_at: string;
}

export interface Painter {
  id: number;
  name: string;
  specialty: string;
}

export interface WorkOrderHistory {
  id: number;
  work_order_id: number;
  status: string;
  notes: string;
  changed_at: string;
}
