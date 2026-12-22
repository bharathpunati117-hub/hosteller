import { Router } from 'express'
import {
  addStudentFavourite,
  getStudentDashboard,
  getStudentFavourites,
  getStudentProfile,
  removeStudentFavourite,
  updateStudentProfile,
} from '../controllers/studentController.js'
import authorizeRoles from '../middleware/authorizeRoles.js'
import { requireAuthentication } from '../middleware/authMiddleware.js'

const router = Router()

router.use(requireAuthentication, authorizeRoles('STUDENT'))
router.get('/dashboard', getStudentDashboard)
router.get('/profile', getStudentProfile)
router.put('/profile', updateStudentProfile)
router.get('/favourites', getStudentFavourites)
router.post('/favourites/:hostelId', addStudentFavourite)
router.delete('/favourites/:hostelId', removeStudentFavourite)

export default router
