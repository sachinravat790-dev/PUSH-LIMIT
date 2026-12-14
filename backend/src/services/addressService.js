import { AppError } from '../middlewares/errorHandler.js';
import { Address } from '../models/index.js';
import { assertObjectId } from '../utils/objectId.js';

const MAX_ADDRESSES_PER_USER = 10;

export async function listUserAddresses(userId) {
  return Address.find({ userId }).sort({ isDefault: -1, updatedAt: -1 }).lean();
}

export async function createUserAddress(userId, payload) {
  const count = await Address.countDocuments({ userId });
  if (count >= MAX_ADDRESSES_PER_USER) {
    throw new AppError(
      400,
      `You can save up to ${MAX_ADDRESSES_PER_USER} addresses only`,
      'ADDRESS_LIMIT_REACHED'
    );
  }

  const shouldBeDefault = count === 0 || Boolean(payload.isDefault);
  if (shouldBeDefault) {
    await Address.updateMany({ userId, isDefault: true }, { $set: { isDefault: false } });
  }

  const address = await Address.create({
    userId,
    name: payload.name,
    phone: payload.phone,
    houseStreet: payload.houseStreet,
    city: payload.city,
    state: payload.state,
    pincode: payload.pincode,
    type: payload.type || 'home',
    isDefault: shouldBeDefault,
  });

  return address.toObject();
}

export async function updateUserAddress(userId, addressId, payload) {
  assertObjectId(addressId, 'address ID');

  const existing = await Address.findOne({ _id: addressId, userId });
  if (!existing) {
    throw new AppError(404, 'Address not found', 'ADDRESS_NOT_FOUND');
  }

  if (payload.isDefault === true) {
    await Address.updateMany(
      { userId, _id: { $ne: existing._id }, isDefault: true },
      { $set: { isDefault: false } }
    );
  }

  const allowedFields = [
    'name',
    'phone',
    'houseStreet',
    'city',
    'state',
    'pincode',
    'type',
    'isDefault',
  ];
  for (const field of allowedFields) {
    if (payload[field] !== undefined) {
      existing[field] = payload[field];
    }
  }

  await existing.save();
  return existing.toObject();
}

export async function setDefaultUserAddress(userId, addressId) {
  assertObjectId(addressId, 'address ID');

  const address = await Address.findOne({ _id: addressId, userId });
  if (!address) {
    throw new AppError(404, 'Address not found', 'ADDRESS_NOT_FOUND');
  }

  await Address.updateMany(
    { userId, _id: { $ne: address._id }, isDefault: true },
    { $set: { isDefault: false } }
  );
  address.isDefault = true;
  await address.save();

  return address.toObject();
}

export async function deleteUserAddress(userId, addressId) {
  assertObjectId(addressId, 'address ID');

  const deleted = await Address.findOneAndDelete({ _id: addressId, userId });
  if (!deleted) {
    throw new AppError(404, 'Address not found', 'ADDRESS_NOT_FOUND');
  }

  if (deleted.isDefault) {
    const fallback = await Address.findOne({ userId }).sort({ updatedAt: -1 });
    if (fallback) {
      fallback.isDefault = true;
      await fallback.save();
    }
  }

  return { deletedId: String(deleted._id) };
}
