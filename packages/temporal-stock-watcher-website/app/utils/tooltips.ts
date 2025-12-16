export const getStopLossTooltip = (current: number, stop: number) => {
  if (!current || !stop) return "";
  const diff = current - stop;
  return `Triggers if price drops to $${stop.toFixed(2)} (currently $${diff.toFixed(2)} away)`;
};

export const getTrailingStopTooltip = (
  current: number,
  percent: number,
  peak: number,
) => {
  if (!current || !percent || !peak) return "";
  const triggerPrice = peak * (1 - percent / 100);
  const diff = current - triggerPrice;
  return `Triggers if price drops to $${triggerPrice.toFixed(2)} (currently $${diff.toFixed(2)} away from $${triggerPrice.toFixed(2)})`;
};
