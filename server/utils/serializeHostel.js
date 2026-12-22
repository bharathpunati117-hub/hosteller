const serializeHostel = (hostel) => {
  const owner = hostel.ownerId && typeof hostel.ownerId === 'object' ? hostel.ownerId : null

  return {
    id: hostel._id.toString(),
    ownerId: owner ? owner._id.toString() : hostel.ownerId.toString(),
    owner: owner
      ? {
          id: owner._id.toString(),
          name: owner.name,
          email: owner.email,
          phone: owner.phone,
        }
      : undefined,
    hostelName: hostel.hostelName,
    description: hostel.description,
    city: hostel.city,
    address: hostel.address,
    locationUrl: hostel.locationUrl,
    hostelType: hostel.hostelType,
    monthlyRent: hostel.monthlyRent,
    roomTypes: hostel.roomTypes,
    availableBeds: hostel.availableBeds,
    amenities: hostel.amenities,
    foodAvailable: hostel.foodAvailable,
    contactNumber: hostel.contactNumber,
    images: hostel.images,
    approvalStatus: hostel.approvalStatus,
    rejectionReason: hostel.rejectionReason,
    isActive: hostel.isActive,
    createdAt: hostel.createdAt,
    updatedAt: hostel.updatedAt,
  }
}

export default serializeHostel
