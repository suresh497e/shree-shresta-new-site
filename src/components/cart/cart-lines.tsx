"use client";
// Cart rows from _l (CartDrawer step 1).
import { Minus, Plus, Trash2 } from "lucide-react";
import { PriceTag } from "@/components/shared/price-tag";
import { ProductImage } from "@/components/shared/product-image";
import { useCartActions, type CartItem, type FreeCartItem } from "@/context/storefront-context";

const rowStyle: React.CSSProperties = {
  display: "flex",
  gap: "0.75rem",
  padding: "1rem",
  borderBottom: "1px solid var(--border)",
  alignItems: "center",
};
const imageStyle: React.CSSProperties = { width: "64px", height: "64px", borderRadius: "8px", objectFit: "cover" };
const infoStyle: React.CSSProperties = { flexGrow: 1, display: "flex", flexDirection: "column", gap: "0.25rem" };
const nameStyle: React.CSSProperties = { margin: 0, fontSize: "0.95rem", fontWeight: 700, color: "var(--text-dark)" };
const endStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-end",
  justifyContent: "space-between",
  minHeight: "64px",
  paddingLeft: "0.5rem",
};
const qtyButton: React.CSSProperties = {
  padding: "0.25rem",
  background: "none",
  border: "none",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
};

function RemoveButton({ title, onClick }: { title: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      title={title}
      aria-label={title}
      style={{
        background: "none",
        border: "none",
        color: "#ef4444",
        cursor: "pointer",
        padding: "0.35rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: "50%",
      }}
    >
      <Trash2 size={18} />
    </button>
  );
}

export function CartLineRow({ item }: { item: CartItem }) {
  const { changeQuantity, removeFromCart, changeVariant } = useCartActions();
  const { variants } = item;
  const selected = item.selectedVariantIndex || 0;
  const variant = variants[selected] || variants[0];
  const { price, originalPrice } = variant;
  return (
    <div className="cart-item" style={rowStyle}>
      <ProductImage src={item.image} alt={item.name} className="cart-item-img" style={imageStyle} />
      <div className="cart-item-info" style={infoStyle}>
        <h4 className="cart-item-name" style={nameStyle}>
          {item.name}
        </h4>
        {item.isActive === false && <span className="cart-oos-badge">Out of stock — please remove</span>}
        {variants.length > 1 && (
          <div className="variant-pills" style={{ display: "flex", gap: "0.35rem", margin: "0.25rem 0", flexWrap: "wrap" }}>
            {variants.map((v, i) => {
              const active = selected === i;
              return (
                <button
                  key={i}
                  onClick={() => changeVariant(item, selected, i)}
                  aria-pressed={active}
                  style={{
                    background: active ? "var(--primary)" : "white",
                    color: active ? "white" : "var(--text-dark)",
                    border: active ? "1.5px solid var(--primary)" : "1.5px solid var(--border)",
                    borderRadius: "9999px",
                    padding: "0.15rem 0.5rem",
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                    fontFamily: "inherit",
                  }}
                >
                  {v.label}
                </button>
              );
            })}
          </div>
        )}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginTop: "0.25rem" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
              background: "var(--bg)",
              borderRadius: "6px",
              padding: "0.15rem 0.35rem",
            }}
          >
            <button
              className="btn-qty"
              onClick={() => changeQuantity(item, selected, -1)}
              aria-label={`Decrease ${item.name}`}
              style={qtyButton}
            >
              <Minus size={12} />
            </button>
            <span style={{ fontSize: "0.85rem", fontWeight: 700 }}>{item.quantity}</span>
            <button
              className="btn-qty"
              onClick={() => changeQuantity(item, selected, 1)}
              aria-label={`Increase ${item.name}`}
              style={qtyButton}
            >
              <Plus size={12} />
            </button>
          </div>
          <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
            <PriceTag price={price} originalPrice={originalPrice} /> / item
          </span>
        </div>
      </div>
      <div style={endStyle}>
        <div style={{ fontWeight: 800, fontSize: "1rem", color: "var(--primary-dark)" }}>₹{price * item.quantity}</div>
        <RemoveButton title="Remove item" onClick={() => removeFromCart(item, selected)} />
      </div>
    </div>
  );
}

export function FreeItemRow({ item }: { item: FreeCartItem }) {
  const { updateFreeItemSlot } = useCartActions();
  return (
    <div className="cart-item" style={{ ...rowStyle, background: "rgba(5, 150, 105, 0.03)" }}>
      <ProductImage src={item.productImage} alt={item.productName} className="cart-item-img" style={imageStyle} />
      <div className="cart-item-info" style={infoStyle}>
        <h4 className="cart-item-name" style={nameStyle}>
          {item.productName}
        </h4>
        <span className="cart-free-item-badge">🎁 FREE</span>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginTop: "0.25rem" }}>
          <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-muted)" }}>Qty: 1</span>
        </div>
      </div>
      <div style={endStyle}>
        <div className="cart-free-item-price">
          <span className="free">₹0</span>
        </div>
        <RemoveButton title="Remove free item" onClick={() => updateFreeItemSlot(item.offerId, item.slotIndex, null)} />
      </div>
    </div>
  );
}
