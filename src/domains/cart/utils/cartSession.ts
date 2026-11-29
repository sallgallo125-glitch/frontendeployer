const CART_ID_KEY = 'lo_cart_id';

export function getOrCreateCartId(): string {
  if (typeof window === 'undefined') return 'temp-cart-id';
  
  let cartId = sessionStorage.getItem(CART_ID_KEY);
  
  if (!cartId) {
    cartId = `cart-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem(CART_ID_KEY, cartId);
  }
  
  return cartId;
}

export function clearCartId(): void {
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem(CART_ID_KEY);
  }
}
