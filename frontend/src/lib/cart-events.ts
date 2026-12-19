/**
 * Unified browser events for the Raya Joor cart UI.
 *
 * - `rayajoor:cart-updated` syncs the header badge, drawer, checkout summary and
 *   local storage snapshot after any cart mutation.
 * - `rayajoor:open-cart-drawer` lets any component (header icon, PDP success
 *   state, empty-state CTA) open the global RTL cart slide-over.
 */

import type { Cart } from "./types";
import {
  CART_COUNT_STORAGE_KEY,
  CART_EVENT,
  CART_SESSION_STORAGE_KEY,
} from "./utils";

export const OPEN_CART_DRAWER_EVENT = "rayajoor:open-cart-drawer";

export interface CartUpdatedDetail {
  itemsCount?: number;
  items_count?: number;
  subtotalToman?: number;
  sessionKey?: string;
  cart?: Cart;
}

export function openCartDrawer(): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(OPEN_CART_DRAWER_EVENT));
  } catch {
    // Ignore environments without CustomEvent support.
  }
}

export function dispatchCartUpdated(detail: CartUpdatedDetail): void {
  if (typeof window === "undefined") return;

  const rawCount = detail.itemsCount ?? detail.items_count ?? detail.cart?.items_count;
  const itemsCount =
    typeof rawCount === "number" && Number.isFinite(rawCount)
      ? Math.max(0, Math.round(rawCount))
      : undefined;
  const sessionKey = (detail.sessionKey ?? detail.cart?.session_key ?? "").trim();

  try {
    if (typeof itemsCount === "number") {
      window.localStorage.setItem(CART_COUNT_STORAGE_KEY, String(itemsCount));
    }
    if (sessionKey) {
      window.localStorage.setItem(CART_SESSION_STORAGE_KEY, sessionKey);
    }
  } catch {
    // Storage unavailable; events still update live UI.
  }

  const payload: CartUpdatedDetail = {
    ...detail,
    ...(typeof itemsCount === "number"
      ? { itemsCount, items_count: itemsCount }
      : {}),
    ...(sessionKey ? { sessionKey } : {}),
  };

  try {
    window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: payload }));
  } catch {
    // Ignore environments without CustomEvent support.
  }
}
