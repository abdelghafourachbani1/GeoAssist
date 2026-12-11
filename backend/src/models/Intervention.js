import mongoose from 'mongoose';
import { isValidGeoPoint } from '../utils/geojson.js';

const geoPointSchema = new mongoose.Schema({
    type: {type: String,enum: ['Point'],required: true,default: 'Point',},
    coordinates: {type: [Number],required: true,},
  },
  { _id: false }
);

const historiqueEntrySchema = new mongoose.Schema(
  {
    statut: {type: String,enum: ['a_prendre_en_charge', 'affectee', 'en_cours', 'terminee'],required: true,},
    acteur: {type: mongoose.Schema.Types.ObjectId,ref: 'User',required: true,},
    date: {type: Date,required: true,default: Date.now,},
  },
  { _id: false }
);

const noteSchema = new mongoose.Schema(
  {
    texte: {type: String,required: true,trim: true,minlength: 1,maxlength: 1000,},
    auteur: {type: mongoose.Schema.Types.ObjectId,ref: 'User',required: true,},
    date: {type: Date,required: true,default: Date.now,},},
  { _id: true }
);

const interventionSchema = new mongoose.Schema(
  {
    titre: {type: String,required: true,trim: true,},description: {type: String,required: true,trim: true,},
    client: {type: mongoose.Schema.Types.ObjectId,ref: 'User',required: true,},
    site: {type: mongoose.Schema.Types.ObjectId,ref: 'Site',required: true,},
    secteur: {type: mongoose.Schema.Types.ObjectId,ref: 'Secteur',required: true,},
    technicien: {type: mongoose.Schema.Types.ObjectId,ref: 'User',default: null,},
    localisation: {type: geoPointSchema,required: true,
        validate : {
            validator : isValidGeoPoint,
            message : 'Invalid geojson cordinates',
        },
    },
    statut: {type: String,enum: ['a_prendre_en_charge', 'affectee', 'en_cours', 'terminee'],default: 'a_prendre_en_charge',required: true,},
    historique: {type: [historiqueEntrySchema],default: [],},
    notes: {type: [noteSchema],default: [],},
    dateCreation: {type: Date,required: true,default: Date.now,},
    dateCloture: {type: Date,default: null,},
  },
  { timestamps: true }
);

interventionSchema.index({ localisation: '2dsphere' });
export default mongoose.model('Intervention', interventionSchema);