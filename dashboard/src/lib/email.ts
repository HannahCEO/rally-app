// Sends emails through Resend (resend.com). If it isn't set up yet, nothing is sent and the owner is told.
// Plain text only, so nothing an applicant typed can turn into a link or a script in the email.

type Result = { sent: true } | { sent: false; reason: string };

export async function sendEmail(to: string, subject: string, text: string): Promise<Result> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return { sent: false, reason: 'email isn’t set up yet' };
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, text }),
    });
    if (!res.ok) return { sent: false, reason: 'the email service refused it' };
    return { sent: true };
  } catch {
    return { sent: false, reason: 'the email service could not be reached' };
  }
}

const sign = () => {
  const support = process.env.SUPPORT_EMAIL;
  return `\n\nThe Rally team${support ? `\n${support}` : ''}`;
};

export function approvalEmail(firstName: string) {
  const link = process.env.RALLY_JOIN_URL;
  return {
    subject: 'Welcome to Rally',
    text:
      `Dear ${firstName},\n\nYour application to Rally has been approved. We are glad to have you.\n\n` +
      (link
        ? `Join here: ${link}\n\nThen sign in with this email address to choose your membership and set up your profile.`
        : 'Open the Rally app and sign in with this email address to choose your membership and set up your profile.') +
      sign(),
  };
}

export function declineEmail(firstName: string) {
  return {
    subject: 'Your Rally application',
    text:
      `Dear ${firstName},\n\nThank you for applying to Rally and for the time you took over your application.\n\n` +
      'We are not able to offer membership at this time. We appreciate your interest and wish you all the best.' +
      sign(),
  };
}
