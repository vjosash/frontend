export function formatMoney(amount, locale = 'en-US', currencyCode = 'USD') {
    return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: currencyCode
    }).format(amount)
}