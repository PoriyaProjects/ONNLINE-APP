export function maskName(fullName: string): string {
  return (fullName || '')
    .split(/\s+/)
    .filter(part => part.length > 0)
    .map(part => part.charAt(0) + '***')
    .join(' ');
}
