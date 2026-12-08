import express from 'express';
import cors from 'cors';
import { errorHandler , notFound } from './middlewares/errorHandler';
import { authRouter } from './routes/authRoutes.js';

const app = express();
app.use(express.json());

app.get('/health' , (req , res) => {
    res.status(200).json({
        status : 'ok' , service : 'geoassist-api'
    });
})

app.use('/api/auth',authRouter)
app.use(notFound);
app.use(errorHandler);

export default app;