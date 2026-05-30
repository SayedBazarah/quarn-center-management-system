// ----------------------------------------------------------------------

const ROOTS = {
  AUTH: '/auth',
  DASHBOARD: '/dashboard',
};

// ----------------------------------------------------------------------

export const paths = {
  faqs: '/faqs',
  minimalStore: 'https://mui.com/store/items/minimal-dashboard/',
  // AUTH
  auth: {
    amplify: {
      signIn: `${ROOTS.AUTH}/amplify/sign-in`,
      verify: `${ROOTS.AUTH}/amplify/verify`,
      signUp: `${ROOTS.AUTH}/amplify/sign-up`,
      updatePassword: `${ROOTS.AUTH}/amplify/update-password`,
      resetPassword: `${ROOTS.AUTH}/amplify/reset-password`,
    },
    jwt: {
      signIn: `${ROOTS.AUTH}/jwt/sign-in`,
      signUp: `${ROOTS.AUTH}/jwt/sign-up`,
    },
    firebase: {
      signIn: `${ROOTS.AUTH}/firebase/sign-in`,
      verify: `${ROOTS.AUTH}/firebase/verify`,
      signUp: `${ROOTS.AUTH}/firebase/sign-up`,
      resetPassword: `${ROOTS.AUTH}/firebase/reset-password`,
    },
    auth0: {
      signIn: `${ROOTS.AUTH}/auth0/sign-in`,
    },
    supabase: {
      signIn: `${ROOTS.AUTH}/supabase/sign-in`,
      verify: `${ROOTS.AUTH}/supabase/verify`,
      signUp: `${ROOTS.AUTH}/supabase/sign-up`,
      updatePassword: `${ROOTS.AUTH}/supabase/update-password`,
      resetPassword: `${ROOTS.AUTH}/supabase/reset-password`,
    },
  },
  // DASHBOARD
  dashboard: {
    root: ROOTS.DASHBOARD,
    analytics: ROOTS.DASHBOARD,
    approvals: `${ROOTS.DASHBOARD}/approvals`,
    subscriptions: `${ROOTS.DASHBOARD}/subscriptions`,
    students: `${ROOTS.DASHBOARD}/students`,
    student: {
      root: `${ROOTS.DASHBOARD}/students`,
      details: (id: string) => `${ROOTS.DASHBOARD}/students/${id}`,
    },
    users: `${ROOTS.DASHBOARD}/users`,
    user: {
      root: `${ROOTS.DASHBOARD}/users`,
      details: (id: string) => `${ROOTS.DASHBOARD}/users/${id}`,
    },
    branches: `${ROOTS.DASHBOARD}/branches`,
    branch: {
      root: `${ROOTS.DASHBOARD}/branches`,
      details: (id: string) => `${ROOTS.DASHBOARD}/branches/${id}`,
    },
    courses: `${ROOTS.DASHBOARD}/courses`,
    course: {
      root: `${ROOTS.DASHBOARD}/courses`,
      details: (id: string) => `${ROOTS.DASHBOARD}/courses/${id}`,
    },
    levels: `${ROOTS.DASHBOARD}/levels`,
    level: {
      root: `${ROOTS.DASHBOARD}/levels`,
      details: (id: string) => `${ROOTS.DASHBOARD}/levels/${id}`,
    },
    account: `${ROOTS.DASHBOARD}/account`,
    changePassword: `${ROOTS.DASHBOARD}/account/change-password`,
    reports: {
      students: `${ROOTS.DASHBOARD}/reports/students`,
      branches: `${ROOTS.DASHBOARD}/reports/branches`,
      staff: `${ROOTS.DASHBOARD}/reports/staff`,
      finance: `${ROOTS.DASHBOARD}/reports/finance`,
    },
  },
};
