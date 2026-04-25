Deno.serve(async (req) => {
  try {
    const body = await req.json().catch(() => ({}));
    const { email, name, answers } = body;

    if (!email) {
      return Response.json({ error: "Email is required" }, { status: 400 });
    }

    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    if (!RESEND_API_KEY) {
      return Response.json({ error: "Resend API key not configured" }, { status: 500 });
    }

    const questionLabels: Record<number, string> = {
      1: "How are you feeling right now, in this moment?",
      2: "Which of these emotions do you feel most days?",
      3: "In your own words, what has your experience been like?",
      4: "What do you feel has held you back from breaking free?",
      5: "What would help you the most right now?",
      6: "What does freedom look like to you?",
      7: "Is there anything you wish someone understood about what you've been through?",
      8: "How much hope do you feel about your future right now?",
      9: "What strengths do you recognize in yourself?",
      10: "What would you say to someone else going through what you've experienced?",
    };

    let responsesHtml = "";
    let responsesText = "";
    for (const [id, answer] of Object.entries(answers)) {
      const label = questionLabels[Number(id)] || `Question ${id}`;
      const value = Array.isArray(answer) ? (answer as string[]).join(", ") : answer;
      if (value) {
        responsesHtml += `<div style="margin-bottom:16px;"><strong style="color:#6b21a8;">${label}</strong><br/><span style="color:#333;">${value}</span></div>`;
        responsesText += `${label}\n${value}\n\n`;
      }
    }

    const userName = name || "Friend";

    // Email to the user
    const userEmail = {
      from: "hello@wealthyqueenmyah.com",
      to: email,
      subject: "Your Reflections — Break Open Your Door to Freedom 💜",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;">
          <div style="background:linear-gradient(135deg,#6b21a8,#9333ea);padding:32px;text-align:center;">
            <h1 style="color:#fff;margin:0;font-size:24px;">Break Open Your Door to Freedom</h1>
            <p style="color:#e9d5ff;margin:8px 0 0;">Your Healing Reflection</p>
          </div>
          <div style="padding:32px;">
            <p style="color:#333;font-size:16px;">Dear <strong>${userName}</strong>,</p>
            <p style="color:#555;">Thank you for taking this courageous step. Here are your reflections:</p>
            <div style="background:#faf5ff;border-left:4px solid #9333ea;padding:20px;border-radius:8px;margin:24px 0;">
              ${responsesHtml}
            </div>
            <p style="color:#555;">Remember — you are not alone. Your strength is real. Your freedom is possible. 💜</p>
            <p style="color:#9333ea;font-weight:bold;">— Giftay, Author of Break Open Your Door to Freedom</p>
          </div>
          <div style="background:#faf5ff;padding:16px;text-align:center;">
            <p style="color:#9333ea;font-size:12px;margin:0;">hello@wealthyqueenmyah.com</p>
          </div>
        </div>
      `,
    };

    // Email to Giftay (admin)
    const adminEmail = {
      from: "hello@wealthyqueenmyah.com",
      to: "giftay26@yahoo.com",
      subject: `New Response from ${userName} — Break Open Your Door to Freedom`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <h2 style="color:#6b21a8;">New Questionnaire Response 📬</h2>
          <p><strong>From:</strong> ${userName} (${email})</p>
          <div style="background:#faf5ff;border-left:4px solid #9333ea;padding:20px;border-radius:8px;margin:16px 0;">
            ${responsesHtml}
          </div>
        </div>
      `,
    };

    // Send both emails
    const [userRes, adminRes] = await Promise.all([
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${RESEND_API_KEY}` },
        body: JSON.stringify(userEmail),
      }),
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${RESEND_API_KEY}` },
        body: JSON.stringify(adminEmail),
      }),
    ]);

    if (!userRes.ok || !adminRes.ok) {
      const err = await userRes.text();
      return Response.json({ error: err }, { status: 500 });
    }

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
});
