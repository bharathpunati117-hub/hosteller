import { Router } from 'express'
import {
  approveOwner,
  getOwnerById,
  getOwners,
  getPendingOwners,
  rejectOwner,
} from '../controllers/adminOwnerController.js'
import {
  activateHostel,
  approveHostel,
  deactivateHostel,
  deleteAdminHostel,
  getAdminHostel,
  getAdminHostels,
  getPendingHostels,
  rejectHostel,
} from '../controllers/adminHostelController.js'
import {
  deleteAdminUser,
  getAdminDashboard,
  getAdminUsers,
} from '../controllers/adminController.js'
import { requireAuthentication } from '../middleware/authMiddleware.js'
import authorizeRoles from '../middleware/authorizeRoles.js'

const router = Router()

router.use(requireAuthentication, authorizeRoles('ADMIN'))
router.get('/dashboard', getAdminDashboard)
router.get('/users', getAdminUsers)
router.delete('/users/:id', deleteAdminUser)
router.get('/owners/pending', getPendingOwners)
router.get('/owners', getOwners)
router.get('/owners/:id', getOwnerById)
router.patch('/owners/:id/approve', approveOwner)
router.patch('/owners/:id/reject', rejectOwner)
router.get('/hostels/pending', getPendingHostels)
router.get('/hostels', getAdminHostels)
router.get('/hostels/:id', getAdminHostel)
router.patch('/hostels/:id/approve', approveHostel)
router.patch('/hostels/:id/reject', rejectHostel)
router.patch('/hostels/:id/deactivate', deactivateHostel)
router.patch('/hostels/:id/activate', activateHostel)
router.delete('/hostels/:id', deleteAdminHostel)

export default router
