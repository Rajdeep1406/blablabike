import mongoose, { Schema, Document } from 'mongoose';

export interface ILocationShare extends Document {
  bookingId: mongoose.Types.ObjectId;
  riderId: mongoose.Types.ObjectId;
  passengerId: mongoose.Types.ObjectId;
  riderLat?: number;
  riderLng?: number;
  passengerLat?: number;
  passengerLng?: number;
  updatedAt: Date;
}

const LocationShareSchema: Schema = new Schema(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    riderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    passengerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    riderLat: { type: Number },
    riderLng: { type: Number },
    passengerLat: { type: Number },
    passengerLng: { type: Number },
  },
  { timestamps: true }
);

export default mongoose.models.LocationShare || mongoose.model<ILocationShare>('LocationShare', LocationShareSchema);
