export enum AssetStatus {
  Available = 'Available',
  Allocated = 'Allocated',
  UnderMaintenance = 'Under Maintenance',
}

export interface Asset {
  id: string;
  tag: string;
  name: string;
  categoryId: string;
  categoryName?: string;
  status: AssetStatus;
  purchaseDate?: string;
  createdAt: string;
  updatedAt: string;
  blockedHolder?: { id: string; name: string };
}

export interface AllocationResponse {
  assetId: string;
  userId: string;
}

export interface TransferRequestResponse {
  assetId: string;
}
