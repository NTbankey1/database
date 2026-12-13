import { getQueryApi, getWriteApi, Point } from '../config/influxdb';

export class TimeSeriesService {
  /**
   * Write sensor data point
   */
  async writeSensorData(deviceId: string, location: string, temperature: number, humidity: number): Promise<void> {
    const writeApi = getWriteApi();

    try {
      const point = new Point('sensor_data')
        .tag('device_id', deviceId)
        .tag('location', location)
        .floatField('temperature', temperature)
        .floatField('humidity', humidity)
        .timestamp(new Date());

      writeApi.writePoint(point);
      await writeApi.flush();
    } finally {
      await writeApi.close();
    }
  }

  /**
   * Write multiple sensor readings
   */
  async writeBulkSensorData(readings: any[]): Promise<void> {
    const writeApi = getWriteApi();

    try {
      readings.forEach(reading => {
        const point = new Point('sensor_data')
          .tag('device_id', reading.deviceId)
          .tag('location', reading.location)
          .floatField('temperature', reading.temperature)
          .floatField('humidity', reading.humidity)
          .timestamp(reading.timestamp || new Date());

        writeApi.writePoint(point);
      });

      await writeApi.flush();
    } finally {
      await writeApi.close();
    }
  }

  /**
   * Query latest sensor readings
   */
  async getLatestReadings(limit: number = 10): Promise<any[]> {
    const queryApi = getQueryApi();
    const query = `
      from(bucket: "${process.env.INFLUXDB_BUCKET}")
        |> range(start: -1h)
        |> filter(fn: (r) => r._measurement == "sensor_data")
        |> limit(n: ${limit})
    `;

    const results: any[] = [];

    return new Promise((resolve, reject) => {
      queryApi.queryRows(query, {
        next(row, tableMeta) {
          const result = tableMeta.toObject(row);
          results.push(result);
        },
        error(error) {
          reject(error);
        },
        complete() {
          resolve(results);
        },
      });
    });
  }

  /**
   * Query average temperature by device
   */
  async getAverageTemperature(deviceId: string, rangeStart: string = '-1h'): Promise<number> {
    const queryApi = getQueryApi();
    const query = `
      from(bucket: "${process.env.INFLUXDB_BUCKET}")
        |> range(start: ${rangeStart})
        |> filter(fn: (r) => r._measurement == "sensor_data")
        |> filter(fn: (r) => r.device_id == "${deviceId}")
        |> filter(fn: (r) => r._field == "temperature")
        |> mean()
    `;

    return new Promise((resolve, reject) => {
      let avg = 0;
      queryApi.queryRows(query, {
        next(row, tableMeta) {
          const result = tableMeta.toObject(row);
          avg = result._value as number;
        },
        error(error) {
          reject(error);
        },
        complete() {
          resolve(avg);
        },
      });
    });
  }

  /**
   * Query aggregated statistics
   */
  async getStatistics(rangeStart: string = '-24h'): Promise<any> {
    const queryApi = getQueryApi();
    const query = `
      from(bucket: "${process.env.INFLUXDB_BUCKET}")
        |> range(start: ${rangeStart})
        |> filter(fn: (r) => r._measurement == "sensor_data")
        |> filter(fn: (r) => r._field == "temperature" or r._field == "humidity")
        |> group(columns: ["_field"])
        |> aggregateWindow(every: 1h, fn: mean)
    `;

    const results: any[] = [];

    return new Promise((resolve, reject) => {
      queryApi.queryRows(query, {
        next(row, tableMeta) {
          const result = tableMeta.toObject(row);
          results.push(result);
        },
        error(error) {
          reject(error);
        },
        complete() {
          resolve(results);
        },
      });
    });
  }
}
