export const cookieManager = {
  // Function to set a cookie
  setCookie: function (name, value, seconds, secure = false, path = '/') {
    const expires = new Date(Date.now() + parseInt(seconds)).toUTCString()
    const secureFlag = secure ? '; secure' : '';
    document.cookie = `${name}=${value}; expires=${expires}${secureFlag}; path=${path}`;
  },

// Function to get a cookie
  getCookie: function (name) {
    return document.cookie.split('; ').reduce((accumulator, currentCookie) => {
      const parts = currentCookie.split('=')
      return parts[0] === name ? decodeURIComponent(parts[1]) : accumulator
    }, '')
  },

// Function to delete a cookie
  deleteCookie: function (name, path = '/') {
    this.setCookie(name, '', -1, path)
  },

// Function to check if a cookie exists
  hasCookie: function (name) {
    return document.cookie.split(';').some((item) => item.trim().startsWith(name + '='))
  }
}
