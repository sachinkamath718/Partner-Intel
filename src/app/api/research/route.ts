import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { sql } from '@vercel/postgres';

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: 'GEMINI_API_KEY is missing. Please add it to your Vercel Environment Variables and REDEPLOY.' },
        { status: 500 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const body = await request.json();
    const { companyName, companyUrl, companyCategory, ecosystemContext } = body;

    if (!companyName) {
      return NextResponse.json({ success: false, error: 'Company name is required' }, { status: 400 });
    }

    // ── Fetch good-rated examples to guide Gemini ──────────────────────
    let goodExamplesBlock = '';
    try {
      await sql`
        CREATE TABLE IF NOT EXISTS feedback (
          id SERIAL PRIMARY KEY,
          section VARCHAR(50) NOT NULL,
          content TEXT NOT NULL,
          company_name VARCHAR(255),
          rating VARCHAR(20) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `;
      const { rows } = await sql`
        SELECT section, content, company_name
        FROM feedback
        WHERE rating = 'good'
        ORDER BY created_at DESC
        LIMIT 8
      `;
      if (rows.length > 0) {
        const grouped: Record<string, string[]> = {};
        rows.forEach((r: { section: string; content: string; company_name: string }) => {
          if (!grouped[r.section]) grouped[r.section] = [];
          grouped[r.section].push(`(for ${r.company_name || 'a partner'}): ${r.content.slice(0, 300)}`);
        });
        goodExamplesBlock = `
    TRAINING CONTEXT — The following are real examples that users rated as high-quality. 
    Use them as quality and tone benchmarks when writing your output:
    ${Object.entries(grouped).map(([sec, items]) =>
          `  [${sec.toUpperCase()}]\n  ${items.join('\n  ')}`
        ).join('\n\n')}
    `;
      }
    } catch {
      // Non-fatal — proceed without examples if DB not ready
    }

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash-lite",
      generationConfig: { responseMimeType: "application/json" }
    });

    const prompt = `
    You are an expert Go-To-Market and Corporate Strategy consultant working for Zeliot.
    Zeliot's flagship product is "Condense". Condense simplifies streaming data architecture, enabling building and scaling of real-time applications. It supports BYOC (Bring Your Own Cloud) deployments across GCP, AWS, and Azure. It has various 'Connectors' to pull real-time data from sources securely.
    ${goodExamplesBlock}
    Your goal is to research and analyze the target company "${companyName}" ${companyUrl ? `(website: ${companyUrl})` : ''} 
    ${companyCategory ? `\nCategory: ${companyCategory}` : ''}
    ${ecosystemContext ? `\nEcosystem Context: ${ecosystemContext}` : ''}
    and find partnership strategies and synergies specifically between Zeliot Condense and this company.
    
    You must return STRICTLY a JSON object with exactly three keys: "overview", "strategy", and "gtmStrategy".
    - "overview": an array of 3-4 strings (each string is one concise bullet point explaining the company, who they target, and their ecosystem).
    - "strategy": an array of 3-4 strings (each string is one concise bullet point detailing the approach strategy for Condense and synergies).
    - "gtmStrategy": an array of 3-4 strings detailing a highly accurate, practical GTM outreach strategy. EVERY string MUST strictly follow this exact format: "Target [Specific Persona/Team] OR Focus on [Specific Aspect] OR Highlight [Feature]. Pitch: \\"[Highly detailed, 2-3 sentence quoted pitch emphasizing deep value]\\"". MAKE IT DETAILED AND PERSUASIVE.
    
    Keep it professional, highly specific to what ${companyName} actually does in the real world, and highly actionable. Return plain text strings for the array elements, do not use markdown asterisks.
  `;

    const result = await model.generateContent(prompt);
    const parsed = JSON.parse(result.response.text());

    const overview = Array.isArray(parsed.overview) ? parsed.overview.join('\n') : '';
    const strategy = Array.isArray(parsed.strategy) ? parsed.strategy.join('\n') : '';
    const gtmStrategy = Array.isArray(parsed.gtmStrategy) ? parsed.gtmStrategy.join('\n') : '';

    return NextResponse.json({
      success: true,
      data: {
        name: companyName,
        url: companyUrl || '',
        category: companyCategory || '',
        ecosystemContext: ecosystemContext || '',
        overview,
        strategy,
        gtmStrategy
      }
    });
  } catch (error: unknown) {
    console.error('Error generating research:', error);
    return NextResponse.json(
      { success: false, error: 'AI Generation Failed. Please check if your Gemini API key is valid and has quota.' },
      { status: 500 }
    );
  }
}
