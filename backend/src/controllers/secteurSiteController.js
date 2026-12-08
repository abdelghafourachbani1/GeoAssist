import { listSecteurs } from '../services/secteurService.js';
import { createClientSite, listClientSites , updateClientSite} from '../services/siteService.js';

export async function getSecteurs(req,res,next) {
    try {
        const secteurs = await listSecteurs({actif : req.query.actif});
        return res.status(200).json({ secteurs });
    }catch(err){
        return next(err);
    }
}

export async function getSites(req, res, next) {
  try {
    const sites = await listClientSites(req.user.id);
    return res.status(200).json({ sites });
  } catch (err) {
    return next(err);
  }
}

export async function postSite(req, res, next) {
  try {
    const site = await createClientSite(req.user.id, req.body);
    return res.status(201).json({ site });
  } catch (err) {
    return next(err);
  }
}

export async function patchSite(req, res, next) {
  try {
    const site = await updateClientSite(req.user.id, req.params.id, req.body);
    return res.status(200).json({ site });
  } catch (err) {
    return next(err);
  }
}