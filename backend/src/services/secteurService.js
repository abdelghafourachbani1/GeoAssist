import Secteur from "../models/Secteur.js";

export async function listSecteurs({actif} = {}) {
    const filter = {};
    if (actif !== undefined) {
        filter.actif = actif === true || actif === 'true';
    }
    return Secteur.find(filter).sort({libell : 1}).lean()
}