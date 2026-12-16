import { createRouter, createWebHistory } from 'vue-router'
import { pinia } from './pinia'
import { useAuthStore } from './stores/auth'
import DashboardView from './views/DashboardView.vue'
import ForgotPasswordView from './views/ForgotPasswordView.vue'
import LoginView from './views/LoginView.vue'
import RegisterView from './views/RegisterView.vue'
import ResetPasswordView from './views/ResetPasswordView.vue'
import VerifyEmailView from './views/VerifyEmailView.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/cofre' },
    { path: '/login', component: LoginView, meta: { guest: true } },
    { path: '/cadastro', component: RegisterView, meta: { guest: true } },
    { path: '/esqueci-senha', component: ForgotPasswordView, meta: { guest: true } },
    { path: '/reset-password', component: ResetPasswordView, meta: { guest: true } },
    { path: '/verify-email', component: VerifyEmailView, meta: { guest: true } },
    { path: '/cofre', component: DashboardView, meta: { auth: true } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore(pinia)
  await auth.bootstrap()
  if (to.meta.auth && !auth.authenticated) return { path: '/login', query: { next: to.fullPath } }
  if (to.meta.guest && auth.authenticated && ['/login', '/cadastro'].includes(to.path)) return '/cofre'
  return true
})
