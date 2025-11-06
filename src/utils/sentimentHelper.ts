import OpenAI from 'openai';
import { fetchArticle } from './newsScraper';
import { fetchComment } from './commentsScraper';

export async function performSentimentAnalysis(stockCode: string): Promise<{ stockCode: string; summary: string }> {
    const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
    });

    let newsArticles = await fetchArticle(stockCode);
    let conversations = await fetchComment(stockCode);

    try {
        let prompt = `Analyze the following data about ${stockCode}:\n\n`;
        if (newsArticles.length > 0) {
            prompt += 'News Articles:\n';
            newsArticles.forEach((article, index) => {
                if (article.trim()) {
                    prompt += `Article ${index + 1}: ${article}\n`;
                }
            });
            prompt += '\n';
        }
        if (conversations.length > 0) {
            prompt += 'Conversations (public/investor comments, separated by commas):\n';
            const validConversations = conversations.filter((convo) => convo.trim());
            prompt += validConversations.join(', ');
        }
        prompt += (
            'Provide a \'summary\' string with maximum length of 300 tokens containing:' +
            '- An overall summary of the news articles, focusing on key factors affecting the stock price.' +
            '- A singular summary of the overarching sentiment of the public or investors from all conversations combined.' +
            'And it must be exactly formatted as follows:' +
            'Summary of News Articles:\n' +
            '[The summary of news articles]\n' +
            'Summary of Public/Investor Sentiment:\n' +
            '[The summary of public/investor sentiment]'
        );

        const response = await openai.chat.completions.create({
            model: 'gpt-4-turbo',
            messages: [
                { role: 'system', content: 'You are an analyst specializing in financial news and public sentiment.' },
                { role: 'user', content: prompt },
            ],
            max_tokens: 300,
            temperature: 0.3,
        });

        const result = response.choices[0].message.content;

        return {
            stockCode: stockCode.toUpperCase(),
            summary: `Overall sentiment analysis for ${stockCode.toUpperCase()}:\n${result}`,
        };
    } catch (error: any) {
        throw new Error(`Failed to perform sentiment analysis: ${error.message}`);
    }
}