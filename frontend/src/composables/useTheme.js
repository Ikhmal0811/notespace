import { ref, watchEffect } from 'vue'

const stored = localStorage.getItem('notespace-theme')
const theme = ref(stored === 'light' ? 'light' : 'dark')

watchEffect(() => {
  document.documentElement.classList.toggle('light', theme.value === 'light')
  localStorage.setItem('notespace-theme', theme.value)
})

export function useTheme() {
  const toggleTheme = () => {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
  }
  return { theme, toggleTheme }
}
