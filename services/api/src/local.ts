import { createApp } from './app';
import { readConfig } from './config';

export const app = createApp(readConfig(process.env));
