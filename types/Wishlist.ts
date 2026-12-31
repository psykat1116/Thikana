export interface WishlistSummary {
  id: string;
  name: string;
  listingIds: string[];
  shareId: string | null;
  covers: string[]; // Up to three photos
}
