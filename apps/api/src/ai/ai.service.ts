import { BadGatewayException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatDto } from './dto/chat.dto';

@Injectable()
export class AiService {
  constructor(private readonly config: ConfigService) {}

  async chat(userId: string, input: ChatDto) {
    const apiKey = this.config.get<string>('AI_API_KEY');
    const baseUrl = (this.config.get<string>('AI_BASE_URL') ?? 'https://api.openai.com/v1').replace(/\/+$/, '');
    const model = input.model ?? this.config.get<string>('AI_MODEL') ?? 'gpt-4o-mini';
    if (!apiKey) {
      throw new ServiceUnavailableException('AI provider is not configured. Set AI_API_KEY on the server.');
    }
    if (!input.messages?.length || input.messages[input.messages.length - 1].role !== 'user') {
      throw new BadGatewayException('The last message must be from the user.');
    }

    const systemPrompt = this.config.get<string>('AI_SYSTEM_PROMPT')
      ?? 'You are Ofoq Andisheh AI, a helpful, respectful, multilingual assistant. Be clear, honest about uncertainty, and protect user privacy.';
    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: [{ role: 'system', content: systemPrompt }, ...input.messages],
          temperature: 0.6,
        }),
        signal: AbortSignal.timeout(45_000),
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        throw new BadGatewayException(`AI provider returned HTTP ${response.status}: ${detail.slice(0, 300)}`);
      }
      const data = await response.json() as {
        choices?: Array<{ message?: { content?: string } }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
        model?: string;
      };
      const answer = data.choices?.[0]?.message?.content;
      if (!answer) throw new BadGatewayException('AI provider returned an empty response.');
      return {
        answer,
        model: data.model ?? model,
        usage: data.usage ?? null,
        requestor: userId,
      };
    } catch (error) {
      if (error instanceof BadGatewayException || error instanceof ServiceUnavailableException) throw error;
      throw new BadGatewayException('AI provider request failed or timed out.');
    }
  }
}
