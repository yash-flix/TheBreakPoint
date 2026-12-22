export const emailError =
  'Enter a valid email address, like name@company.com.';

// name@domain.tld: no spaces, no leading, trailing or doubled dots.
const pattern =
  /^[^\s@.,;:<>()[\]"\\]+(\.[^\s@.,;:<>()[\]"\\]+)*@([\p{L}\p{N}]([\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+\p{L}{2,}$/u;

export function isEmail(value: string) {
  return pattern.test(value.trim());
}
