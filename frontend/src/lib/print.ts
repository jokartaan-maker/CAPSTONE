/** الورق أبيض دائماً: نطبع بالألوان الفاتحة حتى لو كانت الشاشة داكنة */
let before: string | undefined
window.addEventListener('beforeprint', () => {
  before = document.documentElement.dataset.theme
  document.documentElement.dataset.theme = 'light'
})
window.addEventListener('afterprint', () => { if (before) document.documentElement.dataset.theme = before })
