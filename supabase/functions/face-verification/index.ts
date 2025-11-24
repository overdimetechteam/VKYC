import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { liveImage, documentImage, checkType } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');

    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    let prompt = '';
    let systemPrompt = '';

    if (checkType === 'liveness') {
      systemPrompt = 'You are a liveness detection AI. Analyze the image to determine if it shows a real, live person or a photo/video/deepfake. Return a JSON object with: { "isLive": boolean, "confidence": number (0-100), "reasons": string[] }';
      prompt = 'Analyze this image for liveness detection. Check for natural eye movements, depth, lighting consistency, and signs of life. Determine if this is a real person in front of the camera or a photo/screen.';
    } else if (checkType === 'match') {
      systemPrompt = 'You are a face matching AI. Compare two face images and determine if they are the same person. Return a JSON object with: { "isMatch": boolean, "confidence": number (0-100), "matchPercentage": number (0-100), "analysis": string }';
      prompt = 'Compare these two face images. The first is from a live video feed, the second is from an identity document. Determine if they are the same person and provide a match percentage.';
    }

    const messages: any[] = [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: [
          { type: 'text', text: prompt },
          { type: 'image_url', image_url: { url: liveImage } }
        ]
      }
    ];

    if (documentImage && checkType === 'match') {
      messages[1].content.push({
        type: 'image_url',
        image_url: { url: documentImage }
      });
    }

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages,
        response_format: { type: 'json_object' }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI Gateway error:', response.status, errorText);
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const result = JSON.parse(data.choices[0].message.content);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Face verification error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
