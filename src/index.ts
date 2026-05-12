import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import localRoutes from './routes/localRoutes';
import recordRoutes from './routes/recordRoutes';
import integrationRoutes from './routes/integrationRoutes';
import { setupCronJobs } from './services/cronService';

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/locals', localRoutes);
app.use('/api/v1/records', recordRoutes);
app.use('/api/v1/integrations', integrationRoutes);

setupCronJobs();

app.listen(port, () => {
  console.log(`[Server] Corriendo en el puerto ${port}`);
});
