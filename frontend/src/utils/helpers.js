/**
 * Format a number as Indian Rupees (INR).
 * e.g. 123456.78 → "₹1,23,456.78"
 */
export function formatINR(amount) {
  const num = parseFloat(amount)
  if (isNaN(num)) return '₹0.00'
  const [integer, decimals] = num.toFixed(2).split('.')
  if (integer.length <= 3) return `₹${integer}.${decimals}`
  const last3 = integer.slice(-3)
  const rest = integer.slice(0, -3)
  const groups = []
  let r = rest
  while (r.length > 2) {
    groups.unshift(r.slice(-2))
    r = r.slice(0, -2)
  }
  if (r) groups.unshift(r)
  return `₹${groups.join(',')},${last3}.${decimals}`
}

/**
 * Convert a positive integer to Indian number words.
 * e.g. 1234 → "One Thousand Two Hundred Thirty Four"
 */
const ones = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
]
const tens = [
  '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty',
  'Sixty', 'Seventy', 'Eighty', 'Ninety',
]

function twoDigits(n) {
  if (n < 20) return ones[n]
  return `${tens[Math.floor(n / 10)]}${n % 10 ? ' ' + ones[n % 10] : ''}`
}

function threeDigits(n) {
  if (n >= 100) {
    return `${ones[Math.floor(n / 100)]} Hundred${n % 100 ? ' ' + twoDigits(n % 100) : ''}`
  }
  return twoDigits(n)
}

function intToWords(n) {
  if (n === 0) return 'Zero'
  const crore = Math.floor(n / 10000000)
  n %= 10000000
  const lakh = Math.floor(n / 100000)
  n %= 100000
  const thousand = Math.floor(n / 1000)
  n %= 1000
  const parts = []
  if (crore) parts.push(`${threeDigits(crore)} Crore`)
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`)
  if (thousand) parts.push(`${threeDigits(thousand)} Thousand`)
  if (n) parts.push(threeDigits(n))
  return parts.join(' ')
}

export function amountToWords(amount) {
  const num = parseFloat(amount)
  if (isNaN(num) || num < 0) return ''
  const rupees = Math.floor(num)
  const paise = Math.round((num - rupees) * 100)
  let result = `${intToWords(rupees)} Rupees`
  if (paise > 0) result += ` and ${twoDigits(paise)} Paise`
  result += ' Only'
  return result
}

export function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })
}

export function today() {
  return new Date().toISOString().split('T')[0]
}
