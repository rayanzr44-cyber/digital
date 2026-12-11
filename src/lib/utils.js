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
 * Derives status badges ("-X%", "Featured", "New", "In Stock", "Sold Out"),
 * verified DB discount metadata, and vector artwork keys for Star Services products.
 */
export function resolveProductMerchandising(product, index = 0) {
  const name = (product?.nameEn || '').toLowerCase();
  const qty = Number(product?.quantity ?? 0);
  const price = Number(product?.price ?? 0);
  const rawOriginal =
    product?.originalPrice !== null && product?.originalPrice !== undefined
      ? Number(product.originalPrice)
      : null;

  const hasDiscount =
    Number.isFinite(rawOriginal) && rawOriginal > price && price >= 0;

  let discountPercent = 0;
  if (hasDiscount) {
    const storedPct = Number(product?.discountPercent ?? 0);
    if (Number.isFinite(storedPct) && storedPct > 0 && storedPct < 100) {
      discountPercent = Math.round(storedPct);
    } else {
      discountPercent = Math.max(
        1,
        Math.min(99, Math.round(((rawOriginal - price) / rawOriginal) * 100))
      );
    }
  }

  const isFeatured = Boolean(product?.isFeatured);
  const isNew =
    !hasDiscount &&
    (name.includes('google ai') ||
      name.includes('capcut') ||
      name.includes('netflix') ||
      index === 0);

  const badges = [];
  if (qty <= 0) {
    badges.push({ key: 'soldOut', label: 'Sold Out', tone: 'muted' });
  } else {
    if (hasDiscount && discountPercent > 0) {
      badges.push({
        key: 'discount',
        label: `-${discountPercent}%`,
        tone: 'accent',
      });
    } else if (isFeatured) {
      badges.push({ key: 'featured', label: 'Featured', tone: 'accent' });
    } else if (isNew) {
      badges.push({ key: 'new', label: 'New', tone: 'accent' });
    }
    badges.push({ key: 'inStock', label: 'In Stock', tone: 'neutral' });
  }

  let visualKey = 'streaming';
  if (name.includes('netflix')) visualKey = 'netflix';
  else if (name.includes('spotify')) visualKey = 'spotify';
  else if (name.includes('canva')) visualKey = 'canva';
  else if (name.includes('capcut')) visualKey = 'capcut';
  else if (name.includes('google ai') || name.includes('gemini'))
    visualKey = 'google-ai';
  else if (name.includes('snapchat')) visualKey = 'snapchat';
  else if (name.includes('ps5') || name.includes('xbox')) visualKey = 'console';
  else if (name.includes('steam')) visualKey = 'steam';

  return {
    badges,
    inStock: qty > 0,
    hasDiscount,
    originalPrice: hasDiscount ? rawOriginal : null,
    discountPercent,
    isFeatured,
    visualKey,
  };
}
