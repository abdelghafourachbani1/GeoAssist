import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';

export function signToken(user){
    const secret = process.env.JWT_SECRET;
    return jwt.sign({
        sub : user._id.toString(), role : user.role},
    secret,
    {expiresIn : process.env.JWT_EXPIRES_IN}
);
} 

export function serializeUser(userDoc) {
  return {
    id: userDoc._id.toString(),
    nom: userDoc.nom,
    email: userDoc.email,
    role: userDoc.role,
    disponible: userDoc.disponible,
    localisation: userDoc.localisation,
    dateMiseAJourPosition: userDoc.dateMiseAJourPosition,
  }; 
}

export async function loginUser({ email, motDePasse }) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    throw new AppError(401, 'Invalid credentials');
  }

  const isMatch = await bcrypt.compare(String(motDePasse), user.motDePasse);
  if (!isMatch) {
    throw new AppError(401, 'Invalid credentials');
  }

  const token = signToken(user);
  return { token, user: serializeUser(user) };
}

export async function getCurrentUser(userId) {
  const user = await User.findById(userId).select('-motDePasse');
  if (!user) {
    throw new AppError(404, 'User not found');
  }
  return serializeUser(user);
}