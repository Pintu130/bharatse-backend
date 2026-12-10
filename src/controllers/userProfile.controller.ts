import { Request, Response } from 'express';
import { Op } from 'sequelize';
import User from '../models/user.model';
import Address from '../models/address.model';
import {
  createAndSendSmsOtp,
  verifySmsOtp,
} from '../services/otp.service';
import { normalizePhone, maskPhone } from '../services/sms.service';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

const publicUser = (user: User) => ({
  id: user.id,
  email: user.email,
  name: user.name,
  phone: user.phone,
  profileImage: user.profileImage,
  role: user.role,
  isVerified: user.isVerified,
});

async function requireUser(userId?: string): Promise<User> {
  const user = userId ? await User.findByPk(userId) : null;
  if (!user || !user.isActive) throw new ApiError(404, 'User not found');
  return user;
}

async function assertEmailAvailable(email: string, userId: string): Promise<void> {
  const existing = await User.findOne({ where: { email } });
  if (existing && existing.id !== userId) {
    throw new ApiError(409, 'Email is already in use');
  }
}

async function assertPhoneAvailable(phone: string, userId: string): Promise<void> {
  const existing = await User.findOne({ where: { phone } });
  if (existing && existing.id !== userId) {
    throw new ApiError(409, 'Mobile number is already in use');
  }
}

export const getProfile = asyncHandler(async (req: Request, res: Response) => {
  const user = await requireUser(req.userId);
  res.json(new ApiResponse(200, 'Profile fetched', publicUser(user)));
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  const user = await requireUser(req.userId);
  const { name } = req.body as { name: string };

  await user.update({ name: name.trim() });

  res.json(new ApiResponse(200, 'Profile updated', publicUser(user)));
});

export const requestEmailChange = asyncHandler(
  async (req: Request, res: Response) => {
    const user = await requireUser(req.userId);
    const email = (req.body as { email: string }).email.toLowerCase().trim();

    if (!user.phone) {
      throw new ApiError(
        400,
        'Add and verify a mobile number before changing your email'
      );
    }
    if (user.email === email) {
      throw new ApiError(400, 'This is already your email address');
    }

    await assertEmailAvailable(email, user.id);

    const result = await createAndSendSmsOtp(user.phone, 'email_change', email);

    res.json(
      new ApiResponse(200, 'OTP sent to your registered mobile', {
        requestId: result.requestId,
        expiresIn: result.expiresIn,
        resendAfterSeconds: result.resendAfterSeconds,
        phone: maskPhone(user.phone),
      })
    );
  }
);

export const verifyEmailChange = asyncHandler(
  async (req: Request, res: Response) => {
    const user = await requireUser(req.userId);
    const { email: rawEmail, otp, requestId } = req.body as {
      email: string;
      otp: string;
      requestId: string;
    };
    const email = rawEmail.toLowerCase().trim();

    if (!user.phone) {
      throw new ApiError(
        400,
        'Add and verify a mobile number before changing your email'
      );
    }

    const valid = await verifySmsOtp(
      requestId,
      user.phone,
      otp,
      'email_change',
      email
    );
    if (!valid) throw new ApiError(400, 'Invalid or expired OTP');

    await assertEmailAvailable(email, user.id);
    await user.update({ email });

    res.json(new ApiResponse(200, 'Email updated', publicUser(user)));
  }
);

export const requestPhoneChange = asyncHandler(
  async (req: Request, res: Response) => {
    const user = await requireUser(req.userId);
    const phone = normalizePhone((req.body as { phone: string }).phone);

    if (user.phone === phone) {
      throw new ApiError(400, 'This is already your mobile number');
    }

    await assertPhoneAvailable(phone, user.id);

    const result = await createAndSendSmsOtp(phone, 'phone_change');

    res.json(
      new ApiResponse(200, 'OTP sent to the new mobile number', {
        requestId: result.requestId,
        expiresIn: result.expiresIn,
        resendAfterSeconds: result.resendAfterSeconds,
        phone: maskPhone(phone),
      })
    );
  }
);

export const verifyPhoneChange = asyncHandler(
  async (req: Request, res: Response) => {
    const user = await requireUser(req.userId);
    const { phone: rawPhone, otp, requestId } = req.body as {
      phone: string;
      otp: string;
      requestId: string;
    };
    const phone = normalizePhone(rawPhone);

    const valid = await verifySmsOtp(requestId, phone, otp, 'phone_change');
    if (!valid) throw new ApiError(400, 'Invalid or expired OTP');

    await assertPhoneAvailable(phone, user.id);
    await user.update({ phone, isVerified: true });

    res.json(new ApiResponse(200, 'Mobile number updated', publicUser(user)));
  }
);

export const listAddresses = asyncHandler(
  async (req: Request, res: Response) => {
    await requireUser(req.userId);
    const addresses = await Address.findAll({
      where: { userId: req.userId },
      order: [
        ['isDefault', 'DESC'],
        ['createdAt', 'DESC'],
      ],
    });
    res.json(new ApiResponse(200, 'Addresses fetched', addresses));
  }
);

export const createAddress = asyncHandler(
  async (req: Request, res: Response) => {
    await requireUser(req.userId);
    const body = req.body as {
      label?: string;
      houseNo: string;
      street: string;
      city: string;
      state: string;
      pincode: string;
      isDefault?: boolean;
    };

    const count = await Address.count({ where: { userId: req.userId } });
    const makeDefault = body.isDefault === true || count === 0;

    if (makeDefault) {
      await Address.update(
        { isDefault: false },
        { where: { userId: req.userId } }
      );
    }

    const address = await Address.create({
      userId: req.userId as string,
      label: body.label?.trim() || null,
      houseNo: body.houseNo.trim(),
      street: body.street.trim(),
      city: body.city.trim(),
      state: body.state.trim(),
      pincode: body.pincode.trim(),
      isDefault: makeDefault,
    });

    res
      .status(201)
      .json(new ApiResponse(201, 'Address added', address));
  }
);

async function requireOwnedAddress(
  addressId: string,
  userId?: string
): Promise<Address> {
  const address = await Address.findOne({
    where: { id: addressId, userId },
  });
  if (!address) throw new ApiError(404, 'Address not found');
  return address;
}

export const updateAddress = asyncHandler(
  async (req: Request, res: Response) => {
    const address = await requireOwnedAddress(
      (req.params.id as string),
      req.userId
    );
    const body = req.body as Partial<{
      label: string;
      houseNo: string;
      street: string;
      city: string;
      state: string;
      pincode: string;
      isDefault: boolean;
    }>;

    if (body.isDefault === true) {
      await Address.update(
        { isDefault: false },
        { where: { userId: req.userId, id: { [Op.ne]: address.id } } }
      );
    }

    await address.update({
      ...(body.label !== undefined
        ? { label: body.label.trim() || null }
        : {}),
      ...(body.houseNo !== undefined ? { houseNo: body.houseNo.trim() } : {}),
      ...(body.street !== undefined ? { street: body.street.trim() } : {}),
      ...(body.city !== undefined ? { city: body.city.trim() } : {}),
      ...(body.state !== undefined ? { state: body.state.trim() } : {}),
      ...(body.pincode !== undefined ? { pincode: body.pincode.trim() } : {}),
      ...(body.isDefault !== undefined ? { isDefault: body.isDefault } : {}),
    });

    res.json(new ApiResponse(200, 'Address updated', address));
  }
);

export const setDefaultAddress = asyncHandler(
  async (req: Request, res: Response) => {
    const address = await requireOwnedAddress((req.params.id as string), req.userId);

    await Address.update(
      { isDefault: false },
      { where: { userId: req.userId } }
    );
    await address.update({ isDefault: true });

    res.json(new ApiResponse(200, 'Default address updated', address));
  }
);

export const deleteAddress = asyncHandler(
  async (req: Request, res: Response) => {
    const address = await requireOwnedAddress((req.params.id as string), req.userId);
    const wasDefault = address.isDefault;

    await address.destroy();

    if (wasDefault) {
      const next = await Address.findOne({
        where: { userId: req.userId },
        order: [['createdAt', 'DESC']],
      });
      if (next) await next.update({ isDefault: true });
    }

    res.json(new ApiResponse(200, 'Address removed', { id: (req.params.id as string) }));
  }
);
