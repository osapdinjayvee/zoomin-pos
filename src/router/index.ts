import { createRouter, createWebHistory } from 'vue-router'
import { isOnboardingCompleted } from '@/infrastructure/database'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/onboarding',
      redirect: '/onboarding/license',
    },
    {
      path: '/onboarding/license',
      name: 'onboarding-license',
      component: () => import('../views/Onboarding/LicenseActivation.vue'),
    },
    {
      path: '/onboarding/store',
      name: 'onboarding-store',
      component: () => import('../views/Onboarding/StoreSetup.vue'),
    },
    {
      path: '/onboarding/device',
      name: 'onboarding-device',
      component: () => import('../views/Onboarding/DeviceSetup.vue'),
    },
    {
      path: '/onboarding/complete',
      name: 'onboarding-complete',
      component: () => import('../views/Onboarding/Complete.vue'),
    },
    {
      path: '/',
      name: 'home',
      component: () => import('../views/Home.vue'),
      meta: { requiresOnboarding: true, title: 'Dashboard' },
    },
    {
      path: '/products',
      name: 'products',
      component: () => import('../views/Products/ProductsView.vue'),
      meta: { requiresOnboarding: true, title: 'Products' },
    },
    {
      path: '/products/new',
      name: 'products-new',
      component: () => import('../views/Products/ProductEditView.vue'),
      meta: { requiresOnboarding: true, title: 'New Product' },
    },
    {
      path: '/products/:id',
      name: 'products-edit',
      component: () => import('../views/Products/ProductEditView.vue'),
      meta: { requiresOnboarding: true, title: 'Edit Product' },
    },
    {
      path: '/categories',
      name: 'categories',
      component: () => import('../views/catalog/CategoriesView.vue'),
      meta: { requiresOnboarding: true, title: 'Categories' },
    },
  ],
})

// Navigation guard to redirect to onboarding if not completed
router.beforeEach((to, from, next) => {
  const onboardingComplete = isOnboardingCompleted()

  // If trying to access a protected route but onboarding not complete
  if (to.meta.requiresOnboarding && !onboardingComplete && to.path !== '/onboarding') {
    next('/onboarding')
  }
  // If trying to access onboarding but it's already complete
  else if (to.path === '/onboarding' && onboardingComplete && !to.path.includes('complete')) {
    next('/')
  }
  // Otherwise allow navigation
  else {
    next()
  }
})

export default router
