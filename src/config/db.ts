import { Sequelize } from 'sequelize';
import { ENV } from './env';

const pool = { max: 5, min: 0, acquire: 30000, idle: 10000 };
const logging = ENV.NODE_ENV === 'development' ? console.log : false;

export const sequelize = ENV.DATABASE_URL
  ? new Sequelize(ENV.DATABASE_URL, {
      dialect: 'postgres',
      logging,
      dialectOptions: {
        ssl: { require: true, rejectUnauthorized: false },
      },
      pool,
    })
  : new Sequelize(ENV.DB.NAME, ENV.DB.USER, ENV.DB.PASS, {
      host: ENV.DB.HOST,
      port: ENV.DB.PORT,
      dialect: 'postgres',
      logging,
      dialectOptions: ENV.DB.SSL
        ? { ssl: { require: true, rejectUnauthorized: false } }
        : undefined,
      pool,
    });
