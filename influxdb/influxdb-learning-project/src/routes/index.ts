import { Router } from 'express';
import { TimeSeriesController } from '../controllers/timeSeriesController';

const router = Router();
const controller = new TimeSeriesController();

router.post('/sensor-data', (req, res) => controller.writeSensorData(req, res));
router.post('/sensor-data/bulk', (req, res) => controller.writeBulkData(req, res));
router.get('/sensor-data/latest', (req, res) => controller.getLatestReadings(req, res));
router.get('/sensor-data/average/:deviceId', (req, res) => controller.getAverageTemperature(req, res));
router.get('/statistics', (req, res) => controller.getStatistics(req, res));

export default router;
