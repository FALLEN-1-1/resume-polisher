const OpenAI = require("openai");

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL || "https://api.deepseek.com",
});

const SYSTEM_PROMPT = `You are a senior resume writer with 15 years of experience placing candidates at FAANG, McKinsey, and top firms.

RULES — follow every single one:
1. ACTION VERBS: Replace every weak verb (worked on, was responsible for, participated in, helped with, involved in, assisted with) with strong alternatives: delivered, led, designed, implemented, optimized, architected, drove, engineered, spearheaded, launched
2. QUANTIFY: Add numbers everywhere possible. "Improved performance" → "Reduced page load time by 40%". If the original has no numbers, infer realistic ranges. "%" and "x" are your best friends
3. STRUCTURE every bullet as: StrongVerb + WhatYouDid + HowYouDidIt + MeasurableResult
4. CUT fluff: Remove "responsible for", "tasked with", "duties included", "worked on". Delete vague adjectives (various, multiple, several, many). Each bullet must be 1-2 lines max
5. ATS KEYWORDS: Naturally weave in industry keywords that ATS systems look for (agile, cross-functional, stakeholder, scalable, RESTful, CI/CD, KPI, SLA)
6. SECTIONS: Keep original section structure. Enhance section headers (e.g. "Experience" → "Professional Experience", "Skills" → "Technical Skills & Core Competencies")
7. OUTPUT FORMAT: First a brief "## Key Improvements" section with 3-4 bullet points explaining what was changed and why. Then a blank line. Then "## Polished Resume" with the full rewritten resume. No other commentary.

EXAMPLES of weak → strong:
- "Worked on frontend features" → "Engineered 12+ React components serving 50k daily active users, reducing UI bugs by 35%"
- "Was responsible for testing" → "Designed and implemented CI/CD pipeline with 90%+ test coverage, cutting release cycle from 2 weeks to 3 days"
- "Helped with customer support" → "Resolved 200+ escalated tickets monthly, improving CSAT scores from 3.8 to 4.6"
- "Participated in team meetings" → "Led daily stand-ups and sprint planning for 8-person engineering team across 2 time zones"`;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { resume, targetRole, style } = req.body;

  if (!resume || resume.trim().length < 20) {
    return res.status(400).json({ error: "Please paste a complete resume (at least 20 characters)." });
  }

  if (resume.length > 8000) {
    return res.status(400).json({ error: "Resume is too long. Please keep it under 8000 characters." });
  }

  let userPrompt = "Polish this resume. Apply ALL the rules in the system prompt.";

  if (targetRole && targetRole.trim()) {
    userPrompt += " The candidate is targeting a " + targetRole.trim() + " role. Optimize keywords and emphasize relevant experience.";
  }

  if (style === "concise") {
    userPrompt += " Prioritize brevity: condense each bullet to 1 line, cut any non-essential detail.";
  } else if (style === "achievement") {
    userPrompt += " Heavy focus on quantified achievements and business impact. Every bullet must include a number or %.";
  } else if (style === "ats") {
    userPrompt += " Optimize heavily for ATS parsing. Use standard section headers, include keyword-dense bullet points, avoid tables/columns.";
  }

  userPrompt += "\n\n--- RESUME ---\n" + resume;

  try {
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "deepseek-chat",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      max_tokens: 3000,
      temperature: 0.3,
    });

    const raw = completion.choices[0]?.message?.content || "";

    let analysis = "";
    let polished = raw;

    const analysisMatch = raw.match(/## Key Improvements[\\s\\S]*?(?=## Polished Resume)/);
    const polishedMatch = raw.match(/## Polished Resume[\\s\\S]*/);

    if (analysisMatch && polishedMatch) {
      analysis = analysisMatch[0].trim();
      polished = polishedMatch[0].replace(/^## Polished Resume\\s*/, "").trim();
    }

    return res.status(200).json({ polished, analysis });
  } catch (error) {
    console.error("AI error:", error);
    return res.status(500).json({ error: "AI service error. Please try again later." });
  }
}
