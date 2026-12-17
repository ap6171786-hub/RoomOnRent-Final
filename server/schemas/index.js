import { z } from "zod";

const email = z.string().email().max(254).transform((value) => value.toLowerCase().trim());
const password = z.string().min(10).max(128).regex(/[a-z]/, "Password needs a lowercase letter").regex(/[A-Z]/, "Password needs an uppercase letter").regex(/[0-9]/, "Password needs a number");

export const signupSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email,
  phone: z.string().trim().regex(/^\+[1-9]\d{7,14}$/, "Phone must use international format").optional(),
  password
});
export const loginSchema = z.object({ email, password: z.string().min(1).max(128) });
export const otpStartSchema = z.object({ phone: z.string().trim().regex(/^\+[1-9]\d{7,14}$/) });
export const otpVerifySchema = otpStartSchema.extend({ code: z.string().regex(/^\d{6}$/) });
export const emailSchema = z.object({ email });
export const resetPasswordSchema = z.object({ token: z.string().min(32), password });
export const roomSchema = z.object({
  title: z.string().trim().min(8).max(120),
  description: z.string().trim().min(30).max(5000),
  rent: z.coerce.number().int().positive(),
  deposit: z.coerce.number().int().nonnegative(),
  location: z.object({
    city: z.string().trim().min(2).max(80),
    locality: z.string().trim().min(2).max(100),
    address: z.string().trim().min(5).max(300),
    landmark: z.string().trim().max(150).optional(),
    coordinates: z.object({ type: z.literal("Point"), coordinates: z.array(z.number()).length(2) }).optional()
  }),
  roomType: z.enum(["Private room", "Shared room", "PG", "1 BHK", "2 BHK", "3+ BHK"]),
  sharing: z.enum(["Private", "2 sharing", "3 sharing", "4+ sharing"]).optional(),
  bedrooms: z.coerce.number().int().min(1).max(20).optional(),
  bathrooms: z.coerce.number().int().min(1).max(20).optional(),
  furnishing: z.enum(["Unfurnished", "Semi-furnished", "Fully furnished"]),
  amenities: z.array(z.string().trim().max(40)).max(30).optional(),
  food: z.enum(["Not included", "Vegetarian", "Veg and non-veg"]).optional(),
  genderPreference: z.enum(["Any", "Women", "Men"]).optional(),
  availableFrom: z.coerce.date(),
  images: z.array(z.string().url()).max(8).optional(),
  contactPreference: z.enum(["In-app", "Phone after request"]).optional(),
  status: z.enum(["active", "paused"]).optional()
});
export const bookingSchema = z.object({
  moveInDate: z.coerce.date().refine((date) => date >= new Date(new Date().setHours(0, 0, 0, 0)), "Move-in date cannot be in the past"),
  message: z.string().trim().max(1000).optional()
});
export const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.union([z.literal(""), z.string().trim().regex(/^\+[1-9]\d{7,14}$/)]).optional(),
  avatar: z.string().url().max(2048).optional()
});
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  password
});
