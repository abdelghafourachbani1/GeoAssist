import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { isValidGeoPoint } from '../utils/geojson.js';

export async function updateTechnicienPosition(technicienId , localisation) {
    if (!isValidGeoPoint(localisation)){
        throw new AppError(400,'localisation must be a valid GeoJSON Point')
    };

    const now = new Date();
    const updated = await User.findOneAndUpdate(
        {_id : technicienId , role : 'technicien'},
        {
            $set : {
                localisation : {
                    type : 'Point',
                    coordinates : [...localisation.coordinates],
                },
                dateMiseAJourPosition : now,
            },
        },
        {new : true , runValidators : true}
    ).select('-motDePasse');
    if (!updated) {
        throw new AppError(404,'Technician not found');
    };
    return updated;
}

export async function updateTechnicienDisponibilite(technicienId, disponible) {
    if (typeof disponible !== 'boolean') {
        throw new AppError(400,'disponible must be a boolean');
    }

    const updated = await User.findOneAndUpdate(
        {_id : technicienId , role : 'technicien'},
        {
            $set : {disponible},
        },
        {new : true , runValidators : true}
    ).select('-motDePasse');
    if(!updated) {
        throw new AppError(404,'technicien not found')
    }
    return updated;
}