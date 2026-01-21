import { z } from 'zod'

/**
 * License Activation Schema
 */
export const licenseSchema = z.object({
  licenseKey: z
    .string()
    .min(1, 'License key is required')
    .regex(/^ZOOMIN-/, 'License key must start with ZOOMIN-')
    .min(10, 'License key must be at least 10 characters'),
})

export type LicenseFormData = z.infer<typeof licenseSchema>

/**
 * Store Setup Schema
 */
export const storeSchema = z.object({
  storeName: z
    .string()
    .min(1, 'Store name is required')
    .min(2, 'Store name must be at least 2 characters')
    .max(100, 'Store name must not exceed 100 characters'),

  businessName: z
    .string()
    .min(1, 'Business name is required')
    .min(2, 'Business name must be at least 2 characters')
    .max(200, 'Business name must not exceed 200 characters'),

  tin: z
    .string()
    .min(1, 'TIN is required')
    .regex(/^\d{3}-\d{3}-\d{3}-\d{3}$/, 'TIN must be in format: 000-000-000-000'),

  branchCode: z
    .string()
    .max(10, 'Branch code must not exceed 10 characters')
    .optional()
    .or(z.literal('')),

  address: z
    .string()
    .min(1, 'Address is required')
    .min(5, 'Address must be at least 5 characters')
    .max(200, 'Address must not exceed 200 characters'),

  city: z
    .string()
    .min(1, 'City is required')
    .min(2, 'City must be at least 2 characters')
    .max(100, 'City must not exceed 100 characters'),

  postalCode: z
    .string()
    .regex(/^\d{4}$/, 'Postal code must be 4 digits')
    .optional()
    .or(z.literal('')),

  phone: z
    .string()
    .regex(/^(\+63|0)?[0-9]{10}$/, 'Phone number must be valid Philippine format')
    .optional()
    .or(z.literal('')),

  email: z
    .string()
    .email('Invalid email address')
    .optional()
    .or(z.literal('')),

  vatRegistered: z.boolean().default(true),

  vatRate: z
    .number()
    .min(0, 'VAT rate must be at least 0')
    .max(100, 'VAT rate must not exceed 100')
    .default(12),
})

export type StoreFormData = z.infer<typeof storeSchema>

/**
 * Device Setup Schema
 */
export const deviceSchema = z.object({
  deviceName: z
    .string()
    .min(1, 'Device name is required')
    .min(2, 'Device name must be at least 2 characters')
    .max(100, 'Device name must not exceed 100 characters'),

  deviceType: z.enum(['REGISTER', 'HANDHELD', 'BACKOFFICE', 'KIOSK'], {
    errorMap: () => ({ message: 'Please select a device type' }),
  }),

  terminalNumber: z
    .string()
    .max(20, 'Terminal number must not exceed 20 characters')
    .optional()
    .or(z.literal('')),
})

export type DeviceFormData = z.infer<typeof deviceSchema>
