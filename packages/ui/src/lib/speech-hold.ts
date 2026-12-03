// Longer lines stay up longer, and none of them stay forever.
export const speechHoldMs = (text: string): number => {
  return Math.min(8000, Math.max(2000, text.length * 80));
};
