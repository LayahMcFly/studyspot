export const MIN_AGE = 13;
export const MAX_AGE = 19;

export function ageFromBirthdate(birthdate: string, today = new Date()): number {
  const b = new Date(birthdate);
  let age = today.getFullYear() - b.getFullYear();
  const m = today.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < b.getDate())) age--;
  return age;
}

export function isAllowedAge(birthdate: string, today = new Date()): boolean {
  const age = ageFromBirthdate(birthdate, today);
  return age >= MIN_AGE && age <= MAX_AGE;
}
