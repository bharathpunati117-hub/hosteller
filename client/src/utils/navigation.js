export const getDashboardPath = (role) => {
  if (role === 'STUDENT') return '/student/dashboard'
  if (role === 'HOSTEL_OWNER') return '/owner/dashboard'
  if (role === 'ADMIN') return '/admin/dashboard'
  return '/'
}
