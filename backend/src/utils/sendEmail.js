
const { Resend } = require("resend");
const ApiError = require("./ApiError");
const logger = require("../config/logger");
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "\'": "&#39;" }[char]));

async function sendEmail({ to, subject, text, actionUrl }) {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    if (process.env.NODE_ENV === "production") {
      throw new ApiError(503, "Email delivery is not configured");
    }

    logger.warn("Email not sent because RESEND_API_KEY is missing");
    return { delivered: false };
  }

  try {
    const resend = new Resend(apiKey);

    const { data, error } = await resend.emails.send({
      from: process.env.EMAIL_FROM || "onboarding@resend.dev",
      to,
      subject,
      text,
      ...(actionUrl
        ? {
            html: `
              <div style="font-family: Arial, sans-serif;">
                <h2>${subject}</h2>
                <p>${escapeHtml(text).replace(/\n/g, "<br>")}</p>
                <a href="${escapeHtml(actionUrl)}">Continue to TeamFlow</a>
              </div>
            `,
          }
        : {}),
    });

    if (error) {
      logger.error("Resend email error", { message: error.message });
      throw new ApiError(502, "Email provider rejected the message");
    }

    return {
      delivered: true,
      messageId: data?.id,
    };
  } catch (error) {
    logger.error("Email sending failed", { message: error.message });
    throw error;
  }
}

module.exports = sendEmail;
