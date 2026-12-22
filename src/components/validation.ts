export const emailError =
  'Enter a valid email address, like name@company.com.';

// name@domain.tld: no spaces, no leading, trailing or doubled dots.
const pattern =
  /^[^\s@.,;:<>()[\]"\\]+(\.[^\s@.,;:<>()[\]"\\]+)*@([\p{L}\p{N}]([\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+\p{L}{2,}$/u;

export function isEmail(value: string) {
  return pattern.test(value.trim());
}

export const phoneError =
  'Enter a valid phone number, like +91 98765 43210.';

// Digits with an optional leading + and common separators, 7 to 15 digits in all.
export function isPhone(value: string) {
  const digits = value.replace(/\D/g, '').length;
  return /^\+?[\d\s().-]+$/.test(value.trim()) && digits >= 7 && digits <= 15;
}
