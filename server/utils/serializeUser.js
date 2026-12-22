const serializeUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  ownerApprovalStatus: user.ownerApprovalStatus,
  rejectionReason: user.rejectionReason,
  isActive: user.isActive,
  createdAt: user.createdAt,
})

export default serializeUser
