import mongoose, { Schema, Document } from 'mongoose';

export interface IRide extends Document {
  riderId: mongoose.Types.ObjectId;
  origin: string;
  destination: string;
  date: Date;
  time: string; // e.g., '10:00 AM'
  price: number;
  availableSeats: number;
  status: 'active' | 'completed' | 'cancelled';
  tripStatus: 'pending' | 'started' | 'completed';
  originCoords?: {
    lat: number;
    lng: number;
  };
  destinationCoords?: {
    lat: number;
    lng: number;
  };
  rescheduledTo?: {
    date: Date;
    time: string;
  };
  isRescheduledPending?: boolean;
  routePolyline?: string;
  routeCoords?: [number, number][]; // [lng, lat] pairs from OSRM
  distance?: number; // In meters
  routeAreas?: string[]; // Names of mid-points/areas passed
  createdAt: Date;
}

const RideSchema: Schema = new Schema(
  {
    riderId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    origin: { type: String, required: true },
    destination: { type: String, required: true },
    date: { type: Date, required: true },
    time: { type: String, required: true },
    price: { type: Number, required: true },
    availableSeats: { type: Number, default: 1 }, // Bikes usually have 1 pillion seat
    status: { type: String, enum: ['active', 'completed', 'cancelled'], default: 'active' },
    tripStatus: { type: String, enum: ['pending', 'started', 'completed'], default: 'pending' },
    originCoords: {
      lat: { type: Number },
      lng: { type: Number }
    },
    destinationCoords: {
      lat: { type: Number },
      lng: { type: Number }
    },
    rescheduledTo: {
        date: { type: Date },
        time: { type: String }
    },
    isRescheduledPending: { type: Boolean, default: false },
    routePolyline: { type: String },
    routeCoords: { type: [[Number]] },
    distance: { type: Number },
    routeAreas: { type: [String] }
  },
  { timestamps: true }
);

// Performance Indexes
RideSchema.index({ date: 1, status: 1 });
RideSchema.index({ origin: 'text', destination: 'text' });
RideSchema.index({ availableSeats: 1 });
RideSchema.index({ 'originCoords.lat': 1, 'originCoords.lng': 1 });
RideSchema.index({ 'destinationCoords.lat': 1, 'destinationCoords.lng': 1 });

export default mongoose.models.Ride || mongoose.model<IRide>('Ride', RideSchema);
