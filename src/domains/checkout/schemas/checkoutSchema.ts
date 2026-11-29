import { z } from 'zod';

export const addressSchema = z.object({
  firstName: z
    .string()
    .min(2, 'Le prénom doit comporter au moins 2 caractères.'),
  lastName: z
    .string()
    .min(2, 'Le nom doit comporter au moins 2 caractères.'),
  phone: z
    .string()
    .min(9, 'Numéro de téléphone invalide (ex: 77 123 45 67).')
    .regex(/^(\+221\s?)?[7][067853]\d{7}$/, 'Format de téléphone Sénégal invalide.'),
  line1: z
    .string()
    .min(5, 'L\'adresse détaillée est requise (rue, quartier, villa).'),
  city: z.string().min(2, 'La ville est requise.'),
  landmark: z.string().optional(),
});

export const checkoutFormSchema = z.object({
  deliveryMethodCode: z.enum(['STANDARD', 'EXPRESS', 'PICKUP'], {
    required_error: 'Veuillez choisir un mode de livraison.',
  }),
  zoneId: z.string().min(1, 'Veuillez sélectionner votre zone de livraison.'),
  address: addressSchema,
  paymentMethod: z.enum(
    ['CASH_ON_DELIVERY', 'WAVE', 'ORANGE_MONEY', 'FREE_MONEY', 'CARD'],
    { required_error: 'Veuillez sélectionner un mode de paiement.' }
  ),
  promoCode: z.string().optional(),
});

export const checkoutDeliverySchema = z.object({
  address: addressSchema,
  zoneId: z.string().min(1, 'Veuillez sélectionner votre zone de livraison.'),
});

export type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;
