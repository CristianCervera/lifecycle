export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isStrongPassword = (p: string) => p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);
