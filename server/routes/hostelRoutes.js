import { Router } from 'express'
import { getPublicHostel, getPublicHostels } from '../controllers/hostelController.js'

const router = Router()

router.get('/', getPublicHostels)
router.get('/:id', getPublicHostel)

export default router
