import mongoose, { Schema, Document } from 'mongoose';

export interface IBooking extends Document {
  rideId: mongoose.Types.ObjectId;
  passengerId: mongoose.Types.ObjectId;
  status: 'pending' | 'confirmed' | 'cancelled' | 'rejected' | 'completed';
  feedback?: { // Passenger's feedback about the ride/rider
    rating: number;
    comment: string;
  };
  riderFeedback?: { // Rider's feedback about the passenger
    rating: number;
    comment: string;
  };
  cancelReason?: string;
  // Partial Ride Props (for matching along route)
  proposal?: {
    origin: string;
    destination: string;
    price: number;
    originCoords: { lat: number; lng: number };
    destinationCoords: { lat: number; lng: number };
  };
  createdAt: Date;
}

const BookingSchema: Schema = new Schema(
  {
    rideId: { type: Schema.Types.ObjectId, ref: 'Ride', required: true },
    passengerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, enum: ['pending', 'confirmed', 'cancelled', 'rejected', 'completed'], default: 'pending' },
    cancelReason: { type: String },
    feedback: {
      rating: { type: Number, min: 1, max: 5 },
      comment: { type: String },
    },
    riderFeedback: {
      rating: { type: Number, min: 1, max: 5 },
      comment: { type: String },
    },
    proposal: {
      origin: { type: String },
      destination: { type: String },
      price: { type: Number },
      originCoords: { lat: Number, lng: Number },
      destinationCoords: { lat: Number, lng: Number }
    }
  },
  { timestamps: true }
);

// Prevent a passenger from booking the same ride twice
BookingSchema.index({ rideId: 1, passengerId: 1 }, { unique: true });

export default mongoose.models.Booking || mongoose.model<IBooking>('Booking', BookingSchema);
