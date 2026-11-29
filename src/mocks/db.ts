import type { Cart, CartItem, AddToCartInput } from '@/types/cart';
import productsFixture from './fixtures/products.json';

const CARTS_STORAGE_KEY = 'lo_mock_carts';

const carts: Record<string, Cart> = loadPersistedCarts();

function loadPersistedCarts(): Record<string, Cart> {
  if (typeof window === 'undefined') {
    return {};
  }

  try {
    const raw = window.sessionStorage.getItem(CARTS_STORAGE_KEY);
    if (!raw) {
      return {};
    }

    const parsed = JSON.parse(raw) as Record<string, Cart>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function persistCarts(): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.sessionStorage.setItem(CARTS_STORAGE_KEY, JSON.stringify(carts));
}

export function getOrCreateCart(cartId: string): Cart {
  if (!carts[cartId]) {
    carts[cartId] = {
      id: cartId,
      items: [],
      subtotalXof: 0,
      itemCount: 0,
    };
    persistCarts();
  }
  return carts[cartId];
}

function recalculateCart(cart: Cart): Cart {
  cart.subtotalXof = cart.items.reduce((sum, item) => sum + (item.lineTotalXof ?? 0), 0);
  cart.itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  return cart;
}

export function addItemToCart(cartId: string, input: AddToCartInput): Cart {
  const cart = getOrCreateCart(cartId);
  const product = productsFixture.find((p) => p.id === input.productId);

  if (!product) {
    throw new Error('PRODUCT_NOT_FOUND');
  }
  if (product.stockStatus === 'OUT_OF_STOCK') {
    throw new Error('OUT_OF_STOCK');
  }

  let unitPrice = product.salePriceXof;
  const selectedOptions: { groupName: string; label: string }[] = [];

  if (input.variantId && product.variants) {
    const variant = product.variants.find((v) => v.id === input.variantId);
    if (!variant) throw new Error('VARIANT_NOT_FOUND');
    if (variant.stockStatus === 'OUT_OF_STOCK') throw new Error('OUT_OF_STOCK');
    unitPrice += variant.priceDeltaXof;
    // Le nom du produit ne porte pas la configuration : le panier l'affiche à partir des options.
    for (const group of product.optionGroups) {
      const option = group.options.find((o) => variant.optionIds.includes(o.id));
      if (option) selectedOptions.push({ groupName: group.name, label: option.label });
    }
  } else if (input.variantId) {
    throw new Error('VARIANT_NOT_FOUND');
  }

  const addons: { id: string; name: string; priceXof: number }[] = [];
  let addonsTotal = 0;
  if (input.addonIds && product.addons) {
    input.addonIds.forEach((addonId) => {
      const addon = product.addons.find((a) => a.id === addonId);
      if (!addon) throw new Error('ADDON_NOT_FOUND');
      addons.push({ id: addon.id, name: addon.name, priceXof: addon.priceXof });
      addonsTotal += addon.priceXof;
    });
  }

  let servicePlan: { id: string; name: string; priceXof: number } | undefined;
  if (input.servicePlanId && product.servicePlans) {
    const sp = product.servicePlans.find((s) => s.id === input.servicePlanId);
    if (!sp) throw new Error('SERVICE_PLAN_NOT_FOUND');
    servicePlan = { id: sp.id, name: sp.name, priceXof: sp.pricingValue };
    addonsTotal += sp.pricingValue;
  }

  const effectiveUnitPrice = unitPrice + addonsTotal;
  const existingIndex = cart.items.findIndex(
    (i) => i.productId === input.productId && i.variantId === input.variantId
  );

  if (existingIndex > -1 && cart.items[existingIndex]) {
    const item = cart.items[existingIndex];
    item.quantity += input.quantity;
    item.lineTotalXof = item.quantity * (item.unitPriceXof ?? 0);
  } else {
    const newItem: CartItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      productId: product.id,
      ...(input.variantId ? { variantId: input.variantId } : {}),
      productName: product.name,
      productSlug: product.slug,
      imageUrl: product.primaryImageUrl,
      quantity: input.quantity,
      unitPriceXof: effectiveUnitPrice,
      selectedOptions,
      addons,
      ...(servicePlan ? { servicePlan } : {}),
      lineTotalXof: effectiveUnitPrice * input.quantity,
    };
    cart.items.push(newItem);
  }

  const updatedCart = recalculateCart(cart);
  persistCarts();
  return updatedCart;
}

export function updateCartItemQuantity(
  cartId: string,
  itemId: string,
  quantity: number
): Cart {
  const cart = getOrCreateCart(cartId);

  if (quantity <= 0) {
    const updatedCart = removeCartItem(cartId, itemId);
    persistCarts();
    return updatedCart;
  }

  const item = cart.items.find((i) => i.id === itemId);
  if (item) {
    item.quantity = quantity;
    item.lineTotalXof = item.quantity * (item.unitPriceXof ?? 0);
  }

  const updatedCart = recalculateCart(cart);
  persistCarts();
  return updatedCart;
}

export function removeCartItem(cartId: string, itemId: string): Cart {
  const cart = getOrCreateCart(cartId);
  cart.items = cart.items.filter((i) => i.id !== itemId);
  const updatedCart = recalculateCart(cart);
  persistCarts();
  return updatedCart;
}
