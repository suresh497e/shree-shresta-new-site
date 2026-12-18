// The store's name, logo and contact details, used everywhere on the site.
export const BRAND = "Shree Shresta";
export const LOGO = "/logo.webp";
export const TAGLINE = "Bringing Nature's Best to Your Kitchen";
export const STORE_NAME = "Shree Shresta Wood Pressed Oils";
export const ADDRESS_LINES = [
  "Road No. 2, Ground Floor, 8-3-169/49",
  "Krishnakanth Park Rd, near Anjaneya Swamy Temple",
  "Siddarth Nagar, Hyderabad, Telangana 500038",
];
export const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  [STORE_NAME, ...ADDRESS_LINES].join(", "),
)}`;

export const PHONES = [
  { label: "+91 99660 20888", href: "tel:+919966020888" },
  { label: "+91 99853 78982", href: "tel:+919985378982" },
];
export const EMAILS = ["shreeshrestaproducts@gmail.com", "info@shreeshresta.com"];

/** Country code first. Also receives the order messages from checkout. */
export const WHATSAPP_NUMBER = "919985378982";
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}`;
