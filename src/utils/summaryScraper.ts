import OpenAI from 'openai';
import { HttpError } from '../middleware/errorHandler';
import { JSDOM } from 'jsdom';
import { redisClient } from '../app';

const YAHOO_URL = 'https://finance.yahoo.com/quote/';

// FAKE THUMBNAILS
const thumbnails = [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQp2Wh6wFx-afHOXHzi5gT_gPnhr9pmc5IWCQ&s',
    'https://content.api.news/v3/images/bin/edd48f8f7aeead992f8a8c3457da85e1',
    'https://content.api.news/v3/images/bin/79486e967fd02a3a3c054b82749419fd',
    'https://www.rmit.edu.au/content/dam/rmit/rmit-images/news/2020/sep/superhero-trading-platform/news-stockmarket-screen-1220_x_732.jpg',
    'https://images.theconversation.com/files/656943/original/file-20250321-56-178gpw.jpg?ixlib=rb-4.1.0&rect=0%2C218%2C7645%2C3817&q=45&auto=format&w=668&h=324&fit=crop',
    'https://content.api.news/v3/images/bin/206556990c7bf4fea64b4306f38da91b',
    'https://masters.trade/images/a-news/analysis/Financial_news_-_bond_yields_Cathie_Woods_losses_Nvidia_and_GameStop_growth_global_debt.jpeg',
    'https://executiveacademy.at/fileadmin_synced_assets/images/01Content/00NewsEvents/Filler-gross/filler-news-hem-importance-financial-flexibility1.jpg',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRwJzE9g7EEyAt5hQ9MzxaqlOl9p3SCsP7hzA&s',
    'https://img.dunyanews.tv/news/2025/April/04-22-25/news_big_images/880009_90192664.jpg'
];

export async function getTopTen() {
    const response: Response = await fetch('https://finance.yahoo.com/markets/stocks/trending/');
    if (!response.ok) throw new HttpError('fetch error', 400);

    const dom = new JSDOM(await response.text());
    const document = dom.window.document;

    const table = document.querySelector('tbody');
    const rows = table?.querySelectorAll('tr') || [];

    let topTen = [];
    for (let i = 0; i < 10; i++) {
        topTen.push(rows[i].querySelector('span.symbol')?.textContent?.trim());
    }
    return topTen;
}

async function getSummary(link: string, thumbnail: string) {
    const response: Response = await fetch(link);
    if (!response.ok) throw new HttpError('article not found', 404);

    const dom = new JSDOM(await response.text());
    const document = dom.window.document;

    const title = document.querySelector('div.cover-title')?.textContent;

    let summary = '';
    // ALTERNATE THUMBNAIL - NOT WORKING
    /*
    const wrapper = document.querySelector('div.cover-wrap');
    let thumbnail = wrapper?.querySelector('div.image-wrapper')?.querySelector('img')?.getAttribute('src');
    if (!thumbnail) {
        thumbnail = wrapper?.querySelector('video')?.getAttribute('poster');
    }
    if (!thumbnail) {
        thumbnail = wrapper?.querySelector('div.slideshow-carousel')?.querySelector('img')?.getAttribute('src');
    }
    if(!thumbnail) {
        thumbnail = '';
    }*/
    try {
        const content = [
            ...(document.querySelector('div.body div.atoms-wrapper')?.querySelectorAll('p') || []),
            ...(document.querySelector('div.body div.read-more-wrapper')?.querySelectorAll('p') || [])
        ].map(p => p.textContent).join('\n');

        const openai = new OpenAI({
                apiKey: process.env.OPENAI_API_KEY,
        });

        let prompt = 'Provide a summary string with maximum length of 40 tokens of the following financial news article:\n\n';
        prompt += content;

        const res = await openai.chat.completions.create({
            model: 'gpt-4-turbo',
            messages: [
                { role: 'system', content: 'You are an analyst specializing in financial news.' },
                { role: 'user', content: prompt },
            ],
            max_tokens: 40,
            temperature: 0.3,
        });

        summary = res.choices[0].message.content || '';

        return {
            title: title,
            thumbnail: thumbnail,
            summary: summary
        };
    } catch (error: any) {
        throw new Error(`Failed to fetch summary: ${error.message}`);
    }
}

export async function fetchSummary() {
    // Check Redis cache
    const cacheKey = 'Summary';
    const cachedResult = await redisClient.get(cacheKey);
    if (cachedResult) {
        return JSON.parse(cachedResult);
    }

    const topTen = await getTopTen();

    // Process all stocks in parallel
    const summaries = await Promise.all(
        topTen.map(async (stock, i) => {
            try {
                const response = await fetch(`${YAHOO_URL}${stock}`);
                if (!response.ok) return null;

                const dom = new JSDOM(await response.text());
                const article = dom.window.document.querySelector('section.stream-items')?.querySelector('div.stream-item');

                if (article) {
                    //const thumbnail = article.querySelector('img')?.getAttribute('src') || '';
                    const thumbnail = thumbnails[i];
                    const link = article.querySelector('a[href]:not([href*="premium"])')?.getAttribute('href');
                    return link ? await getSummary(link, thumbnail) : null;
                }
            } catch {
                return null;
            }
        })
    );

    const result = summaries.filter(Boolean);

    await redisClient.set(cacheKey, JSON.stringify(result), { EX: 86400 });
    return result;
}
