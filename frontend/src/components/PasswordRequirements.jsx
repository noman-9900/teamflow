
const requirements = [
  {
    label: "At least 8 characters",
    test: (password) => password.length >= 8,
  },
  {
    label: "One uppercase letter (A-Z)",
    test: (password) => /[A-Z]/.test(password),
  },
  {
    label: "One lowercase letter (a-z)",
    test: (password) => /[a-z]/.test(password),
  },
  {
    label: "One number (0-9)",
    test: (password) => /[0-9]/.test(password),
  },
  {
    label: "One special character (!@#$%)",
    test: (password) => /[^A-Za-z0-9]/.test(password),
  },
];

export default function PasswordRequirements({ password = "" }) {
  const nextRequirement = requirements.find(
    (requirement) => !requirement.test(password)
  );

  if (!password) {
    return null;
  }

  if (!nextRequirement) {
    return (
      <div className="password-validation-success">
        <span className="password-success-icon">✓</span>
        <span>Password meets all requirements</span>
      </div>
    );
  }

  return (
    <div className="password-validation">
      <span className="password-validation-icon" aria-hidden="true">
        !
      </span>

      <span>{nextRequirement.label}</span>
    </div>
  );
}
