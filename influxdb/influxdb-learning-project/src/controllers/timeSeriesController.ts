import { Request, Response } from 'express';
import { TimeSeriesService } from '../services/timeSeriesService';

const service = new TimeSeriesService();

export class TimeSeriesController {
  async writeSensorData(req: Request, res: Response): Promise<void> {
    try {
      const { deviceId, location, temperature, humidity } = req.body;
      await service.writeSensorData(deviceId, location, temperature, humidity);
      res.status(201).json({ message: 'Data written successfully' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async writeBulkData(req: Request, res: Response): Promise<void> {
    try {
      const { readings } = req.body;
      await service.writeBulkSensorData(readings);
      res.status(201).json({ message: `${readings.length} readings written successfully` });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getLatestReadings(req: Request, res: Response): Promise<void> {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const results = await service.getLatestReadings(limit);
      res.json(results);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getAverageTemperature(req: Request, res: Response): Promise<void> {
    try {
      const { deviceId } = req.params;
      const range = (req.query.range as string) || '-1h';
      const avg = await service.getAverageTemperature(deviceId, range);
      res.json({ deviceId, averageTemperature: avg, range });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getStatistics(req: Request, res: Response): Promise<void> {
    try {
      const range = (req.query.range as string) || '-24h';
      const stats = await service.getStatistics(range);
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}
