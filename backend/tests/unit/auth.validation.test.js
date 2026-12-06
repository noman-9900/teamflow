const { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema } = require("../../src/validations/auth.validation");

describe("Authentication input validation", () => {
  test("normalizes registration email", () => {
    expect(registerSchema.parse({ name: "Test User", email: " TEST@EXAMPLE.COM ", password: "Password123" }).email).toBe("test@example.com");
  });
  test("rejects short registration passwords", () => {
    expect(registerSchema.safeParse({ name: "Test User", email: "test@example.com", password: "short" }).success).toBe(false);
  });
  test("normalizes forgot-password email", () => {
    expect(forgotPasswordSchema.parse({ email: " USER@EXAMPLE.COM " }).email).toBe("user@example.com");
  });
  test("rejects invalid forgot-password email", () => {
    expect(forgotPasswordSchema.safeParse({ email: "not-an-email" }).success).toBe(false);
  });
  test("requires reset token and strong password", () => {
    expect(resetPasswordSchema.safeParse({ token: "a".repeat(64), password: "Password123" }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ token: "short", password: "Password123" }).success).toBe(false);
    expect(resetPasswordSchema.safeParse({ token: "a".repeat(64), password: "short" }).success).toBe(false);
  });
  test("validates login credentials", () => {
    expect(loginSchema.safeParse({ email: "test@example.com", password: "Password123" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "bad", password: "Password123" }).success).toBe(false);
  });
});
