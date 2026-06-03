export function clamp(value: number, min = 0, max = 100) {
  if (Number.isNaN(value) || !Number.isFinite(value)) {
    return min;
  }

  return Math.min(max, Math.max(min, value));
}

export function round(value: number, decimals = 1) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function average(values: number[]) {
  const clean = values.filter((value) => Number.isFinite(value));
  if (!clean.length) {
    return 0;
  }

  return clean.reduce((sum, value) => sum + value, 0) / clean.length;
}

export function weightedAverage(items: { value: number; weight: number }[]) {
  const clean = items.filter((item) => Number.isFinite(item.value) && item.weight > 0);
  const totalWeight = clean.reduce((sum, item) => sum + item.weight, 0);

  if (!clean.length || totalWeight === 0) {
    return 0;
  }

  return clean.reduce((sum, item) => sum + item.value * item.weight, 0) / totalWeight;
}

export function pctChange(current: number, previous: number) {
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous === 0) {
    return 0;
  }

  return ((current - previous) / previous) * 100;
}
