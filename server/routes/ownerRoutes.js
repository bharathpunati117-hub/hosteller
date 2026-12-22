import { Router } from 'express'
import {
  getApplicationStatus,
  getOwnerDashboard,
  reapplyForOwnerApproval,
} from '../controllers/ownerController.js'
import {
  createOwnerHostel,
  deleteOwnerHostel,
  getOwnerHostel,
  getOwnerHostels,
  updateOwnerHostel,
} from '../controllers/ownerHostelController.js'
import authorizeRoles from '../middleware/authorizeRoles.js'
import { requireAuthentication } from '../middleware/authMiddleware.js'
import { requireApprovedOwner } from '../middleware/ownerMiddleware.js'

const router = Router()

router.use(requireAuthentication, authorizeRoles('HOSTEL_OWNER'))
router.get('/dashboard', getOwnerDashboard)
router.get('/application-status', getApplicationStatus)
router.post('/application/reapply', reapplyForOwnerApproval)
router.get('/hostels', requireApprovedOwner, getOwnerHostels)
router.post('/hostels', requireApprovedOwner, createOwnerHostel)
router.get('/hostels/:id', requireApprovedOwner, getOwnerHostel)
router.put('/hostels/:id', requireApprovedOwner, updateOwnerHostel)
router.delete('/hostels/:id', requireApprovedOwner, deleteOwnerHostel)

export default router
