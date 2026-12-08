import express from 'express';
import cors from 'cors';
import { errorHandler , notFound } from './middlewares/errorHandler';
import { authRouter } from './routes/authRoutes.js';
import secteurRoutes from './routes/secteurRoutes.js';
import siteRoutes from './routes/siteRoutes.js';
import interventionRoutes from './routes/interventionRoutes.js';
import technicienRoutes from './routes/technicienRoutes.js';

const app = express();
app.use(express.json());

app.get('/health' , (req , res) => {
    res.status(200).json({
        status : 'ok' , service : 'geoassist-api'
    });
})

app.use('/api/auth',authRouter);
app.use('/api/secteurs', secteurRoutes);
app.use('/api/sites', siteRoutes);
app.use('/api/interventions', interventionRoutes);
app.use('/api/techniciens', technicienRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;