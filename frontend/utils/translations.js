/**
 * Get dynamic translation key
 * @param {String} key - List of nested attribute separated by dot; 
 * Example: 'aaa.bbb' is accessing window.Shopify.translations.aaa.bbb
 * @returns {*|string}
 */
export const getTranslation = (key) => {
    if (!key) return '';

    return key.split('.').reduce((obj, path) => {
        return obj?.[path];
    }, window.Shopify?.translations) || key;
}