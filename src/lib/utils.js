export function cn(...inputs) {
  return inputs
    .flat(Infinity)
    .filter((item) => typeof item === 'string' && item.trim().length > 0)
    .join(' ');
}

export function formatPrice(amount, currency = 'DZD') {
  const numeric = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  const code = (currency || 'DZD').toUpperCase();

  if (code === 'DZD') {
    const isWhole = Math.abs(numeric - Math.round(numeric)) < 0.005;
    const formatted = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: isWhole ? 0 : 2,
      maximumFractionDigits: isWhole ? 0 : 2,
    }).format(numeric);
    return `${formatted} DZD`;
  }

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numeric);
  } catch {
    return `${numeric.toFixed(2)} ${code}`;
  }
}

/**
 * Derives status badges ("New", "In Stock", "Sold Out") and vector artwork keys
 * for Star Services products using direct manual pricing (no auto-discounts).
 */
export function resolveProductMerchandising(product, index = 0) {
  const name = (product?.nameEn || '').toLowerCase();
  const qty = Number(product?.quantity ?? 0);

  const isNew =
    name.includes('google ai') ||
    name.includes('capcut') ||
    name.includes('netflix') ||
    index === 0;

  const badges = [];
  if (qty <= 0) {
    badges.push({ label: 'Sold Out', tone: 'muted' });
  } else {
    if (isNew) {
      badges.push({ label: 'New', tone: 'accent' });
    }
    badges.push({ label: 'In Stock', tone: 'neutral' });
  }

  let visualKey = 'streaming';
  if (name.includes('netflix')) visualKey = 'netflix';
  else if (name.includes('spotify')) visualKey = 'spotify';
  else if (name.includes('canva')) visualKey = 'canva';
  else if (name.includes('capcut')) visualKey = 'capcut';
  else if (name.includes('google ai') || name.includes('gemini')) visualKey = 'google-ai';
  else if (name.includes('snapchat')) visualKey = 'snapchat';
  else if (name.includes('ps5') || name.includes('xbox')) visualKey = 'console';
  else if (name.includes('steam')) visualKey = 'steam';

  return {
    badges,
    inStock: qty > 0,
    visualKey,
  };
}
