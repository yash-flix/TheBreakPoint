import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from 'libphonenumber-js';

export type { CountryCode };

const names = new Intl.DisplayNames(['en'], { type: 'region' });
export const countryName = (country: CountryCode) =>
  names.of(country) ?? country;

export const countries = getCountries()
  .map((code) => ({
    code,
    label: `${countryName(code)} (+${getCountryCallingCode(code)})`,
  }))
  .sort((a, b) => a.label.localeCompare(b.label));

// Keeps digits, and a + only at the start.
export function cleanPhone(value: string) {
  const plus = value.trim().startsWith('+') ? '+' : '';
  return plus + value.replace(/\D/g, '').slice(0, 15);
}

// The country of a number written with its country code, once it is clear.
export function detectCountry(phone: string) {
  if (!phone.startsWith('+')) return undefined;
  const typed = new AsYouType();
  typed.input(phone);
  return typed.getCountry();
}

// Drops a typed country code, for when another country is chosen from the list.
export function nationalDigits(phone: string) {
  if (!phone.startsWith('+')) return phone;
  const typed = new AsYouType();
  typed.input(phone);
  return typed.getNumber()?.nationalNumber ?? '';
}

export function parsePhone(phone: string, country: CountryCode) {
  const number = parsePhoneNumberFromString(phone, country);
  return number?.isValid() ? number : undefined;
}
