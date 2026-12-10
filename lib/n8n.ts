export interface LeadPayload {
  name: string;
  email: string;
  phone: string;
  summary: string;
  sessionId: string;
  timestamp: string;
}

export async function triggerN8NWebhook(payload: LeadPayload): Promise<boolean> {
  const webhookUrl = process.env.N8N_WEBHOOK_URL;
  if (!webhookUrl || webhookUrl.includes('your-n8n-webhook-url')) {
    console.warn('N8N_WEBHOOK_URL not configured. Skipping webhook trigger.');
    return false;
  }

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      console.error(`n8n webhook failed with status ${response.status}`);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error triggering n8n webhook:', error);
    return false;
  }
}
