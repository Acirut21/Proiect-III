export interface Shop {
  id: number;
  city: string;
  address: string;
  hours: string;
  phone: string;
  email: string;
  slug: string;
  /** Relativ la /images (ex. "shops/abc.webp") sau null. */
  imagePath: string | null;
}
