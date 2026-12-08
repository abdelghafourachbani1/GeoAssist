import mongoose from 'mongoose';
import { isValidGeoPoint } from '../utils/geojson.js';

const geoPointSchema = new mongoose.Schema(
  {
    type: {type: String,enum: ['Point'],required: true,default: 'Point',},
    coordinates: {type: [Number],required: true,},
  },
  { _id: false }
);

const siteSchema = new mongoose.Schema(
  {
    nom: {type: String,required: true,trim: true,},
    adresse: {type: String,required: true,trim: true,},
    client: {type: mongoose.Schema.Types.ObjectId,ref: 'User',required: true,},
    secteur: {type: mongoose.Schema.Types.ObjectId,ref: 'Secteur',required: true,},
    localisation: {type: geoPointSchema,required: true,
        validate : {
            validator : isValidGeoPoint,
            message : 'Invalid geojson point cordinates',
        },
    }
},
  { timestamps: true }
);

export default mongoose.model('Site', siteSchema);