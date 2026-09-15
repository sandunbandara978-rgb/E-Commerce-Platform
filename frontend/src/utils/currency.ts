/**
 * Currency utility for Sri Lankan Rupee (LKR / Rs.)
 */

export const CURRENCY_SYMBOL = 'Rs.';
export const CURRENCY_CODE = 'LKR';

/**
 * Formats a numeric amount into Sri Lankan Rupee representation.
 * Example: 1299.99 -> "Rs. 1,299.99"
 */
export function formatLKR(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) {
    return 'Rs. 0.00';
  }
  return `Rs. ${Number(amount).toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default formatLKR;
