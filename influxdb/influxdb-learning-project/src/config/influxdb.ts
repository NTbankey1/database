import { InfluxDB, Point, QueryApi, WriteApi } from '@influxdata/influxdb-client';
import { HealthAPI } from '@influxdata/influxdb-client-apis';
import * as dotenv from 'dotenv';

dotenv.config();

const url = process.env.INFLUXDB_URL || 'http://localhost:8086';
const token = process.env.INFLUXDB_TOKEN || '';
const org = process.env.INFLUXDB_ORG || 'my-org';
const bucket = process.env.INFLUXDB_BUCKET || 'iot-data';

export const influxDB = new InfluxDB({ url, token });

export const getWriteApi = (): WriteApi => {
  return influxDB.getWriteApi(org, bucket, 'ns');
};

export const getQueryApi = (): QueryApi => {
  return influxDB.getQueryApi(org);
};

export const checkConnection = async (): Promise<boolean> => {
  try {
    const health = await new HealthAPI(influxDB).getHealth();
    console.log('✅ InfluxDB connection successful:', health.status);
    return health.status === 'pass';
  } catch (error) {
    console.error('❌ InfluxDB connection failed:', error);
    return false;
  }
};

export { Point };
