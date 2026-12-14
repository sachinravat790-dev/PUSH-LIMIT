import {
  createUserAddress,
  deleteUserAddress,
  listUserAddresses,
  setDefaultUserAddress,
  updateUserAddress,
} from '../services/addressService.js';

export async function handleListAddresses(req, res, next) {
  try {
    const addresses = await listUserAddresses(req.user._id);
    return res.status(200).json({ success: true, data: { addresses } });
  } catch (err) {
    return next(err);
  }
}

export async function handleCreateAddress(req, res, next) {
  try {
    const address = await createUserAddress(req.user._id, req.body);
    return res.status(201).json({
      success: true,
      message: 'Address saved successfully',
      data: { address },
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleUpdateAddress(req, res, next) {
  try {
    const address = await updateUserAddress(req.user._id, req.params.addressId, req.body);
    return res.status(200).json({
      success: true,
      message: 'Address updated successfully',
      data: { address },
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleSetDefaultAddress(req, res, next) {
  try {
    const address = await setDefaultUserAddress(req.user._id, req.params.addressId);
    return res.status(200).json({
      success: true,
      message: 'Default address updated',
      data: { address },
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleDeleteAddress(req, res, next) {
  try {
    const result = await deleteUserAddress(req.user._id, req.params.addressId);
    return res.status(200).json({
      success: true,
      message: 'Address deleted',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}
