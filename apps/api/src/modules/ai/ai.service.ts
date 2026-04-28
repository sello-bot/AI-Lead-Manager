// apps/api/src/modules/ai/ai.service.ts

import OpenAI from 'openai';
import { logger } from '../../utils/logger';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface LeadData {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  company?: string;
  jobTitle?: string;
  rawData?: any;
}

export class AIService {
  async extractLeadInfo(rawText: string): Promise<any> {
    try {
      const prompt = `Extract lead information from the following text. Return a JSON object with these fields:
- firstName (string)
- lastName (string)
- email (string)
- phone (string, optional)
- company (string, optional)
- jobTitle (string, optional)
- industry (string, optional)
- location (string, optional)
- interests (array of strings, optional)

Text: ${rawText}

Return ONLY valid JSON, no markdown or explanations.`;

      const response = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are a data extraction assistant. Extract structured lead information from text and return only valid JSON.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.3,
        max_tokens: 500,
      });

      const content = response.choices[0].message.content?.trim();
      if (!content) {
        throw new Error('No response from AI');
      }

      // Remove markdown code blocks if present
      const cleanJson = content.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      return JSON.parse(cleanJson);
    } catch (error) {
      logger.error('AI extraction error:', error);
      throw error;
    }
  }

  async generateLeadSummary(lead: LeadData): Promise<string> {
    try {
      const prompt = `Generate a concise professional summary for this lead:
Name: ${lead.firstName} ${lead.lastName}
Email: ${lead.email}
Company: ${lead.company || 'Not provided'}
Job Title: ${lead.jobTitle || 'Not provided'}
${lead.rawData ? `Additional Info: ${JSON.stringify(lead.rawData)}` : ''}

Write a 2-3 sentence summary highlighting key qualification factors and potential value.`;

      const response = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are a sales assistant helping to summarize leads.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.5,
        max_tokens: 200,
      });

      return response.choices[0].message.content?.trim() || '';
    } catch (error) {
      logger.error('AI summary generation error:', error);
      throw error;
    }
  }

  async scoreLead(lead: LeadData): Promise<{ score: number; reasoning: string }> {
    try {
      const prompt = `Score this lead from 0-100 based on quality and likelihood to convert:

Lead Information:
- Name: ${lead.firstName} ${lead.lastName}
- Email: ${lead.email}
- Company: ${lead.company || 'Not provided'}
- Job Title: ${lead.jobTitle || 'Not provided'}
- Phone: ${lead.phone || 'Not provided'}

Consider:
1. Completeness of information (more fields = higher score)
2. Business email domain (company domain vs gmail/yahoo)
3. Job title seniority (C-level, VP, Director, Manager, etc.)
4. Company presence (known company vs unknown)

Return JSON with:
{
  "score": number (0-100),
  "reasoning": "brief explanation of the score"
}`;

      const response = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are a lead scoring expert. Analyze leads and provide quality scores.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.3,
        max_tokens: 300,
        response_format: { type: 'json_object' },
      });

      const content = response.choices[0].message.content?.trim();
      if (!content) {
        throw new Error('No response from AI');
      }

      return JSON.parse(content);
    } catch (error) {
      logger.error('AI scoring error:', error);
      return {
        score: 50, // Default middle score
        reasoning: 'Unable to score lead due to AI error',
      };
    }
  }

  async analyzeSentiment(text: string): Promise<'positive' | 'neutral' | 'negative'> {
    try {
      const response = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'Analyze the sentiment of the text. Respond with ONLY one word: positive, neutral, or negative.',
          },
          { role: 'user', content: text },
        ],
        temperature: 0.3,
        max_tokens: 10,
      });

      const sentiment = response.choices[0].message.content?.trim().toLowerCase();
      if (sentiment === 'positive' || sentiment === 'negative') {
        return sentiment;
      }
      return 'neutral';
    } catch (error) {
      logger.error('Sentiment analysis error:', error);
      return 'neutral';
    }
  }

  async suggestNextActions(lead: LeadData, status: string): Promise<string[]> {
    try {
      const prompt = `Given this lead information and current status, suggest 3 concrete next actions:

Lead: ${lead.firstName} ${lead.lastName}
Company: ${lead.company || 'Not provided'}
Job Title: ${lead.jobTitle || 'Not provided'}
Current Status: ${status}

Return a JSON array of 3 specific, actionable next steps.`;

      const response = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are a sales strategy assistant. Suggest specific next actions for leads.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 300,
      });

      const content = response.choices[0].message.content?.trim();
      if (!content) {
        return ['Follow up via email', 'Schedule discovery call', 'Research company needs'];
      }

      try {
        const cleanJson = content.replace(/```json\n?/g, '').replace(/```\n?/g, '');
        return JSON.parse(cleanJson);
      } catch {
        // If parsing fails, return default actions
        return ['Follow up via email', 'Schedule discovery call', 'Research company needs'];
      }
    } catch (error) {
      logger.error('Next actions suggestion error:', error);
      return ['Follow up via email', 'Schedule discovery call', 'Research company needs'];
    }
  }
}