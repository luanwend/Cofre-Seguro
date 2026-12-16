import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import { aliases, mdi } from 'vuetify/iconsets/mdi'

export const vuetify = createVuetify({
  icons: {
    defaultSet: 'mdi',
    aliases,
    sets: { mdi },
  },
  theme: {
    defaultTheme: 'cofreDark',
    themes: {
      cofreDark: {
        dark: true,
        colors: {
          background: '#07101d',
          surface: '#0d1929',
          'surface-bright': '#17273d',
          'surface-light': '#111f32',
          primary: '#43e5b5',
          'on-primary': '#041b15',
          secondary: '#8ff8d8',
          error: '#ff7d8c',
          warning: '#f7c76d',
          info: '#8ab4f8',
          success: '#43e5b5',
        },
      },
    },
  },
  defaults: {
    VBtn: { rounded: 'lg', variant: 'flat' },
    VTextField: { variant: 'outlined', density: 'comfortable', color: 'primary' },
    VTextarea: { variant: 'outlined', density: 'comfortable', color: 'primary' },
    VSelect: { variant: 'outlined', density: 'comfortable', color: 'primary' },
    VCheckbox: { color: 'primary', density: 'comfortable', hideDetails: true },
  },
})
