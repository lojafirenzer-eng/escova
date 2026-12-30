import {
  CATALOG_PRODUCTS,
  DEFAULT_FEED_DOMAIN,
  buildAbsoluteUrl,
  buildProductLink,
} from '../src/data/catalog.js';
import { readEnv } from './crypto.js';

export function getFeedBaseUrl(): string {
  const configured = readEnv('FEED_BASE_URL');
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  return DEFAULT_FEED_DOMAIN;
}

function xmlEscape(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function csvEscape(value: string): string {
  const s = String(value ?? '');
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function formatPriceBRLFeed(value: number): string {
  return `${value.toFixed(2)} BRL`;
}

export function generateMerchantXmlFeed(baseDomain = getFeedBaseUrl()): string {
  const nowRfc = new Date().toUTCString();

  const itemsXml = CATALOG_PRODUCTS.map((p) => {
    const link = buildProductLink(baseDomain, p);
    const imageLink = buildAbsoluteUrl(baseDomain, p.imagePath);
    const extraImages = p.additionalImagePaths
      .slice(0, 10)
      .map(
        (img) =>
          `      <g:additional_image_link>${xmlEscape(buildAbsoluteUrl(baseDomain, img))}</g:additional_image_link>`
      )
      .join('\n');

    const salePriceTag =
      typeof p.salePrice === 'number' && p.salePrice > 0 && p.salePrice < p.price
        ? `\n      <g:sale_price>${formatPriceBRLFeed(p.salePrice)}</g:sale_price>`
        : '';

    return `    <item>
      <g:id>${xmlEscape(p.id)}</g:id>
      <g:mpn>${xmlEscape(p.sku)}</g:mpn>
      <g:item_group_id>${xmlEscape(p.itemGroupId)}</g:item_group_id>
      <g:title>${xmlEscape(p.title)}</g:title>
      <g:description>${xmlEscape(p.description)}</g:description>
      <g:link>${xmlEscape(link)}</g:link>
      <g:image_link>${xmlEscape(imageLink)}</g:image_link>
${extraImages}
      <g:availability>${p.availability}</g:availability>
      <g:condition>${p.condition}</g:condition>
      <g:price>${formatPriceBRLFeed(p.price)}</g:price>${salePriceTag}
      <g:brand>${xmlEscape(p.brand)}</g:brand>
      <g:color>${xmlEscape(p.color)}</g:color>
      <g:google_product_category>${xmlEscape(p.googleProductCategory)}</g:google_product_category>
      <g:product_type>${xmlEscape(p.productType)}</g:product_type>
      <g:identifier_exists>no</g:identifier_exists>
      <g:custom_label_0>${xmlEscape(p.customLabel0)}</g:custom_label_0>
      <g:custom_label_1>${xmlEscape(p.customLabel1)}</g:custom_label_1>
      <g:custom_label_2>${xmlEscape(p.customLabel2)}</g:custom_label_2>
      <g:shipping>
        <g:country>BR</g:country>
        <g:service>PAC - Correios</g:service>
        <g:price>0.00 BRL</g:price>
      </g:shipping>
    </item>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Candy Brush — Catálogo Oficial (20 Produtos)</title>
    <link>${xmlEscape(baseDomain)}</link>
    <description>Feed programado oficial da Candy Brush para Google Merchant Center, Meta Commerce Manager e TikTok Catalog.</description>
    <lastBuildDate>${xmlEscape(nowRfc)}</lastBuildDate>
${itemsXml}
  </channel>
</rss>
`;
}

export function generateCatalogCsvFeed(baseDomain = getFeedBaseUrl()): string {
  const headers = [
    'id',
    'title',
    'description',
    'availability',
    'condition',
    'price',
    'sale_price',
    'link',
    'image_link',
    'additional_image_link',
    'brand',
    'color',
    'google_product_category',
    'product_type',
    'item_group_id',
    'custom_label_0',
    'custom_label_1',
    'custom_label_2',
  ];

  const rows = CATALOG_PRODUCTS.map((p) => {
    const sale =
      typeof p.salePrice === 'number' && p.salePrice > 0 && p.salePrice < p.price
        ? formatPriceBRLFeed(p.salePrice)
        : '';
    return [
      p.id,
      p.title,
      p.description,
      p.availability === 'in_stock' ? 'in stock' : 'out of stock',
      p.condition,
      formatPriceBRLFeed(p.price),
      sale,
      buildProductLink(baseDomain, p),
      buildAbsoluteUrl(baseDomain, p.imagePath),
      p.additionalImagePaths.map((img) => buildAbsoluteUrl(baseDomain, img)).join(','),
      p.brand,
      p.color,
      p.googleProductCategory,
      p.productType,
      p.itemGroupId,
      p.customLabel0,
      p.customLabel1,
      p.customLabel2,
    ]
      .map(csvEscape)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\r\n') + '\r\n';
}

export function generateCatalogJsonFeed(baseDomain = getFeedBaseUrl()) {
  return {
    feedDomain: baseDomain,
    feedUrls: {
      xml: `${baseDomain}/feed.xml`,
      csv: `${baseDomain}/feed.csv`,
      json: `${baseDomain}/feed.json`,
    },
    updatedAt: new Date().toISOString(),
    totalProducts: CATALOG_PRODUCTS.length,
    products: CATALOG_PRODUCTS.map((p) => ({
      ...p,
      link: buildProductLink(baseDomain, p),
      imageLink: buildAbsoluteUrl(baseDomain, p.imagePath),
      additionalImageLinks: p.additionalImagePaths.map((img) => buildAbsoluteUrl(baseDomain, img)),
    })),
  };
}
