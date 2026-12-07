import mongoose from 'mongoose';

const geoPointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], required: true,default: 'Point',},
    coordinates: { type: [Number],required: true,},
    },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    nom: {type: String, required: true,trim: true,},
    email: {type: String,required: true,unique: true,lowercase: true,trim: true,},
    motDePasse: {type: String,required: true,},
    role: {type: String,enum: ['client', 'technicien'],required: true,},
    disponible: {type: Boolean,default: false,},
    localisation: {type: geoPointSchema, default: null,},
    dateMiseAJourPosition: {type: Date,default: null,},
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);