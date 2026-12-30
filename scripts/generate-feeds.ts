import fs from 'node:fs';
import path from 'node:path';
import {
  generateCatalogCsvFeed,
  generateCatalogJsonFeed,
  generateMerchantXmlFeed,
  getFeedBaseUrl,
} from '../server/feed.js';

const baseUrl = getFeedBaseUrl();
const publicDir = path.resolve(process.cwd(), 'public');
fs.mkdirSync(publicDir, { recursive: true });

const xml = generateMerchantXmlFeed(baseUrl);
const csv = generateCatalogCsvFeed(baseUrl);
const json = JSON.stringify(generateCatalogJsonFeed(baseUrl), null, 2) + '\n';

fs.writeFileSync(path.join(publicDir, 'feed.xml'), xml, 'utf8');
fs.writeFileSync(path.join(publicDir, 'catalog.xml'), xml, 'utf8');
fs.writeFileSync(path.join(publicDir, 'feed.csv'), csv, 'utf8');
fs.writeFileSync(path.join(publicDir, 'feed.json'), json, 'utf8');

console.log(`Generated static catalog feeds for ${baseUrl} in /public (feed.xml, catalog.xml, feed.csv, feed.json).`);
