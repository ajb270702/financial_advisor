import { HttpError } from '../middleware/errorHandler';

// Function to scrape comments from Yahoo Finance
export async function scrapeConvos(stockCode: string): Promise<string[]> {
    const url = `https://query1.finance.yahoo.com/v1/finance/quoteType/${stockCode}?formatted=true&amp;lang=en-US&amp;region=US`;
    const response = await fetch(url);
    if (!response.ok) throw new HttpError('stock not found', 404);

    let data = await response.json();
    if (data.quoteType.result.length == 0) {
        throw new HttpError('stock not found', 404);
    }
    let finmb = data.quoteType.result[0].messageBoardId;

    const regex = /(?<=finmb_).*/;
    const id = finmb.match(regex);

    const payload = JSON.stringify({
        conversation_id: `sp_Rba9aFpG_finmb$${id[0]}`,
        count: 250,
        offset: 0,
        sort_by: 'newest'
    });
    const headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/110.0',
        'Content-Type': 'application/json',
        'x-spot-id': 'sp_Rba9aFpG',
        'x-post-id': `finmb$${id[0]}`
    };
    const postResponse = await fetch('https://api-2-0.spot.im/v1.0.0/conversation/read', {
        method: 'POST',
        headers: headers,
        body: payload
    });
    const commentsData = await postResponse.json();

    let comments: string[] = [];
    commentsData.conversation.comments.forEach((comment: any) => {
        if (comment.content[0].type == 'text') {
            comments.push(comment.content[0].text);
        }
    });

    // remove p tags
    comments.forEach((comment, i) => {
       comments[i] = comment.replace('<p>', '').replace(/<\/p>/g, '').replace(/<p>/g, ' ');
    });
    return comments;
}

export const fetchComment = async (stockCode: string) => {
    return await scrapeConvos(stockCode);
};