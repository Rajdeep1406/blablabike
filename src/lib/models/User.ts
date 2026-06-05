import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  password?: string;
  phone: string;
  role: 'rider' | 'passenger';
  profilePicUrl?: string;
  bikeDetails?: {
    model: string;
    licensePlate: string;
    bikePhotoUrl?: string;
    drivingLicenseUrl?: string;
  };
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  createdAt: Date;
}

const UserSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { 
      type: String, 
      required: true,
      unique: true,
      match: [/^\d{10}$/, 'Phone number must be exactly 10 digits'] 
    },

    role: { type: String, enum: ['rider', 'passenger'], default: 'passenger' },
    profilePicUrl: { type: String },
    bikeDetails: {
      model: { type: String },
      licensePlate: { 
          type: String,
          uppercase: true,  // Always store in UPPERCASE (MH12AB1234)
          trim: true 
        },
      bikePhotoUrl: { type: String },
      drivingLicenseUrl: { type: String }
    },
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date }
  },
  { timestamps: true }
);

// Unique license plate across all riders (sparse = passengers excluded)
UserSchema.index(
  { 'bikeDetails.licensePlate': 1 },
  { unique: true, sparse: true }
);

export default mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
