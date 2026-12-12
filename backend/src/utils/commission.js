export function calculateCommission(saleAmount, type, rate) {
  const amount = type === 'percentage'
    ? Number(saleAmount) * Number(rate) / 100
    : Number(rate);
  return {
    amount: Math.round(amount * 100) / 100,
    sellerNet: Math.round((Number(saleAmount) - amount) * 100) / 100
  };
}

export function commissionDueDate(saleDate = new Date()) {
  return new Date(new Date(saleDate).getTime() + 48 * 60 * 60 * 1000);
}
